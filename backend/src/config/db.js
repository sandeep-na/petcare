import mongoose from "mongoose"

const connectDB = async () => {
    if (!process.env.MONGOOSE_URL) {
        throw new Error("MONGOOSE_URL is required to start the backend.");
    }

    await mongoose.connect(process.env.MONGOOSE_URL, { serverSelectionTimeoutMS: 10000 });
    console.log("MongoDB connected successfully.");
}

export default connectDB;