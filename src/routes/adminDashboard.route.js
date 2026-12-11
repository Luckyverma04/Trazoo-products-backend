import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import { isAdmin } from "../middleware/admin.middleware.js";
import {
  getDashboardOverview,
  getFootprintsAnalytics,
  ingestFootprint,
  purgeInternalFootprints,
} from "../controllers/adminDashboard.controller.js";

const router = express.Router();

// Public footprint ingestion (no auth required - for sendBeacon)
router.post("/analytics/footprint", ingestFootprint);

// Internal footprint purge (admin/associate only)
router.post("/analytics/footprint/purge-internal", protect, purgeInternalFootprints);

// Admin-only routes (protect + isAdmin)
router.get("/admin/dashboard/overview", protect, isAdmin, getDashboardOverview);
router.get("/admin/dashboard/footprints", protect, isAdmin, getFootprintsAnalytics);

export default router;