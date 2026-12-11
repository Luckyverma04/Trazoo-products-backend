import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import cloudinary from "cloudinary";

// 🔥 FORCE env load HERE (ESM FIX) - use process.cwd() for reliability
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

// 🔥 CONFIG AFTER env is loaded
cloudinary.v2.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export default cloudinary.v2;
