import "dotenv/config";
import express from "express";
import cors from "cors";
import axios from "axios";

import connectDB from "./src/config/db.js";
import authRoute from "./src/routes/user.route.js";
import enquiryRoute from "./src/routes/enquiry.route.js";
import giftKitRoutes from "./src/routes/giftKit.route.js";
import { createDefaultAdmin } from "./src/controllers/user.controller.js";
import proposalRequestRoute from "./src/routes/proposalRequest.route.js";
import adminDashboardRoutes from "./src/routes/adminDashboard.route.js";
import adminDashboardRoute from "./src/routes/adminDashboard.route.js";

/* =====================================================
   ENV VALIDATION
===================================================== */

const requiredEnvVars = [
  "MONGO_URI",
  "JWT_SECRET",
  "EMAIL_USER",
  "EMAIL_PASS",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
];

// Validate JWT_SECRET strength (warn in dev, error in production)
if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
  const msg = "JWT_SECRET should be at least 32 characters for security";
  if (process.env.NODE_ENV === "production") {
    console.error(`❌ ${msg}`);
    process.exit(1);
  } else {
    console.warn(`⚠️ ${msg}`);
  }
}

const missingEnvVars = requiredEnvVars.filter((key) => !process.env[key]);

if (missingEnvVars.length > 0) {
  console.error("❌ Missing required environment variables:");
  missingEnvVars.forEach((key) => console.error(`  - ${key}`));
  console.error("\nPlease check your .env file");
  process.exit(1);
}

/* =====================================================
   DATABASE
===================================================== */

await connectDB();

/* =====================================================
   APP INIT
===================================================== */

const app = express();
app.use((req, res, next) => {
  console.log("🔥 INCOMING REQUEST:", req.method, req.originalUrl);
  console.log("🌐 ORIGIN:", req.headers.origin || "none");
  next();
});

/* =====================================================
   CORS CONFIG
===================================================== */

// CORS origins from env with sensible defaults
const corsOriginsEnv = process.env.CORS_ORIGINS || "";
const allowedOrigins = corsOriginsEnv
  ? corsOriginsEnv.split(",").map((o) => o.trim())
  : [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "https://trazooglobal.com",
      "https://www.trazooglobal.com",
    ];

const isLocalDevOrigin = (origin) =>
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without Origin
      // Postman / Thunder Client / server-to-server
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin) || isLocalDevOrigin(origin)) {
        return callback(null, true);
      }

      console.log("❌ CORS blocked origin:", origin);

      return callback(new Error("CORS not allowed"));
    },

    credentials: true,

    methods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
    ],
  })
);

/* =====================================================
   MIDDLEWARES
===================================================== */

app.use(
  express.json({
    limit: "20mb",
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: "20mb",
  })
);

app.use(
  express.text({
    type: "text/plain",
    limit: "2mb",
  })
);

/* =====================================================
   HEALTH CHECK
===================================================== */

app.get("/", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "🚀 Trazoo backend running",
    uptime: process.uptime(),
    time: new Date().toISOString(),
  });
});

/* =====================================================
   API ROUTES
===================================================== */

app.use("/api/auth", authRoute);

// Single enquiry route - remove duplicate /api/enquiries
app.use("/api/enquiry", enquiryRoute);

app.use("/api", giftKitRoutes);

app.use(
  "/api/proposal-requests",
  proposalRequestRoute
);

app.use("/api", adminDashboardRoutes);

/* =====================================================
   404 HANDLER
===================================================== */

app.use((req, res) => {
  res.status(404).json({
    status: "ERROR",
    message: "Route not found",
    path: req.originalUrl,
  });
});

/* =====================================================
   GLOBAL ERROR HANDLER
===================================================== */

app.use((err, req, res, next) => {
  console.error("❌ Server Error:", err.message);

  if (err.message === "CORS not allowed") {
    return res.status(403).json({
      status: "ERROR",
      message: "CORS not allowed",
      origin: req.headers.origin || null,
    });
  }

  res.status(500).json({
    status: "ERROR",
    message: "Internal server error",
  });
});

/* =====================================================
   SERVER START
===================================================== */

// Render automatically provides PORT.
// Local development falls back to 5000.
const PORT = process.env.PORT || 5000;

const server = app.listen(
  PORT,
  "0.0.0.0",
  async () => {
    console.log(`✅ Backend live on port ${PORT}`);

    // Create default admin with retry logic (max 3 attempts, 1s delay)
    // DB is already connected at this point since we await connectDB()
    let adminCreated = false;
    for (let attempt = 1; attempt <= 3 && !adminCreated; attempt++) {
      try {
        await createDefaultAdmin();
        adminCreated = true;
        console.log("✅ Default admin check completed");
      } catch (error) {
        console.error(`❌ Default admin error (attempt ${attempt}/3):`, error.message);
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 1000));
        }
      }
    }
    if (!adminCreated) {
      console.error("❌ Failed to create default admin after 3 attempts");
    }
  }
);

/* =====================================================
   KEEP BACKEND ALIVE (with exponential backoff)
===================================================== */

const KEEP_ALIVE_URL = process.env.KEEP_ALIVE_URL;

if (KEEP_ALIVE_URL) {
  let keepAliveInterval = 5 * 60 * 1000; // Start at 5 minutes
  const MAX_INTERVAL = 30 * 60 * 1000; // Max 30 minutes
  let consecutiveFailures = 0;

  const scheduleNextPing = () => {
    const delay = Math.min(keepAliveInterval, MAX_INTERVAL);
    setTimeout(async () => {
      try {
        await axios.get(KEEP_ALIVE_URL, { timeout: 5000 });
        console.log("🔁 Keep-alive ping success");
        consecutiveFailures = 0;
        keepAliveInterval = 5 * 60 * 1000; // Reset to base interval on success
      } catch (error) {
        consecutiveFailures++;
        // Exponential backoff: double the interval, capped at MAX_INTERVAL
        keepAliveInterval = Math.min(keepAliveInterval * 2, MAX_INTERVAL);
        console.error(
          `❌ Keep-alive failed (attempt ${consecutiveFailures}):`,
          error.message,
          `- Next retry in ${keepAliveInterval / 1000}s`
        );
      }
      scheduleNextPing(); // Schedule next ping
    }, delay);
  };

  // Initial delay before first ping
  setTimeout(scheduleNextPing, 10000);
}