import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { emailAvailable, emailDeliveryMode, frontendUrl, sendEmail } from "../email/mailer.js";
import { deliverQueuedEmails, enqueueEmail } from "../email/outbox.js";
import { cleanEmail, StoreError, validEmail } from "../store/order.service.js";
import User from "./user.model.js";

const CODE_LIFETIME = 10 * 60_000;
const REGISTRATION_LIFETIME = 60 * 60_000;
const RESEND_DELAY = 60_000;
const MAX_ATTEMPTS = 5;

const schema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    fullName: String,
    password: String,
    challengeHash: { type: String, required: true, unique: true },
    codeHash: { type: String, required: true },
    codeExpiresAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true, expires: 0 },
    sentAt: { type: Date, required: true },
    attempts: { type: Number, required: true },
});

export const PendingRegistration = mongoose.model("PendingRegistration", schema);

const digest = (value) => createHash("sha256").update(value).digest("hex");
const codeDigest = (challengeHash, code) => createHmac("sha256", process.env.JWT_SECRET)
    .update(`registration:${challengeHash}:${code}`).digest("hex");

const findChallenge = (body) => {
    const id = body?.verificationId;
    if (typeof id !== "string" || !/^[a-f0-9]{64}$/.test(id)) {
        throw new StoreError(400, "Start registration again to get a verification code.");
    }
    return digest(id);
};

const newCode = (challengeHash, now) => {
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const fields = { codeHash: codeDigest(challengeHash, code), codeExpiresAt: new Date(now.getTime() + CODE_LIFETIME), sentAt: now, attempts: 0 };
    return { code, fields };
};

const unavailable = () => new StoreError(503, "Verification email is temporarily unavailable. Please try again.");
const sendCode = (email, code) => sendEmail({
    to: email,
    subject: "Verify your PetCare email",
    text: `Your PetCare verification code is ${code}.\n\nEnter this code within 10 minutes to finish creating your account. If you did not request it, you can ignore this email.`,
    template: { kind: "verification", code },
});

const readAccountDetails = (body) => {
    const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : "";
    const { password } = body ?? {};
    if (!fullName || fullName.length > 120) {
        throw new StoreError(400, "Enter your full name.");
    }
    if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
        throw new StoreError(400, "Password must be between 8 characters and 72 bytes.");
    }
    return { fullName, password };
};

const beginRegistration = async (email, res, account) => {
    if (!validEmail(email)) throw new StoreError(400, "Enter a valid email address.");
    if (!emailAvailable()) throw unavailable();
    if (await User.exists({ email })) throw new StoreError(409, "This email is already registered.");

    const verificationId = randomBytes(32).toString("hex");
    const challengeHash = digest(verificationId);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + REGISTRATION_LIFETIME);
    const { code, fields } = newCode(challengeHash, now);
    const update = {
        $set: { challengeHash, ...fields, expiresAt },
    };
    if (account) Object.assign(update.$set, { fullName: account.fullName, password: await bcrypt.hash(account.password, 10) });
    else update.$unset = { fullName: 1, password: 1 };

    try {
        await PendingRegistration.updateOne(
            { email, sentAt: { $lte: new Date(now.getTime() - RESEND_DELAY) } },
            update,
            { upsert: true },
        );
    } catch (error) {
        if (error.code === 11000) throw new StoreError(429, "Wait one minute before requesting another verification code.");
        throw error;
    }

    try {
        await sendCode(email, code);
    } catch (error) {
        console.error("PetCare verification email could not be delivered.", error.code ?? error.name);
        await PendingRegistration.deleteOne({ challengeHash, codeHash: fields.codeHash });
        throw unavailable();
    }
    const delivery = emailDeliveryMode();
    return res.status(202).json({
        verificationId, expiresAt, delivery,
        message: delivery === "smtp" ? "Enter the verification code sent to your email." : "Use the verification code printed in the backend terminal.",
    });
};

