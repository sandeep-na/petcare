import { createHash, randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { emailAvailable, sendEmail } from "./mailer.js";

const schema = new mongoose.Schema({
    _id: String,
    message: mongoose.Schema.Types.Mixed,
    attempts: { type: Number, default: 0 },
    nextAttemptAt: Date,
    lease: String,
    sentAt: Date,
});
schema.index({ nextAttemptAt: 1 });

export const EmailJob = mongoose.model("EmailJob", schema);

export const enqueueEmail = (key, message, session) =>
    EmailJob.updateOne({ _id: key }, {
        $setOnInsert: { message, nextAttemptAt: new Date() },
    }, { upsert: true, session });

const deliver = async (job) => {
    const filter = { _id: job._id, lease: job.lease };
    try {
        const hash = createHash("sha256").update(job._id).digest("hex");
        await sendEmail({ ...job.message, messageId: `<${hash}@${new URL(process.env.FRONTEND_URL || "http://localhost:5173").hostname}>` });
    } catch (error) {
        const wait = Math.min(30_000 * 2 ** Math.min(job.attempts, 10), 60 * 60_000);
        await EmailJob.updateOne(filter, {
            $inc: { attempts: 1 },
            $set: { nextAttemptAt: new Date(Date.now() + wait) },
            $unset: { lease: 1 },
        });
        console.error("PetCare email delivery will retry.", error.code ?? error.name);
        return;
    }
    await EmailJob.updateOne(filter, {
        $set: { sentAt: new Date() },
        $unset: { nextAttemptAt: 1, lease: 1, message: 1 },
    });
};

let running = false;
export const deliverQueuedEmails = async () => {
    if (running || !emailAvailable()) return;
    running = true;
    try {
        for (let count = 0; count < 20; count++) {
            const now = new Date();
            const job = await EmailJob.findOneAndUpdate(
                { nextAttemptAt: { $lte: now } },
                { $set: { lease: randomUUID(), nextAttemptAt: new Date(now.getTime() + 120_000) } },
                { new: true, sort: { nextAttemptAt: 1 } },
            ).lean();
            if (!job) return;
            await deliver(job);
        }
    } catch (error) {
        console.error("PetCare email outbox could not be processed.", error.code ?? error.name);
    } finally {
        running = false;
    }
};

export const startEmailDelivery = () => {
    if (!emailAvailable()) {
        console.warn("PetCare email delivery is waiting for SMTP configuration.");
        return;
    }
    void deliverQueuedEmails();
    setInterval(deliverQueuedEmails, 2000).unref();
};
