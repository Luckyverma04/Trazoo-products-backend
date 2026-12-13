import { isAdmin, isAssociate } from "../middleware/admin.middleware.js";
import express from "express";
import { protect } from "../middleware/auth.middleware.js";
import { upload } from "../middleware/upload.js";

import {
  createEnquiry,
  createManualLead,
  getAllEnquiries,
  getEnquiryById,
  updateLeadStatus,
  assignLeadToAssociate,
  getMyLeads,
  uploadLeadsCSV,
  dashboardSummary,
  addCommunication,
  getCommunications,
  assignBulkLeads,
} from "../controllers/enquiry.controller.js";

const router = express.Router();

/* ================= WEBSITE ================= */
router.post("/", createEnquiry);

/* ================= ADMIN DASHBOARD ================= */

// 🔥 Dashboard summary (must be before "/:id")
router.get("/dashboard/summary", protect, isAdmin, dashboardSummary);

// 🔥 CSV upload
router.post("/upload", protect, isAdmin, upload.single("file"), uploadLeadsCSV);

// 🔥 Manual lead create
router.post("/manual", protect, isAdmin, createManualLead);

// 🔥 PAGINATED ENQUIRIES LIST (MAIN FIX)
router.get("/", protect, isAdmin, getAllEnquiries);

// 🔥 Bulk assign
router.post("/assign/bulk", protect, isAdmin, assignBulkLeads);

/* ================= COMMUNICATION ================= */
router.post("/:id/communication", protect, isAssociate, addCommunication);
router.get("/:id/communication", protect, isAssociate, getCommunications);

/* ================= ASSOCIATE ================= */
router.get("/my/leads", protect, isAssociate, getMyLeads);
router.put("/:id/status", protect, isAssociate, updateLeadStatus);
router.put("/:id/assign", protect, isAdmin, assignLeadToAssociate);

/* ================= SINGLE ENQUIRY (ALWAYS LAST) ================= */
router.get("/:id", protect, isAssociate, getEnquiryById);

export default router;
