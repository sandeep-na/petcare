import mongoose from "mongoose";

export const addressSchema = new mongoose.Schema({
    firstName: { type: String, trim: true, default: "" },
    lastName: { type: String, trim: true, default: "" },
    country: { type: String, trim: true, default: "" },
    address1: { type: String, trim: true, default: "" },
    address2: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    state: { type: String, trim: true, default: "" },
    postalCode: { type: String, trim: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
}, { _id: false });

const orderItemSchema = new mongoose.Schema({
    product: { type: mongoose.Schema.Types.Mixed, required: true },
    quantity: { type: Number, min: 1, required: true },
}, { _id: false });

const orderSchema = new mongoose.Schema({
    id: { type: String, required: true },
    status: { type: String, enum: ["In Progress", "Delivered", "Cancelled"], default: "In Progress" },
    createdAt: { type: Date, default: Date.now },
    items: { type: [orderItemSchema], required: true },
    subtotal: { type: Number, min: 0, required: true },
    shipping: { type: Number, min: 0, required: true },
    discount: { type: Number, min: 0, default: 0 },
    total: { type: Number, min: 0, required: true },
    paymentMethod: { type: String, enum: ["google-pay", "paypal", "cash-on-delivery"], required: true },
}, { _id: false });

const savedCardSchema = new mongoose.Schema({
    id: { type: String, required: true },
    brand: { type: String, enum: ["Visa", "Mastercard"], required: true },
    lastFour: { type: String, match: /^\d{4}$/, required: true },
}, { _id: false });

const notificationSchema = new mongoose.Schema({
    id: { type: String, required: true },
    type: { type: String, required: true, maxlength: 40 },
    title: { type: String, required: true, maxlength: 160 },
    description: { type: String, required: true, maxlength: 500 },
    createdAt: { type: Date, default: Date.now },
    read: { type: Boolean, default: false },
}, { _id: false });

const schema = new mongoose.Schema({
    fullName:{
        type: String,
        required: true
    },
    email:{
        type:String,
        required:true,
        unique:true,
        lowercase:true,
        trim:true,
        match:/^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    password:{
        type:String,
        required:true,
    },
    phone: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    addresses: {
        billing: { type: addressSchema, default: null },
        shipping: { type: addressSchema, default: null },
    },
    wishlist: { type: [String], default: [] },
    role: { type: String, enum: ["customer", "admin"], default: "customer" },
    sessionVersion: { type: Number, default: 0 },
    emailVerifiedAt: Date,
    passwordReset: {
        tokenHash: String,
        expiresAt: Date,
        requestedAt: Date,
    },
    orders: { type: [orderSchema], default: [] },
    savedCards: { type: [savedCardSchema], default: [] },
    notifications: { type: [notificationSchema], default: [] },
},
{timestamps: true}
)

const createmodel = mongoose.model("user", schema);

export default createmodel;
