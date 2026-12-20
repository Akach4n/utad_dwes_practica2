import mongoose from "mongoose";
import { logger } from "../utils/logger.js";

export const connectDB = async () => {
  await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.DB_NAME });
  logger.info("DB", `MongoDB connected to ${mongoose.connection.name}`);
};
