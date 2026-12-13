import mongoose from "mongoose";
import { setTimeout as delay } from "node:timers/promises";
import { log } from "../utils/logger.js";

export default async function connectDB() {
  // The driver resumes monitoring automatically after the first connection.
  mongoose.connection.on("disconnected", () => log("warn", "database.disconnected"));
  mongoose.connection.on("connected", () => log("info", "database.connected"));
  mongoose.connection.on("error", error => log("error", "database.error", { type: error.name }));
  let backoff = 1000;
  for (;;) {
    try {
      await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
      return;
    } catch (error) {
      if (error.name === "MongoParseError" || error.code === 18) throw error;
      log("warn", "database.retry", { backoff, type: error.name });
      await delay(backoff);
      backoff = Math.min(30000, backoff * 2);
    }
  }
}