export const registerUser = (req, res) =>
    beginRegistration(cleanEmail(req.body?.email), res, readAccountDetails(req.body));

export const requestRegistrationCode = (req, res) => beginRegistration(cleanEmail(req.body?.email), res);

export const resendRegistrationCode = async (req, res) => {
    const challengeHash = findChallenge(req.body);
    if (!emailAvailable()) throw unavailable();
    const now = new Date();
    const { code, fields } = newCode(challengeHash, now);
    const previous = await PendingRegistration.findOneAndUpdate(
        { challengeHash, expiresAt: { $gt: now }, sentAt: { $lte: new Date(now.getTime() - RESEND_DELAY) } },
        { $set: fields },
    ).lean();
    if (!previous) {
        if (await PendingRegistration.exists({ challengeHash, expiresAt: { $gt: now } })) {
            throw new StoreError(429, "Wait one minute before requesting another verification code.");
        }
        throw new StoreError(400, "This registration has expired. Start again to get a code.");
    }

    try {
        await sendCode(previous.email, code);
    } catch (error) {
        console.error("PetCare verification email could not be delivered.", error.code ?? error.name);
        const { codeHash, codeExpiresAt, attempts, sentAt } = previous;
        await PendingRegistration.updateOne({ challengeHash, codeHash: fields.codeHash }, {
            $set: { codeHash, codeExpiresAt, attempts, sentAt },
        });
        throw unavailable();
    }
    const delivery = emailDeliveryMode();
    return res.json({
        delivery,
        message: delivery === "smtp" ? "A new verification code was sent." : "A new verification code was printed in the backend terminal.",
    });
};

export const verifyRegistration = async (req, res) => {
    const challengeHash = findChallenge(req.body);
    const { code } = req.body;
    if (typeof code !== "string" || !/^\d{6}$/.test(code)) {
        throw new StoreError(400, "Enter the six-digit verification code.");
    }

    const account = req.body.email === undefined ? null : readAccountDetails(req.body);
    const email = account ? cleanEmail(req.body.email) : null;
    if (account && !validEmail(email)) throw new StoreError(400, "Enter a valid email address.");
    const signup = account ? { email } : { fullName: { $exists: true }, password: { $exists: true } };
    const now = new Date();
    const pending = await PendingRegistration.findOneAndUpdate(
        { challengeHash, ...signup, expiresAt: { $gt: now }, codeExpiresAt: { $gt: now }, attempts: { $lt: MAX_ATTEMPTS } },
        { $inc: { attempts: 1 } },
    ).lean();
    const codeHash = codeDigest(challengeHash, code);
    if (!pending || !timingSafeEqual(Buffer.from(pending.codeHash, "hex"), Buffer.from(codeHash, "hex"))) {
        throw new StoreError(400, "This code is incorrect or expired. Try again or request a new code.");
    }

    const fullName = account?.fullName ?? pending.fullName;
    const password = account ? await bcrypt.hash(account.password, 10) : pending.password;
    await mongoose.connection.transaction(async (session) => {
        const verifiedAt = new Date();
        const registration = await PendingRegistration.findOneAndDelete({
            challengeHash, codeHash, expiresAt: { $gt: verifiedAt }, codeExpiresAt: { $gt: verifiedAt },
        }, { session });
        if (!registration) throw new StoreError(400, "This code has expired or already been used.");
        const user = new User({
            email: registration.email, fullName, password, emailVerifiedAt: verifiedAt,
        });
        await user.save({ session });
        const href = frontendUrl("/shop").toString();
        await enqueueEmail(`welcome:${user._id}`, {
            to: user.email,
            subject: "Registration successful | PetCare",
            text: `Hi ${user.fullName},\n\nYour PetCare registration was successful. You can now sign in with this email address.\n\nBrowse the shop: ${href}`,
            template: { kind: "welcome", title: "Registration successful", name: user.fullName, href },
        }, session);
    });
    void deliverQueuedEmails();
    return res.status(201).json({ message: "Email verified. You can now sign in." });
};
