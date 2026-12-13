import { log } from "../utils/logger.js";
import { User } from "../models/user.model.js";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import sendEmail, { mailConfigured } from "../utils/sendEmail.js";
import Enquiry from "../models/enquiry.model.js";

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error("JWT_SECRET environment variable is not set");
  }
  return secret;
};

// -----------------------------------------
// 📌 Send OTP Email
// -----------------------------------------
const sendOTPEmail = async (email, otp) => {
  await sendEmail({
    to: email,
    subject: "Your Email Verification OTP",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Your OTP is: <b>${otp}</b></h2>
        <p>OTP expires in 15 minutes.</p>
        <p style="color: #666; font-size: 12px;">If you didn't request this, please ignore this email.</p>
      </div>
    `,
  });
};

// -----------------------------------------
// 📝 REGISTER USER (Send OTP)
// -----------------------------------------
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });

    // =========================
    // USER EXISTS
    // =========================
    if (existingUser) {
      // already verified
      if (existingUser.isEmailVerified) {
        return res.status(400).json({
          message: "User already exists",
        });
      }

      // NOT verified yet
      const { plainOtp } = existingUser.generateOTP();

      await existingUser.save();

      await sendOTPEmail(email, plainOtp);

      return res.status(200).json({
        success: true,
        message: "Account exists but not verified. New OTP sent.",
      });
    }

    // Create user → ALWAYS customer
    const user = new User({
      name,
      email,
      password,
      role: "customer",
    });

    // Generate OTP
    const { plainOtp } = user.generateOTP();

    // Save user
    await user.save();

    // Send OTP via email
    await sendOTPEmail(email, plainOtp);

    res.status(201).json({
      success: true,
      message: "User registered. OTP sent to email.",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// -----------------------------------------
// 🔐 VERIFY EMAIL OTP
// -----------------------------------------
export const verifyEmail = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const user = await User.findOne({ email }).select("+otp +otpExpires");

    if (!user) return res.status(400).json({ message: "User not found" });

    const isValidOTP = user.verifyOTP(otp);
    if (!isValidOTP)
      return res.status(400).json({ message: "Invalid or expired OTP" });

    user.isEmailVerified = true;
    user.otp = undefined;
    user.otpExpires = undefined;

    await user.save();

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      getJwtSecret(),
      {
        expiresIn: "1d",
      }
    );

    res.json({
      success: true,
      message: "Email verified successfully",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const resendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        message: "User already verified",
      });
    }

    const { plainOtp } = user.generateOTP();

    await user.save();

    await sendOTPEmail(email, plainOtp);

    res.json({
      success: true,
      message: "OTP resent successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// -----------------------------------------
// 🔑 LOGIN USER
// -----------------------------------------
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");

    if (!user)
      return res.status(400).json({ message: "Invalid email or password" });

    if (!user.isEmailVerified)
      return res.status(403).json({ message: "Email not verified" });

    const isMatch = await user.comparePassword(password);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid email or password" });

    const token = jwt.sign(
      { id: user._id, role: user.role },
      getJwtSecret(),
      { expiresIn: "1d" }
    );

    res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// -----------------------------------------
// 🛠 AUTO-CREATE DEFAULT ADMIN (ONLY ONCE)
// -----------------------------------------
export const createDefaultAdmin = async () => {
  try {
    const email = process.env.SEED_ADMIN_EMAIL?.trim();
    const password = process.env.SEED_ADMIN_PASSWORD;
    if (!email || !password) return;
    const adminExists = await User.findOne({ role: "admin" });

    if (!adminExists) {
      const admin = new User({
        name: "Super Admin",
        email,
        password,
        role: "admin",
        isEmailVerified: true,
      });

      await admin.save();
      log("info", "admin.created");
    }
  } catch (error) {
    throw error;
  }
};

// -----------------------------------------
// 👥 GET ALL USERS (Admin) - FIXED
// -----------------------------------------
export const getAllUsers = async (req, res) => {
  try {
    const search = String(req.query.search || "").slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 10));

    // Build search filter
    const filter = search
      ? {
          $or: [
            { name: { $regex: search, $options: "i" } },
            { email: { $regex: search, $options: "i" } },
            { role: { $regex: search, $options: "i" } },
          ],
        }
      : {};

    if (req.query.role === "associate") filter.role = "associate";
    // Get users with pagination
    const users = await User.find(filter)
      .select("-password -otp -otpExpires -resetPasswordToken -resetPasswordExpires")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const totalUsers = await User.countDocuments(filter);

    // Consistent response format with pagination
    res.json({
      success: true,
      users,
      pagination: {
        total: totalUsers,
        page: Number(page),
        pages: Math.ceil(totalUsers / Number(limit)),
      },
    });
  } catch (error) {
    log("error", "get_all_users_error", { requestId: req.id, type: error.name });
    res.status(500).json({ success: false, message: error.message });
  }
};

// -----------------------------------------
// 👤 GET USER BY ID (Admin)
// -----------------------------------------
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select("-password -otp -otpExpires -resetPasswordToken -resetPasswordExpires");

    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({
      success: true,
      user,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getDashboardSummary = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalLeads = await Enquiry.countDocuments();

    // 🟡 Pending = Not assigned to any associate yet
    const pendingLeads = await Enquiry.countDocuments({
      assignedTo: null,
      finalStatus: "IN_PROCESS",
    });

    // 🟢 Active = Assigned to associate & still in process
    const activeLeads = await Enquiry.countDocuments({
      assignedTo: { $ne: null },
      finalStatus: "IN_PROCESS",
    });

    const convertedLeads = await Enquiry.countDocuments({
      finalStatus: "CONVERTED",
    });

    const notInterestedLeads = await Enquiry.countDocuments({
      finalStatus: "NOT_INTERESTED",
    });

    res.status(200).json({
      totalUsers,
      totalLeads,
      pendingLeads,
      activeLeads,
      convertedLeads,
      notInterestedLeads,
    });
  } catch (error) {
    log("error", "dashboard_summary_error", { requestId: req.id, type: error.name });
    res.status(500).json({ message: "Dashboard summary error" });
  }
};

// -----------------------------------------
// 👤 GET LOGGED IN USER (ME)
// -----------------------------------------
export const getMe = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "Not authorized" });
    }

    res.json({
      success: true,
      user: {
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone || "",
        role: req.user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// -----------------------------------------
// 🔐 FORGOT PASSWORD - Send Reset Link
// -----------------------------------------
export const forgotPassword = async (req, res) => {
  try {
    const email = req.body?.email;
    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }
    if (!mailConfigured()) {
      return res.status(503).json({ code: "RECOVERY_UNAVAILABLE", message: "Password recovery is temporarily unavailable. Contact support or try again later." });
    }
    const receipt = () => res.status(202).json({
      code: "RECOVERY_REQUEST_RECEIVED",
      message: "If the account is eligible, check your inbox. If no link arrives, retry or contact support.",
    });
    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) return receipt();

    // Generate reset token
    const resetToken = user.generatePasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.FRONTEND_URL || "http://localhost:5173"}/reset-password/${resetToken}`;

    try {
      await sendEmail({
        to: email,
        subject: "Password Reset Request",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Password Reset Request</h2>
            <p>You requested a password reset. Click the link below to reset your password:</p>
            <p><a href="${resetUrl}" style="background: #DF4607; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">Reset Password</a></p>
            <p>This link expires in 1 hour.</p>
            <p style="color: #666; font-size: 12px;">If you didn't request this, please ignore this email.</p>
          </div>
        `,
      });
    } catch (emailError) {
      log("error", "recovery.delivery_failed", { requestId: req.id });
      await User.updateOne({ _id: user._id, resetPasswordToken: user.resetPasswordToken }, {
        $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 },
      });
    }
    // A neutral receipt keeps provider failures from disclosing account existence.
    return receipt();
  } catch (error) {
    log("error", "recovery.failed", { requestId: req.id });
    if (!res.headersSent) res.status(500).json({ message: "Unable to process the request." });
  }
};

// -----------------------------------------
// 🔐 RESET PASSWORD - Verify Token & Update Password
// -----------------------------------------
export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    if (!password || !confirmPassword) {
      return res.status(400).json({ message: "Password and confirm password are required" });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const user = await User.findOne({
      resetPasswordToken: crypto.createHash("sha256").update(token).digest("hex"),
    });

    if (!user || !user.verifyPasswordResetToken(token)) {
      return res.status(400).json({ message: "Invalid or expired reset token" });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    res.json({
      success: true,
      message: "Password reset successful. You can now login with your new password.",
    });
  } catch (error) {
    log("error", "reset_password_error", { requestId: req.id, type: error.name });
    res.status(500).json({ message: error.message });
  }
};

// -----------------------------------------
// 🔐 CHANGE PASSWORD - Authenticated User
// -----------------------------------------
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    const userId = req.user._id;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "New passwords do not match" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const user = await User.findById(userId).select("+password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    log("error", "change_password_error", { requestId: req.id, type: error.name });
    res.status(500).json({ message: error.message });
  }
};

// -----------------------------------------
// 👤 UPDATE USER (Admin) - Update name, email, role
// -----------------------------------------
export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role } = req.body;
    const adminId = req.user._id;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (role !== undefined && !User.schema.path("role").enumValues.includes(role)) {
      return res.status(400).json({ message: "Invalid role." });
    }
    if (String(user._id) === String(adminId) && role && role !== "admin") {
      return res.status(400).json({ message: "Another administrator must change your role." });
    }

    // Safety guard: Admin cannot change their own email to an existing one
    if (email && email !== user.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser && existingUser._id.toString() !== id) {
        return res.status(400).json({ message: "Email already in use" });
      }
      user.email = email;
    }

    if (name) user.name = name;
    if (role && ["customer", "admin", "associate"].includes(role)) user.role = role;

    await user.save();

    res.json({
      success: true,
      message: "User updated successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    log("error", "update_user_error", { requestId: req.id, type: error.name });
    res.status(500).json({ message: error.message });
  }
};

// -----------------------------------------
// 🔐 ADMIN RESET USER PASSWORD (Admin)
// -----------------------------------------
export const adminResetUserPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword, confirmPassword } = req.body;
    const adminId = req.user._id;

    if (!newPassword || !confirmPassword) {
      return res.status(400).json({ message: "New password and confirm password are required" });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Safety guard: Admin cannot reset their own password this way (use changePassword)
    if (user._id.toString() === adminId.toString()) {
      return res.status(400).json({ message: "Use 'Change Password' for your own account" });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: "User password reset successfully",
    });
  } catch (error) {
    log("error", "admin_reset_user_password_error", { requestId: req.id, type: error.name });
    res.status(500).json({ message: error.message });
  }
};

// -----------------------------------------
// 🗑 DELETE USER (Admin) - With safety guards
// -----------------------------------------
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user._id;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Safety guard: Admin cannot delete themselves
    if (user._id.toString() === adminId.toString()) {
      return res.status(400).json({ message: "Cannot delete your own account" });
    }

    // Safety guard: Cannot delete the only admin
    if (user.role === "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        return res.status(400).json({
          message: "Cannot delete the only admin. Promote another user to admin first.",
        });
      }
    }

    await user.deleteOne();

    res.json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    log("error", "delete_user_error", { requestId: req.id, type: error.name });
    res.status(500).json({ message: error.message });
  }
};

// -----------------------------------------
// 👤 UPDATE ADMIN PROFILE (Admin updating themselves)
// -----------------------------------------
export const updateAdminProfile = async (req, res) => {
  try {
    const adminId = req.user._id;
    const { name, email } = req.body;

    const admin = await User.findById(adminId);
    if (!admin || admin.role !== "admin") {
      return res.status(404).json({ message: "Admin not found" });
    }

    if (email && email !== admin.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser && existingUser._id.toString() !== adminId) {
        return res.status(400).json({ message: "Email already in use" });
      }
      admin.email = email;
    }

    if (name) admin.name = name;

    await admin.save();

    res.json({
      success: true,
      message: "Profile updated successfully",
      admin: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    log("error", "update_admin_profile_error", { requestId: req.id, type: error.name });
    res.status(500).json({ message: error.message });
  }
};

