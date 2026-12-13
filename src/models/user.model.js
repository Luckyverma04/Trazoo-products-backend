import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import crypto from "crypto";

export const UserRole = {
  CUSTOMER: "customer",
  ADMIN: "admin",
  ASSOCIATE: "associate",
};

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 6,
      select: false,
    },

    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.CUSTOMER,
    },

    // OTP verification fields
    otp: String,
    otpExpires: Date,
    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    // Password Reset fields
    resetPasswordToken: String,
    resetPasswordExpires: Date,
  },
  { timestamps: true }
);

//
// 🔐 Password Hashing (before save)
//
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

//
// 🔑 Compare Password (Login)
//
userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

//
// ✉️ Generate OTP for Email Verification
// Returns { plainOtp, hashedOtp } so caller can send plain and store hash atomically
//
userSchema.methods.generateOTP = function () {
  const plainOtp = crypto.randomInt(100000, 1000000).toString(); // 6-digit OTP
  const hashedOtp = crypto.createHash("sha256").update(plainOtp).digest("hex");

  this.otp = hashedOtp;
  this.otpExpires = Date.now() + 15 * 60 * 1000; // 15 minutes

  return { plainOtp, hashedOtp };
};

//
// 🔍 Verify OTP Method
//
userSchema.methods.verifyOTP = function (enteredOtp) {
  const hashedOtp = crypto.createHash("sha256").update(enteredOtp).digest("hex");
  return this.otp === hashedOtp && this.otpExpires > Date.now();
};

// 🔐 Generate Password Reset Token
userSchema.methods.generatePasswordResetToken = function () {
  const resetToken = crypto.randomBytes(32).toString("hex");
  this.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex");
  this.resetPasswordExpires = Date.now() + 60 * 60 * 1000; // 1 hour
  return resetToken;
};

// 🔍 Verify Password Reset Token
userSchema.methods.verifyPasswordResetToken = function (token) {
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
  return this.resetPasswordToken === hashedToken && this.resetPasswordExpires > Date.now();
};


export const User = mongoose.model("User", userSchema);
