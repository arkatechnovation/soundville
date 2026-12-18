import jwt from "jsonwebtoken";
import { AdminUser } from "../models/AdminUser.js";

const getSecret = () => process.env.JWT_SECRET || "soundville-dev-secret-change-in-production";

export function signToken(user) {
  return jwt.sign(
    { sub: String(user._id), email: user.email, role: user.role, name: user.name },
    getSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
  );
}

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!token) {
      return res.status(401).json({ error: "Authentication required." });
    }
    const payload = jwt.verify(token, getSecret());
    const user = await AdminUser.findById(payload.sub).select("-passwordHash");
    if (!user || !user.isActive) {
      return res.status(401).json({ error: "Invalid or inactive admin session." });
    }
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ error: "Session expired or invalid token." });
  }
}

export function optionalAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (token) {
      req.auth = jwt.verify(token, getSecret());
    }
  } catch {
    req.auth = null;
  }
  next();
}
