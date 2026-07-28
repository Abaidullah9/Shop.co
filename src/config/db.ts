import mongoose from "mongoose";

const connectDB = async () => {
  try {
    // Disabling retryWrites ensures compatibility with some older MongoDB deployments 
    // and specific transaction setups where retryable writes are not supported.
    const connection = await mongoose.connect((process.env.MONGO_URI as string).trim(), { retryWrites: false } as any);
    console.log(`MongoDB Connected: ${connection.connection.host}`);
  } catch (error) {
    console.error("Error connecting to MongoDB:", error);
    process.exit(1);
  }
};

export default connectDB;