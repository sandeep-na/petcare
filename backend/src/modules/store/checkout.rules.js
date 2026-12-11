import { Coupon } from "./store.model.js";

export class StoreError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

export const normalizeCoupon = (code) => typeof code === "string" ? code.trim().toUpperCase() : "";
export const validCouponCode = (code) => /^[A-Z0-9-]{1,32}$/.test(code);

export const couponPercent = async (code, session) => {
    if (!code) return 0;
    if (!validCouponCode(code)) throw new StoreError(400, "That coupon code is not valid.");
    const discount = await Coupon.findOne({
        code, active: true, $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
    }).select("percent -_id").session(session ?? null).lean();
    if (!discount) throw new StoreError(400, "That coupon is invalid or has expired. Remove it or enter a different code.");
    return discount.percent;
};

export const validProductId = (id) => typeof id === "string" && Boolean(id.trim()) && id.length <= 80;
export const validQuantity = (quantity) => Number.isInteger(quantity) && quantity >= 1 && quantity <= 99;
export const validRequestId = (id) => typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id);

export const cartQuantities = (items) => {
    if (!Array.isArray(items) || items.length > 30) {
        throw new StoreError(400, "Provide up to 30 different products.");
    }
    const quantities = new Map();
    for (const item of items) {
        const { productId, quantity } = item ?? {};
        if (!validProductId(productId) || !validQuantity(quantity) || quantities.has(productId)) {
            throw new StoreError(400, "One or more cart items are invalid.");
        }
        quantities.set(productId, quantity);
    }
    return quantities;
};
