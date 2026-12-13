import mongoose from "mongoose";
import { requestContext, limitFootprints } from "./src/middleware/request.js";
import { log } from "./src/utils/logger.js";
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

/* =====================================================
   ENV VALIDATION
===================================================== */

const requiredEnvVars = [
  "MONGO_URI",
  "JWT_SECRET",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
];

// Validate JWT_SECRET strength (warn in dev, error in production)
if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
  const msg = "JWT_SECRET should be at least 32 characters for security";
  if (process.env.NODE_ENV === "production") {
    log("error", "config.jwt_weak", { message: msg });
    process.exit(1);
  } else {
    log("warn", "config.jwt_weak", { message: msg });
  }
}

const missingEnvVars = requiredEnvVars.filter((key) => !process.env[key]);

if (missingEnvVars.length > 0) {
  log("error", "config.missing", { keys: missingEnvVars });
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
app.use(requestContext);
const production = process.env.NODE_ENV === "production";
const allowedOrigins = new Set((process.env.CORS_ORIGINS || "https://trazooglobal.com,https://www.trazooglobal.com")
  .split(",").map(value => value.trim().replace(/\/$/, "")).filter(value => /^https?:\/\//.test(value)));
const isLocalDevOrigin = origin => !production && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
if (process.env.TRUSTED_PROXY_IPS) app.set("trust proxy", process.env.TRUSTED_PROXY_IPS.split(",").map(ip => ip.trim()));

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without Origin
      // Postman / Thunder Client / server-to-server
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.has(origin) || isLocalDevOrigin(origin)) {
        return callback(null, true);
      }



      return callback(Object.assign(new Error("Origin denied"), { status: 403 }));
    },

    credentials: true,
    exposedHeaders: ["X-Request-ID"],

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

app.post("/api/analytics/footprint", limitFootprints,
  express.json({ limit: "48kb" }), express.text({ type: "text/plain", limit: "48kb" }));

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

app.use((req, res, next) => {
  if (mongoose.connection.readyState === 1) return next();
  res.status(503).json({ code: "DB_UNAVAILABLE", message: "Database reconnecting. Please retry shortly." });
});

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
  if (res.headersSent) return next(err);
  const upload = err.name === "MulterError";
  const status = upload ? (err.code === "LIMIT_FILE_SIZE" ? 413 : 400) : err.status || 500;
  res.status(status).json({ code: upload ? err.code : `HTTP_${status}` });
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
    log("info", "server.listening", { port: PORT });

    // Create default admin with retry logic (max 3 attempts, 1s delay)
    // DB is already connected at this point since we await connectDB()
    let adminCreated = false;
    for (let attempt = 1; attempt <= 3 && !adminCreated; attempt++) {
      try {
        await createDefaultAdmin();
        adminCreated = true;
        log("info", "admin.seed.checked");
      } catch (error) {
        log("warn", "admin.seed_retry", { attempt, type: error.name });
        if (attempt < 3) {
          await new Promise((r) => setTimeout(r, 1000));
        }
      }
    }
    if (!adminCreated) {
      log("error", "admin.seed_failed");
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
        log("debug", "keepalive.ok");
        consecutiveFailures = 0;
        keepAliveInterval = 5 * 60 * 1000; // Reset to base interval on success
      } catch (error) {
        consecutiveFailures++;
        // Exponential backoff: double the interval, capped at MAX_INTERVAL
        keepAliveInterval = Math.min(keepAliveInterval * 2, MAX_INTERVAL);
        log("warn", "keepalive.failed", { consecutiveFailures, type: error.name });
      }
      scheduleNextPing(); // Schedule next ping
    }, delay);
  };

  // Initial delay before first ping
  setTimeout(scheduleNextPing, 10000);
}