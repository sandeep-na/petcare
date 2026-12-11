import { publicProduct } from "./catalog.js";
import { cartQuantities, couponPercent, normalizeCoupon, StoreError, validProductId, validQuantity, validRequestId } from "./checkout.rules.js";
import { Cart, Product } from "./store.model.js";

const empty = { items: [], couponCode: "", version: 0 };
const toItems = (quantities) => [...quantities].map(([productId, quantity]) => ({ productId, quantity }));

export const cartView = async (cart) => {
    const products = cart.items.length
        ? await Product.find({ id: { $in: cart.items.map(({ productId }) => productId) } }).lean()
        : [];
    const byId = new Map(products.map((product) => [product.id, product]));
    const items = cart.items.map(({ productId, quantity }) => {
        const product = byId.get(productId);
        const available = Boolean(product?.active && product.stock > 0);
        return {
            product: product
                ? { ...publicProduct(product), stock: available ? product.stock : 0 }
                : { id: productId, name: "Unavailable product", price: "", stock: 0 },
            quantity,
        };
    });
    return { items, couponCode: cart.couponCode, version: cart.version };
};

export const getCart = async (userId) => cartView(await Cart.findOne({ user: userId }).lean() ?? empty);

const readChange = async (input) => {
    const { action, requestId, productId, quantity, couponCode } = input ?? {};
    if (!validRequestId(requestId)) throw new StoreError(400, "Invalid cart update reference.");

    switch (action) {
        case "coupon": {
            if (typeof couponCode !== "string") throw new StoreError(400, "Enter a valid coupon code.");
            const code = normalizeCoupon(couponCode);
            await couponPercent(code);
            return { action, requestId, couponCode: code };
        }
        case "merge": {
            const incoming = cartQuantities(input.items);
            const products = await Product.find({ id: { $in: [...incoming.keys()] }, active: true })
                .select("id stock -_id").lean();
            const available = new Map(products.filter(({ stock }) => stock > 0).map(({ id, stock }) => [id, stock]));
            const quantities = new Map([...incoming].flatMap(([id, count]) => (
                available.has(id) ? [[id, Math.min(count, available.get(id))]] : []
            )));
            const code = normalizeCoupon(couponCode);
            await couponPercent(code);
            return { action, requestId, quantities, couponCode: code };
        }
        case "add":
        case "quantity":
            if (!validProductId(productId) || !validQuantity(quantity)) {
                throw new StoreError(400, "Enter a valid product and quantity.");
            }
            return { action, requestId, productId, quantity };
        case "remove":
            if (!validProductId(productId)) throw new StoreError(400, "Enter a valid product.");
            return { action, requestId, productId };
        default:
            throw new StoreError(400, "Invalid cart action.");
    }
};

const applyChange = async (cart, change) => {
    const quantities = new Map(cart.items.map(({ productId, quantity }) => [productId, quantity]));
    let couponCode = cart.couponCode;
    switch (change.action) {
        case "coupon":
            couponCode = change.couponCode;
            break;
        case "merge":
            for (const [id, quantity] of change.quantities) {
                if (quantities.has(id) || quantities.size < 30) {
                    quantities.set(id, Math.max(quantities.get(id) ?? 0, quantity));
                }
            }
            couponCode ||= change.couponCode;
            break;
        case "remove":
            quantities.delete(change.productId);
            break;
        default: {
            const { productId, quantity, action } = change;
            const previous = quantities.get(productId) ?? 0;
            if (action === "quantity" && !previous) throw new StoreError(409, "That product is no longer in your cart.");
            if (!previous && quantities.size >= 30) throw new StoreError(400, "A cart can contain up to 30 different products.");
            const product = await Product.findOne({ id: productId, active: true }).select("name stock").lean();
            if (!product?.stock) throw new StoreError(409, "That product is currently unavailable.");
            const next = action === "add" ? previous + quantity : quantity;
            if (next > product.stock || next > 99) {
                throw new StoreError(409, `You can add up to ${Math.min(product.stock, 99)} of ${product.name}.`);
            }
            quantities.set(productId, next);
        }
    }
    return { items: toItems(quantities), couponCode };
};

export const changeCart = async (userId, input) => {
    if (input?.accountId != null && input.accountId !== String(userId)) {
        throw new StoreError(403, "This cart update belongs to another account.");
    }
    const change = await readChange(input);
    for (let attempt = 0; attempt < 8; attempt++) {
        const stored = await Cart.findOne({ user: userId }).lean();
        if (stored?.recentRequests?.includes(change.requestId)) return cartView(stored);

        const updated = await applyChange(stored ?? empty, change);
        if (!stored) {
            try {
                const created = await Cart.create({
                    user: userId, ...updated, version: 1, recentRequests: [change.requestId],
                });
                return cartView(created);
            } catch (error) {
                if (error.code !== 11000) throw error;
                continue;
            }
        }

        const cart = await Cart.findOneAndUpdate(
            { _id: stored._id, version: stored.version },
            {
                $set: updated, $inc: { version: 1 },
                $push: { recentRequests: { $each: [change.requestId], $slice: -60 } },
            },
            { new: true, runValidators: true },
        ).lean();
        if (cart) return cartView(cart);
    }
    throw new StoreError(409, "Your cart changed on another device. Refresh and try again.");
};
