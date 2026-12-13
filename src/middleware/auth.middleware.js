import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";

export async function protect(req, res, next) {
  const token = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization || "")?.[1];
  const deny = (code, message) => res.status(401).json({ code, message });
  if (!token) return deny("TOKEN_MISSING", "Sign in to continue.");
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch (error) {
    if (error.name === "TokenExpiredError") return deny("TOKEN_EXPIRED", "Your session expired. Sign in again.");
    if (error.name === "NotBeforeError") return deny("TOKEN_INACTIVE", "This session is not active yet.");
    return deny("TOKEN_INVALID", "Invalid session. Sign in again.");
  }
  if (!/^[a-f0-9]{24}$/i.test(decoded?.id)) return deny("TOKEN_INVALID", "Invalid session.");
  try {
    req.user = await User.findById(decoded.id).select("name email role phone isEmailVerified");
    if (!req.user) return deny("ACCOUNT_MISSING", "Account unavailable.");
    next();
  } catch (error) {
    next(error);
  }
}
