import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import User from "../user/user.model.js";
import { enqueueOrderConfirmation, enqueueShipment } from "../email/order-emails.js";
import { publicProduct } from "./catalog.js";
import { Cart, Order, Product } from "./store.model.js";
import { cartQuantities, couponPercent, normalizeCoupon, StoreError, validRequestId } from "./checkout.rules.js";

export { StoreError } from "./checkout.rules.js";

const SHIPPING_CENTS = 700;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ADDRESS_FIELDS = ["firstName", "lastName", "country", "address1", "address2", "city", "state", "postalCode", "phone", "email"];
const REQUIRED_ADDRESS_FIELDS = ADDRESS_FIELDS.filter((field) => !["address2", "email"].includes(field));

export const cleanEmail = (email) => typeof email === "string" ? email.trim().toLowerCase() : "";
export const validEmail = (email) => email.length <= 254 && EMAIL.test(email);

const validateAddress = (input, label, requireEmail) => {
    const address = Object.fromEntries(ADDRESS_FIELDS.map((field) => [
        field, typeof input?.[field] === "string" ? input[field].trim() : "",
    ]));
    if (REQUIRED_ADDRESS_FIELDS.some((field) => !address[field]) ||
        Object.values(address).some((text) => text.length > 254) ||
        !/^\+?[\d(). -]{7,24}$/.test(address.phone) ||
        address.phone.replace(/\D/g, "").length < 7 ||
        ((address.email || requireEmail) && !validEmail(address.email))) {
        throw new StoreError(400, `Enter a complete ${label} address with valid contact details.`);
    }
    return address;
};

export const shippingInfo = () => ({ amount: SHIPPING_CENTS / 100, currency: "USD" });

export const quoteOrder = async (input, session) => {
    const quantities = cartQuantities(input?.items);
    const couponCode = normalizeCoupon(input.couponCode);
    const percent = await couponPercent(couponCode, session);
    const products = await Product.find({ id: { $in: [...quantities.keys()] }, active: true }).session(session ?? null).lean();
    const productsById = new Map(products.map((product) => [product.id, product]));
    let subtotal = 0;
    const items = [...quantities].map(([productId, quantity]) => {
        const product = productsById.get(productId);
        if (!product) throw new StoreError(409, "A product in your cart is no longer available.");
        if (product.stock < quantity) throw new StoreError(409, `Only ${product.stock} of ${product.name} available.`);
        subtotal += product.priceCents * quantity;
        return { product: publicProduct(product), quantity };
    });
    const discount = Math.round(subtotal * percent / 100);
    const shipping = items.length ? SHIPPING_CENTS : 0;
    return {
        items, couponCode, couponPercent: percent, subtotal: subtotal / 100, discount: discount / 100, shipping: shipping / 100,
        total: (subtotal - discount + shipping) / 100,
    };
};

export const accountOrders = async (user) => {
    const orders = await Order.find({ user: user._id }).sort({ createdAt: -1 })
        .select("-_id -__v -requestId -stripeSessionId -user").lean();
    return [...orders, ...user.orders.map((order) => ({ ...order.toObject(), legacy: true }))]
        .sort((first, second) => second.createdAt - first.createdAt);
};

export const orderNotification = (id, title, description) => ({
    id: randomUUID(), type: "order", title, description: `Order ${id} ${description}`,
});

const notifyOrder = async (order, notice, session, saveAddresses = false) => {
    const changes = { $push: { notifications: { $each: [notice], $position: 0, $slice: 100 } } };
    if (saveAddresses) {
        changes.$set = { "addresses.billing": order.billingAddress, "addresses.shipping": order.shippingAddress };
    }
    await User.updateOne({ _id: order.user }, changes, { session });
};

