import { configDotenv } from "dotenv";
import mongoose from "mongoose";
import connectDB from "../src/config/db.js";
import User from "../src/modules/user/user.model.js";

configDotenv({ path: [".env.local", ".env"], quiet: true });

const email = process.argv[2]?.trim().toLowerCase();
if (!email) throw new Error("Usage: npm run make-admin -- customer@example.com");

try {
    await connectDB();
    const user = await User.findOneAndUpdate({ email }, { $set: { role: "admin" } });
    if (!user) throw new Error("Register the account before granting administrator access.");
    console.log(`Administrator access granted to ${email}.`);
} finally {
    await mongoose.disconnect();
}
