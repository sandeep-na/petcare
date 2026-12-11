import mongoose from "mongoose";
import { addressSchema } from "../user/user.model.js";

const { Schema, model } = mongoose;

const galleryUploadSchema = new Schema({
    key: { type: String, required: true },
    data: { type: Buffer, required: true },
    contentType: { type: String, required: true },
}, { _id: false });

const productSchema = new Schema({
    id: { type: String, required: true, unique: true, maxlength: 80 },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    brand: { type: String, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 2000 },
    image: { type: String, trim: true, maxlength: 500 },
    imageData: { type: Buffer, select: false },
    imageType: { type: String, select: false },
    galleryImages: { type: [String], default: undefined },
    galleryUploads: { type: [galleryUploadSchema], select: false },
    visual: { type: String, maxlength: 20 },
    package: { type: String, maxlength: 20 },
    badge: { type: String, trim: true, maxlength: 20 },
    featuredCollection: { type: String, trim: true, maxlength: 80 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    priceCents: { type: Number, required: true, min: 1, max: 1000000 },
    stock: { type: Number, required: true, min: 0, max: 1000000 },
    active: { type: Boolean, default: true },
}, { timestamps: true });

const cartItemSchema = new Schema({
    productId: { type: String, required: true, maxlength: 80 },
    quantity: { type: Number, required: true, min: 1, max: 99, validate: Number.isInteger },
}, { _id: false });

const cartSchema = new Schema({
    user: { type: Schema.Types.ObjectId, required: true, unique: true, ref: "user" },
    items: { type: [cartItemSchema], default: [] },
    couponCode: { type: String, default: "" },
    version: { type: Number, default: 0, min: 0 },
    recentRequests: { type: [String], default: [] },
}, { timestamps: true });

const couponSchema = new Schema({
    code: { type: String, required: true, unique: true, match: /^[A-Z0-9-]{1,32}$/ },
    percent: { type: Number, required: true, min: 1, max: 100, validate: Number.isInteger },
    active: { type: Boolean, default: true },
    expiresAt: { type: Date, default: null },
}, { timestamps: true });

const orderItemSchema = new Schema({
    product: { type: Schema.Types.Mixed, required: true },
    quantity: { type: Number, min: 1, max: 99, required: true },
}, { _id: false });

const orderSchema = new Schema({
    id: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, required: true, ref: "user" },
    requestId: { type: String, required: true },
    status: {
        type: String,
        enum: ["Awaiting Payment", "In Progress", "Shipped", "Delivered", "Cancelled"],
        required: true,
    },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, min: 0, required: true },
    shipping: { type: Number, min: 0, required: true },
    discount: { type: Number, min: 0, required: true },
    total: { type: Number, min: 0, required: true },
    couponCode: { type: String, default: "" },
    couponPercent: { type: Number, min: 0, max: 100, default: 0 },
    billingAddress: { type: addressSchema, required: true },
    shippingAddress: { type: addressSchema, required: true },
    notes: { type: String, maxlength: 500, default: "" },
    paymentMethod: { type: String, enum: ["cash-on-delivery", "stripe"], required: true },
    paymentStatus: { type: String, enum: ["Unpaid", "Paid", "Cancelled"], default: "Unpaid" },
    stripeSessionId: String,
    shippedAt: Date,
    deliveredAt: Date,
}, { timestamps: true });
orderSchema.index({ user: 1, requestId: 1 }, { unique: true });
orderSchema.index({ user: 1, createdAt: -1 });

const reviewSchema = new Schema({
    productId: { type: String, required: true },
    user: { type: Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    text: { type: String, required: true, maxlength: 1500 },
}, { timestamps: true });
reviewSchema.index({ productId: 1, user: 1 }, { unique: true });

const subscriberSchema = new Schema({
    email: { type: String, required: true, unique: true },
}, { timestamps: true });

export const Cart = model("Cart", cartSchema);
export const Coupon = model("Coupon", couponSchema);
export const Product = model("Product", productSchema);
export const Order = model("Order", orderSchema);
export const Review = model("Review", reviewSchema);
export const Subscriber = model("Subscriber", subscriberSchema);