export const createOrder = async (user, input, onlineAvailable) => {
    const { requestId, paymentMethod, expectedTotal, cartVersion } = input ?? {};
    if (!validRequestId(requestId)) {
        throw new StoreError(400, "Invalid checkout reference. Refresh checkout and try again.");
    }
    const filter = { user: user._id, requestId };
    const existing = await Order.findOne(filter);
    if (existing) return { order: existing, created: false };
    if (!["cash-on-delivery", "stripe"].includes(paymentMethod) || (paymentMethod === "stripe" && !onlineAvailable)) {
        throw new StoreError(400, "Choose an available payment method.");
    }
    const billingAddress = validateAddress(input.billingAddress, "billing", true);
    const shippingAddress = validateAddress(input.shippingAddress, "shipping", false);
    const notes = typeof input.notes === "string" ? input.notes.trim() : "";
    if (notes.length > 500) throw new StoreError(400, "Order notes must be 500 characters or fewer.");

    try {
        return await mongoose.connection.transaction(async (session) => {
            const existingOrder = await Order.findOne(filter).session(session);
            if (existingOrder) return { order: existingOrder, created: false };

            const cart = cartVersion === undefined ? null : await Cart.findOne({ user: user._id }).session(session).lean();
            if (cartVersion !== undefined && (!cart || cart.version !== cartVersion)) {
                throw new StoreError(409, "Your saved cart changed. Review it before placing the order.");
            }
            const quote = await quoteOrder(cart ?? input, session);
            if (!quote.items.length) throw new StoreError(400, "Your cart is empty.");
            if (expectedTotal !== quote.total) throw new StoreError(409, "Your order total changed. Review the updated total and try again.");

            for (const { product, quantity } of [...quote.items].sort((a, b) => a.product.id.localeCompare(b.product.id))) {
                const result = await Product.updateOne(
                    { id: product.id, active: true, stock: { $gte: quantity } },
                    { $inc: { stock: -quantity } }, { session },
                );
                if (!result.modifiedCount) throw new StoreError(409, `Stock changed for ${product.name}. Review your cart.`);
            }

            const order = new Order({
                ...quote, ...filter, paymentMethod, billingAddress, shippingAddress, notes,
                id: `PC-${randomUUID().toUpperCase()}`,
                status: paymentMethod === "stripe" ? "Awaiting Payment" : "In Progress",
            });
            await order.save({ session });
            if (cart) {
                const result = await Cart.updateOne(
                    { _id: cart._id, version: cartVersion },
                    { $set: { items: [], couponCode: "" }, $inc: { version: 1 } },
                    { session },
                );
                if (!result.modifiedCount) throw new StoreError(409, "Your saved cart changed. Review it and try again.");
            }
            if (paymentMethod === "cash-on-delivery") {
                await notifyOrder(order, orderNotification(order.id, "Order received", "was placed with Cash on Delivery."), session, true);
                await enqueueOrderConfirmation(order, order.billingAddress.email, session);
            }
            return { order, created: true };
        });
    } catch (error) {
        if (error.code === 11000) {
            const order = await Order.findOne(filter);
            if (order) return { order, created: false };
        }
        throw error;
    }
};

async function restoreStock(order, session) {
    for (const { product, quantity } of [...order.items].sort((a, b) => a.product.id.localeCompare(b.product.id))) {
        await Product.updateOne({ id: product.id }, { $inc: { stock: quantity } }, { session });
    }
}

export const cancelOrder = async (filter, { awaitingPayment = false, allowAlreadyCancelled = false } = {}) =>
    mongoose.connection.transaction(async (session) => {
        const order = await Order.findOne(filter).session(session);
        if (!order) throw new StoreError(404, "Order not found.");
        if (allowAlreadyCancelled && order.status === "Cancelled") return order;
        if (awaitingPayment && order.status !== "Awaiting Payment") return order;
        if (!awaitingPayment && (order.status !== "In Progress" || order.paymentMethod !== "cash-on-delivery")) {
            throw new StoreError(409, "Only Cash on Delivery orders that are in progress can be cancelled here.");
        }

        order.status = "Cancelled";
        order.paymentStatus = "Cancelled";
        await order.save({ session });
        await restoreStock(order, session);
        await notifyOrder(order, orderNotification(order.id, "Order cancelled", "was cancelled."), session);
        return order;
    });

export const confirmPayment = async (id, stripeSessionId, amountCents, currency) =>
    mongoose.connection.transaction(async (session) => {
        const order = await Order.findOne({ id, paymentMethod: "stripe" }).session(session);
        if (!order) throw new StoreError(404, "Order not found.");
        if ((order.stripeSessionId && order.stripeSessionId !== stripeSessionId) ||
            Math.round(order.total * 100) !== amountCents || currency !== "usd") {
            throw new StoreError(409, "Payment does not match the order.");
        }
        if (order.paymentStatus === "Paid") return order;
        if (order.status !== "Awaiting Payment") throw new StoreError(409, "Order is no longer awaiting payment.");

        order.stripeSessionId = stripeSessionId;
        order.status = "In Progress";
        order.paymentStatus = "Paid";
        await order.save({ session });
        await notifyOrder(order, orderNotification(order.id, "Payment received", "is confirmed."), session, true);
        await enqueueOrderConfirmation(order, order.billingAddress.email, session);
        return order;
    });

export const updateFulfillment = async (id, nextStatus) =>
    mongoose.connection.transaction(async (session) => {
        const order = await Order.findOne({ id }).session(session);
        if (!order) throw new StoreError(404, "Order not found.");
        if (order.status === nextStatus) return order;
        const next = { "In Progress": "Shipped", Shipped: "Delivered" }[order.status];
        if (!next || next !== nextStatus) throw new StoreError(409, "This order cannot move to that status.");
        order.status = nextStatus;
        if (nextStatus === "Shipped") order.shippedAt = new Date();
        if (nextStatus === "Delivered") {
            order.deliveredAt = new Date();
            if (order.paymentMethod === "cash-on-delivery") order.paymentStatus = "Paid";
        }
        await order.save({ session });
        await notifyOrder(order, orderNotification(order.id, `Order ${nextStatus.toLowerCase()}`, `was ${nextStatus.toLowerCase()}.`), session);
        if (nextStatus === "Shipped") await enqueueShipment(order, order.billingAddress.email, session);
        return order;
    });
