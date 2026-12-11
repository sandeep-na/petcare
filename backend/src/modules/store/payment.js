import Stripe from "stripe";
import { cancelOrder, confirmPayment, StoreError } from "./order.service.js";
import { Order } from "./store.model.js";

export const onlineAvailable = () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);

let stripeClient;
const stripe = () => {
    if (!onlineAvailable()) throw new StoreError(503, "Online payment is temporarily unavailable.");
    stripeClient ??= new Stripe(process.env.STRIPE_SECRET_KEY, { timeout: 10000, maxNetworkRetries: 1 });
    return stripeClient;
};

export const paymentLink = async (order) => {
    if (order.paymentMethod !== "stripe" || order.status !== "Awaiting Payment") return null;
    const client = stripe();
    let session;
    if (order.stripeSessionId) {
        session = await client.checkout.sessions.retrieve(order.stripeSessionId);
    } else {
        const expiresAt = Math.floor(order.createdAt.getTime() / 1000) + 3600;
        if (expiresAt - Math.floor(Date.now() / 1000) < 1800) {
            throw new StoreError(409, "This payment link is no longer available. Cancel this order and start a new checkout.");
        }
        const frontend = process.env.FRONTEND_URL || "http://localhost:5173";
        session = await client.checkout.sessions.create({
            mode: "payment",
            payment_method_types: ["card"],
            adaptive_pricing: { enabled: false },
            expires_at: expiresAt,
            client_reference_id: order.id,
            customer_email: order.billingAddress.email,
            success_url: new URL(`/myaccount?tab=Orders&payment=return&order=${order.id}`, frontend).toString(),
            cancel_url: new URL(`/myaccount?tab=Orders&order=${order.id}`, frontend).toString(),
            line_items: [{
                price_data: {
                    currency: "usd",
                    unit_amount: Math.round(order.total * 100),
                    product_data: { name: `PetCare Order ${order.id}` },
                },
                quantity: 1,
            }],
        }, { idempotencyKey: order.id });
        await Order.updateOne({ id: order.id, status: "Awaiting Payment" }, { $set: { stripeSessionId: session.id } });
    }
    if (session.payment_status === "paid") {
        await confirmPayment(order.id, session.id, session.amount_total, session.currency);
        return null;
    }
    if (session.status === "expired") {
        await cancelOrder({ id: order.id }, { awaitingPayment: true });
        return null;
    }
    return session.url;
};

export const cancelPendingPayment = async (order) => {
    const client = stripe();
    if (order.stripeSessionId) {
        let session = await client.checkout.sessions.retrieve(order.stripeSessionId);
        if (session.status === "open") session = await client.checkout.sessions.expire(session.id);
        if (session.status !== "expired") {
            throw new StoreError(409, "This payment can no longer be cancelled online.");
        }
    } else {
        const age = Date.now() - order.createdAt.getTime();
        if (age < 60 * 60 * 1000) {
            throw new StoreError(409, "A payment link may still be opening. Resume payment or try cancelling an hour after checkout.");
        }
    }
    return cancelOrder({ id: order.id }, { awaitingPayment: true });
};

export const stripeWebhook = async (req, res) => {
    let event;
    try {
        event = stripe().webhooks.constructEvent(req.body, req.get("stripe-signature"), process.env.STRIPE_WEBHOOK_SECRET);
    } catch (error) {
        if (error instanceof StoreError) throw error;
        return res.status(400).json({ message: "Invalid payment event." });
    }

    const session = event.data.object;
    const orderId = session.client_reference_id;
    if (typeof orderId === "string" && /^PC-[0-9A-F-]{36}$/.test(orderId)) {
        const order = await Order.findOne({ id: orderId, paymentMethod: "stripe" });
        if (!order || (order.stripeSessionId && order.stripeSessionId !== session.id)) return res.sendStatus(200);
        if (event.type === "checkout.session.completed" && session.payment_status === "paid") {
            await confirmPayment(orderId, session.id, session.amount_total, session.currency);
        }
        if (event.type === "checkout.session.expired") {
            await cancelOrder({ id: orderId, paymentMethod: "stripe" }, { awaitingPayment: true });
        }
    }
    return res.sendStatus(200);
};

export const reconcileExpiredPayments = async () => {
    if (!onlineAvailable()) return;
    const cutoff = new Date(Date.now() - 65 * 60 * 1000);
    const orders = await Order.find({ paymentMethod: "stripe", status: "Awaiting Payment", createdAt: { $lt: cutoff } })
        .sort({ createdAt: 1 }).limit(25);
    for (const order of orders) {
        try {
            if (!order.stripeSessionId) {
                await cancelPendingPayment(order);
            } else {
                await paymentLink(order);
            }
        } catch (error) {
            console.error("Could not reconcile a pending payment.", error.code ?? error.name);
        }
    }
};
