import { configDotenv } from "dotenv";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import connectDB from "./src/config/db.js";
import { EmailJob, startEmailDelivery } from "./src/modules/email/outbox.js";
import storeRouter from "./src/modules/store/store.route.js";
import { ensureCatalog, ensureCoupons } from "./src/modules/store/catalog.js";
import { Cart, Order, Review, Subscriber } from "./src/modules/store/store.model.js";
import { onlineAvailable, reconcileExpiredPayments, stripeWebhook } from "./src/modules/store/payment.js";
import User from "./src/modules/user/user.model.js";
import userRouter from "./src/modules/user/user.route.js";
import { PendingRegistration } from "./src/modules/user/registration.js";

configDotenv({ path: [".env.local", ".env"], quiet: true });
const app = express();
const frontend = process.env.FRONTEND_URL || "http://localhost:5173";
const origin = new URL(frontend).origin;
if (process.env.TRUST_PROXY_HOPS) app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS));
app.use(cors({ origin, credentials: true }));
app.post("/store/webhooks/stripe", express.raw({ type: "application/json" }), stripeWebhook);
app.use((req, res, next) => {
    const requestOrigin = req.get("origin");
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && requestOrigin && requestOrigin !== origin) {
        return res.status(403).json({ message: "This request origin is not permitted." });
    }
    return next();
});
app.get("/health", (_req, res) => res.sendStatus(mongoose.connection.readyState === 1 ? 200 : 503));
app.use("/user", express.json({ limit: "64kb" }), userRouter);
app.use("/store", storeRouter);
app.use((_req, res) => res.status(404).json({ message: "This endpoint does not exist." }));
app.use((error, _req, res, _next) => {
    if (error.code === 11000) return res.status(409).json({ message: "That value is already in use." });
    if (error.type === "entity.too.large") return res.status(413).json({ message: "The request is too large." });
    if (error.code === 20) {
        return res.status(503).json({ message: "Checkout requires a MongoDB replica set." });
    }
    const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 600 ? error.status : 500;
    if (status === 500) console.error("PetCare request failed.", error.code ?? error.name);
    return res.status(status).json({ message: status === 500 ? "Something went wrong. Try again." : error.message });
});

const start = async () => {
    if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is required.");
    await connectDB();
    await Promise.all([
        ensureCatalog(), ensureCoupons(), User.init(), Order.init(), Cart.init(), Review.init(),
        Subscriber.init(), PendingRegistration.init(), EmailJob.init(),
    ]);
    startEmailDelivery();
    const port = Number(process.env.PORT) || 6600;
    if (onlineAvailable()) {
        const reconcile = () => reconcileExpiredPayments().catch((error) => {
            console.error("Payment reconciliation failed.", error.code ?? error.name);
        });
        await reconcile();
        setInterval(reconcile, 5 * 60 * 1000).unref();
    }
    app.listen(port, () => console.log(`PetCare API is ready at http://localhost:${port}`));
};

start().catch(async (error) => {
    console.error("Backend startup failed.", error.message);
    await mongoose.disconnect();
    process.exitCode = 1;
});
