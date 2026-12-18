import { Router } from "express";
import { AdminUser } from "../models/AdminUser.js";
import { requireAuth, signToken } from "../middleware/auth.js";

const router = Router();

const TEMP_PASSWORDS = new Set(["Soundville@2026", "admin123", "studio"]);

function isTempLoginAllowed() {
  return String(process.env.ALLOW_TEMP_LOGIN || "true").toLowerCase() !== "false";
}

function defaultAdminEmail() {
  return (process.env.ADMIN_EMAIL || "admin@soundville.in").trim().toLowerCase();
}

function normalizeIdentifier(raw) {
  const value = String(raw || "").trim().toLowerCase();
  if (value === "admin" || value === "studio" || value === "studio@soundville.in") {
    return defaultAdminEmail();
  }
  return value;
}

async function ensureDefaultAdmin() {
  const existing = await AdminUser.findOne({ isActive: true }).select("+passwordHash");
  if (existing) return existing;
  const email = defaultAdminEmail();
  const password = process.env.ADMIN_PASSWORD || "Soundville@2026";
  const name = process.env.ADMIN_NAME || "Soundville Admin";
  const byEmail = await AdminUser.findOne({ email }).select("+passwordHash");
  if (byEmail) return byEmail;
  return AdminUser.create({
    name,
    email,
    passwordHash: await AdminUser.hashPassword(password),
    role: "superadmin",
    isActive: true,
  });
}

router.post("/login", async (req, res) => {
  const email = normalizeIdentifier(req.body?.email);
  const password = String(req.body?.password || "");
  const trimmedPassword = password.trim();
  if (!email || !trimmedPassword) {
    return res.status(400).json({ error: "Email/username and password are required." });
  }

  // Auto-create the initial admin if MongoDB has not been seeded yet
  if ((await AdminUser.countDocuments()) === 0) {
    await ensureDefaultAdmin();
  }

  const user = await AdminUser.findOne({ email }).select("+passwordHash");
  if (!user || !user.isActive) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  let ok =
    (await user.verifyPassword(password)) ||
    (trimmedPassword !== password && (await user.verifyPassword(trimmedPassword)));

  let isTemporary = false;
  if (!ok && isTempLoginAllowed() && email === defaultAdminEmail() && TEMP_PASSWORDS.has(trimmedPassword)) {
    ok = true;
    isTemporary = true;
  }

  if (!ok) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  user.lastLoginAt = new Date();
  await user.save();
  const token = signToken(user);
  return res.json({ token, user: { ...user.toJSON(), isTemporary } });
});

// Temporary one-click admin/studio login (disable in production with ALLOW_TEMP_LOGIN=false)
router.post("/temp-login", async (_req, res) => {
  if (!isTempLoginAllowed()) {
    return res.status(403).json({ error: "Temporary login is disabled on this server." });
  }
  const user = await ensureDefaultAdmin();
  if (!user.isActive) {
    return res.status(403).json({ error: "Admin account is inactive." });
  }
  user.lastLoginAt = new Date();
  await user.save();
  const token = signToken(user);
  return res.json({ token, user: { ...user.toJSON(), isTemporary: true } });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user.toJSON() });
});

router.post("/change-password", requireAuth, async (req, res) => {
  const currentPassword = String(req.body?.currentPassword || "");
  const newPassword = String(req.body?.newPassword || "");
  if (newPassword.length < 8) {
    return res.status(400).json({ error: "New password must be at least 8 characters." });
  }
  const user = await AdminUser.findById(req.user._id).select("+passwordHash");
  if (!user || !(await user.verifyPassword(currentPassword))) {
    return res.status(400).json({ error: "Current password is incorrect." });
  }
  user.passwordHash = await AdminUser.hashPassword(newPassword);
  await user.save();
  return res.json({ ok: true, message: "Password updated." });
});

router.post("/logout", (_req, res) => {
  res.json({ ok: true });
});

export default router;
