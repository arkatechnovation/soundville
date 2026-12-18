import { Router } from "express";
import { Contact } from "../models/Contact.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";

const STATUSES = new Set(["new", "contacted", "scheduled", "closed"]);
const router = Router();

// Public enquiry submission (also used by admin Create)
router.post("/", optionalAuth, async (req, res) => {
  const name = String(req.body?.name || "").trim();
  const email = String(req.body?.email || "").trim().toLowerCase();
  const phone = String(req.body?.phone || "").trim();
  if (name.length < 2) return res.status(400).json({ error: "Please provide a valid name." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Please provide a valid email address." });
  }
  const doc = await Contact.create({
    name,
    email,
    phone,
    subject: String(req.body?.subject || "Home Theatre Solutions").trim(),
    city: String(req.body?.city || "Noida").trim(),
    message: String(req.body?.message || "").trim(),
    source: String(req.body?.source || (req.auth ? "admin" : "website")).trim(),
    status: req.auth && STATUSES.has(req.body?.status) ? req.body.status : "new",
    adminNotes: req.auth ? String(req.body?.adminNotes || "").trim() : "",
  });
  return res.status(201).json(doc);
});

router.get("/", requireAuth, async (req, res) => {
  const filter = {};
  if (req.query.status && STATUSES.has(String(req.query.status))) {
    filter.status = String(req.query.status);
  }
  const q = String(req.query.q || "").trim();
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { subject: rx }, { city: rx }, { message: rx }];
  }
  const items = await Contact.find(filter).sort({ createdAt: -1 });
  res.json(items);
});

router.get("/:id", requireAuth, async (req, res) => {
  const item = await Contact.findById(req.params.id);
  if (!item) return res.status(404).json({ error: "Contact enquiry not found." });
  return res.json(item);
});

router.put("/:id", requireAuth, async (req, res) => {
  const item = await Contact.findById(req.params.id);
  if (!item) return res.status(404).json({ error: "Contact enquiry not found." });
  if (req.body.name !== undefined) item.name = String(req.body.name).trim();
  if (req.body.email !== undefined) item.email = String(req.body.email).trim().toLowerCase();
  if (req.body.phone !== undefined) item.phone = String(req.body.phone).trim();
  if (req.body.subject !== undefined) item.subject = String(req.body.subject).trim();
  if (req.body.city !== undefined) item.city = String(req.body.city).trim();
  if (req.body.message !== undefined) item.message = String(req.body.message).trim();
  if (req.body.status !== undefined && STATUSES.has(req.body.status)) item.status = req.body.status;
  if (req.body.adminNotes !== undefined) item.adminNotes = String(req.body.adminNotes).trim();
  await item.save();
  return res.json(item);
});

router.delete("/:id", requireAuth, async (req, res) => {
  const deleted = await Contact.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ error: "Contact enquiry not found." });
  return res.json({ ok: true, id: String(deleted._id) });
});

export default router;
