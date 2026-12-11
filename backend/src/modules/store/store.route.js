import { Router, json } from "express";
import { rateLimit } from "express-rate-limit";
import authenticateUser from "../user/auth.middleware.js";
import { publicProduct } from "./catalog.js";
import { cancelOrder, cleanEmail, quoteOrder, shippingInfo, StoreError, updateFulfillment, validEmail } from "./order.service.js";
import { onlineAvailable } from "./payment.js";
import productAdminRouter, { getGalleryImage, getProductImage } from "./product.route.js";
import { Coupon, Order, Product, Review, Subscriber } from "./store.model.js";

import { normalizeCoupon, validCouponCode } from "./checkout.rules.js";

const router = Router();
const adminOnly = (req, _res, next) => {
    if (req.user.role !== "admin") throw new StoreError(403, "Administrator access is required.");
    next();
};
const admin = [authenticateUser, adminOnly];
router.use("/admin/products", ...admin, productAdminRouter);
router.use(json({ limit: "64kb" }));
const submissions = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false,
    message: { message: "Too many submissions. Try again later." } });

router.get("/products", async (_req, res) => {
    const products = await Product.find({ active: true }).sort({ _id: 1 }).lean();
    return res.json({ products: products.map(publicProduct), shipping: shippingInfo(), onlinePayment: onlineAvailable() });
});
router.get("/products/:id/image", getProductImage);
router.get("/products/:id/images/:key", getGalleryImage);
router.post("/quote", async (req, res) => res.json(await quoteOrder(req.body)));
router.get("/products/:id/reviews", async (req, res) => {
    const reviews = await Review.find({ productId: req.params.id }).sort({ updatedAt: -1 }).limit(100).lean();
    return res.json({ reviews: reviews.map(publicReview) });
});

const publicReview = ({ _id, name, text, rating, updatedAt }) => ({ id: _id, name, text, rating, date: updatedAt });

router.put("/products/:id/reviews", submissions, authenticateUser, async (req, res) => {
    const { rating, text } = req.body ?? {};
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || typeof text !== "string" || !text.trim() || text.trim().length > 1500) {
        throw new StoreError(400, "Enter a rating and a review of up to 1500 characters.");
    }
    const productId = req.params.id;
    if (!await Product.exists({ id: productId, active: true })) throw new StoreError(404, "Product not found.");

    const review = await Review.findOneAndUpdate(
        { productId, user: req.user._id }, { $set: { name: req.user.fullName, rating, text: text.trim() } },
        { upsert: true, new: true, runValidators: true },
    ).lean();
    return res.json({ review: publicReview(review) });
});
router.post("/newsletter", submissions, async (req, res) => {
    const email = cleanEmail(req.body?.email);
    if (!validEmail(email)) throw new StoreError(400, "Enter a valid email address.");
    try {
        await Subscriber.updateOne({ email }, { $setOnInsert: { email } }, { upsert: true });
    } catch (error) {
        if (error.code !== 11000) throw error;
    }
    return res.status(201).json({ message: "Thanks for subscribing." });
});

const readCoupon = (body) => {
    const { percent, active, expiresAt } = body ?? {};
    if (!Number.isInteger(percent) || percent < 1 || percent > 100 || typeof active !== "boolean") {
        throw new StoreError(400, "Enter a whole-number discount from 1% to 100%.");
    }
    if (expiresAt != null && typeof expiresAt !== "string") throw new StoreError(400, "Enter a valid expiration date.");
    const expires = expiresAt ? new Date(expiresAt) : null;
    if (expires && !Number.isFinite(expires.getTime())) throw new StoreError(400, "Enter a valid expiration date.");
    return { percent, active, expiresAt: expires };
};
const publicCoupon = ({ code, percent, active, expiresAt }) => ({ code, percent, active, expiresAt });

router.get("/admin/coupons", ...admin, async (_req, res) => {
    const coupons = await Coupon.find().sort({ code: 1 }).lean();
    return res.json({ coupons: coupons.map(publicCoupon) });
});
router.post("/admin/coupons", ...admin, async (req, res) => {
    const code = normalizeCoupon(req.body?.code);
    if (!validCouponCode(code)) throw new StoreError(400, "Use letters, numbers or hyphens for the coupon code.");
    const coupon = await Coupon.create({ code, ...readCoupon(req.body) });
    return res.status(201).json({ coupon: publicCoupon(coupon) });
});
router.put("/admin/coupons/:code", ...admin, async (req, res) => {
    const coupon = await Coupon.findOneAndUpdate(
        { code: normalizeCoupon(req.params.code) },
        { $set: readCoupon(req.body) },
        { new: true, runValidators: true },
    ).lean();
    if (!coupon) throw new StoreError(404, "Coupon not found.");
    return res.json({ coupon: publicCoupon(coupon) });
});

const adminOrder = ({ id, status, paymentStatus, paymentMethod, shippingAddress, total, notes, createdAt, items }) =>
    ({ id, status, paymentStatus, paymentMethod, shippingAddress, total, notes, createdAt, items });
router.get("/admin/orders", ...admin, async (req, res) => {
    const page = Math.max(1, Math.min(10000, Number.parseInt(req.query.page, 10) || 1));
    const orders = await Order.find().sort({ createdAt: -1 }).skip((page - 1) * 50).limit(51).lean();
    return res.json({ orders: orders.slice(0, 50).map(adminOrder), hasMore: orders.length > 50 });
});
router.patch("/admin/orders/:id", ...admin, async (req, res) => {
    const order = req.body?.status === "Cancelled"
        ? await cancelOrder({ id: req.params.id }, { allowAlreadyCancelled: true })
        : await updateFulfillment(req.params.id, req.body?.status);
    return res.json({ order: adminOrder(order) });
});

export default router;
