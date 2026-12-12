import express from "express";
import {
  registerUser,
  verifyEmail,
  loginUser,
  getAllUsers,
  getUserById,
  getDashboardSummary,
  getMe,
  resendOTP,
  forgotPassword,
  resetPassword,
  changePassword,
  updateUser,
  adminResetUserPassword,
  deleteUser,
  updateAdminProfile
} from "../controllers/user.controller.js";
import { isAdmin } from "../middleware/admin.middleware.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// -----------------------------------------
// 📝 Register User (Send OTP)
// Endpoint: POST /api/auth/register
// -----------------------------------------
router.post("/register", registerUser);

// -----------------------------------------
// 🔐 Verify OTP
// Endpoint: POST /api/auth/verify-otp
// -----------------------------------------
router.post("/resend-otp", resendOTP);
router.post("/verify-otp", verifyEmail);
router.get("/me", protect, getMe);

// -----------------------------------------
// 🔑 Login User
// Endpoint: POST /api/auth/login
// -----------------------------------------
router.post("/login", loginUser);

// -----------------------------------------
// 🔐 Password Reset Routes
// -----------------------------------------
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);
router.post("/change-password", protect, changePassword);

// -----------------------------------------
// 👥 Admin User Management Routes
// -----------------------------------------
router.get("/all", protect, isAdmin, getAllUsers);
router.put("/admin/profile", protect, isAdmin, updateAdminProfile);
router.get("/dashboard/summary", protect, isAdmin, getDashboardSummary);
router.get("/:id", protect, isAdmin, getUserById);
router.put("/:id", protect, isAdmin, updateUser);
router.post("/:id/reset-password", protect, isAdmin, adminResetUserPassword);
router.delete("/:id", protect, isAdmin, deleteUser);


export default router;
