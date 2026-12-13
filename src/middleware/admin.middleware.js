export const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    return res.status(403).json({ message: "Admin access only" });
  }
};

export function isAssociate(req, res, next) {
  if (req.user?.role === "admin" || req.user?.role === "associate") return next();
  res.status(403).json({ code: "STAFF_REQUIRED", message: "Staff access required." });
}
