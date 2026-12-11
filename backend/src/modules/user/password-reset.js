import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import User from "./user.model.js";
import { cleanEmail, StoreError, validEmail } from "../store/order.service.js";
import { emailAvailable, frontendUrl, sendEmail } from "../email/mailer.js";

const digest = (token) => createHash("sha256").update(token).digest("hex");
export const requestReset = async (req, res) => {
    const email = cleanEmail(req.body?.email);
    if (!validEmail(email)) throw new StoreError(400, "Enter a valid email address.");
    if (!emailAvailable()) {
        throw new StoreError(503, "Password reset email is temporarily unavailable.");
    }
    const now = new Date();
    const token = randomBytes(32).toString("hex");
    const tokenHash = digest(token);
    const user = await User.findOneAndUpdate(
        { email, "passwordReset.requestedAt": { $not: { $gte: new Date(now.getTime() - 60_000) } } },
        { $set: { passwordReset: { tokenHash, requestedAt: now, expiresAt: new Date(now.getTime() + 30 * 60_000) } } },
    );
    if (user) {
        const link = frontendUrl("/set-new-password");
        link.hash = new URLSearchParams({ token }).toString();
        // Keep the public response identical whether or not the address exists.
        void sendEmail({
            to: email, subject: "Reset your PetCare password",
            text: `Use this link within 30 minutes to reset your password: ${link}\n\nIf you did not request this, you can ignore this email.`,
            template: { kind: "reset", href: link.toString() },
        }).catch(async (error) => {
            console.error("Password reset email could not be delivered.", error.code ?? error.name);
            await User.updateOne({ _id: user._id, "passwordReset.tokenHash": tokenHash }, { $unset: { passwordReset: 1 } })
                .catch(() => console.error("Could not clear the unused password reset."));
        });
    }
    return res.status(202).json({ message: "If an account exists for this email, a reset link will be sent." });
};

export const resetPassword = async (req, res) => {
    const { token, password } = req.body ?? {};
    if (typeof token !== "string" || !/^[0-9a-f]{64}$/.test(token) ||
        typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) {
        throw new StoreError(400, "Enter a valid reset link and a new password of at least 8 characters (maximum 72 bytes).");
    }
    const filter = { "passwordReset.tokenHash": digest(token), "passwordReset.expiresAt": { $gt: new Date() } };
    if (!await User.exists(filter)) throw new StoreError(400, "This reset link is invalid or has expired.");
    const newHash = await bcrypt.hash(password, 10);
    filter["passwordReset.expiresAt"].$gt = new Date();
    const user = await User.findOneAndUpdate(filter, {
        $set: { password: newHash }, $unset: { passwordReset: 1 }, $inc: { sessionVersion: 1 },
    });
    if (!user) throw new StoreError(400, "This reset link is invalid or has expired.");
    return res.json({ message: "Password changed. Sign in with your new password." });
};
