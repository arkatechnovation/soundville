import { Router } from "express";
import { SeoMeta } from "../models/SeoMeta.js";
import { requireAuth } from "../middleware/auth.js";
import { normalizeSeoUrl } from "../middleware/sanitize.js";

const SITE = process.env.SITE_URL || "https://www.soundville.in";
const TYPES = new Set([
  "page",
  "service",
  "blog",
  "product",
  "product-category",
  "blog-category",
  "tag",
  "archive",
  "custom",
]);
const router = Router();

router.get("/", async (req, res) => {
  const filter = {};
  if (req.query.pageType && TYPES.has(String(req.query.pageType))) {
    filter.pageType = String(req.query.pageType);
  }
  const q = String(req.query.q || "").trim();
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ url: rx }, { label: rx }, { metaTitle: rx }, { metaDescription: rx }, { metaKeywords: rx }];
  }
  const items = await SeoMeta.find(filter).sort({ pageType: 1, url: 1 });
  res.json(items);
});

router.get("/lookup", async (req, res) => {
  const url = normalizeSeoUrl(String(req.query.url || "/"));
  let item = await SeoMeta.findOne({ url });
  if (!item && url.includes("?")) {
    item = await SeoMeta.findOne({ url: url.split("?")[0] });
  }
  if (!item) return res.status(404).json({ error: "No SEO entry found for URL." });
  return res.json(item);
});

// Add a new page URL (or upsert when ?upsert=true)
router.post("/", requireAuth, async (req, res) => {
  const rawUrl = String(req.body?.url || "").trim();
  if (!rawUrl) return res.status(400).json({ error: "Page URL is required." });
  const url = normalizeSeoUrl(rawUrl);
  const pageType = TYPES.has(req.body?.pageType) ? req.body.pageType : "custom";
  const payload = {
    url,
    pageType,
    label: String(req.body?.label || url).trim(),
    metaTitle: String(req.body?.metaTitle || "").trim(),
    metaDescription: String(req.body?.metaDescription || "").trim(),
    canonical: String(req.body?.canonical || `${SITE}${url}`).trim(),
    metaKeywords: String(req.body?.metaKeywords || "").trim(),
    robots: String(req.body?.robots || "index, follow").trim(),
    ogTitle: String(req.body?.ogTitle || "").trim(),
    ogDescription: String(req.body?.ogDescription || "").trim(),
    ogImage: String(req.body?.ogImage || "").trim(),
    edited: true,
  };

  if (req.query.upsert === "true") {
    const doc = await SeoMeta.findOneAndUpdate({ url }, { $set: payload }, { upsert: true, returnDocument: "after" });
    return res.json(doc);
  }
  if (await SeoMeta.exists({ url })) {
    return res.status(409).json({ error: `SEO entry for "${url}" already exists. Edit the existing record instead.` });
  }
  const doc = await SeoMeta.create({ ...payload, scrapedFromLive: false });
  return res.status(201).json(doc);
});

router.put("/:id", requireAuth, async (req, res) => {
  const item = await SeoMeta.findById(req.params.id);
  if (!item) return res.status(404).json({ error: "SEO record not found." });
  if (req.body.url !== undefined) {
    const nextUrl = normalizeSeoUrl(req.body.url);
    if (nextUrl !== item.url && (await SeoMeta.exists({ url: nextUrl, _id: { $ne: item._id } }))) {
      return res.status(409).json({ error: `SEO entry for "${nextUrl}" already exists.` });
    }
    item.url = nextUrl;
  }
  if (req.body.pageType !== undefined && TYPES.has(req.body.pageType)) item.pageType = req.body.pageType;
  if (req.body.label !== undefined) item.label = String(req.body.label).trim();
  if (req.body.metaTitle !== undefined) item.metaTitle = String(req.body.metaTitle).trim();
  if (req.body.metaDescription !== undefined) item.metaDescription = String(req.body.metaDescription).trim();
  if (req.body.canonical !== undefined) item.canonical = String(req.body.canonical).trim();
  if (req.body.metaKeywords !== undefined) item.metaKeywords = String(req.body.metaKeywords).trim();
  if (req.body.robots !== undefined) item.robots = String(req.body.robots).trim() || "index, follow";
  if (req.body.ogTitle !== undefined) item.ogTitle = String(req.body.ogTitle).trim();
  if (req.body.ogDescription !== undefined) item.ogDescription = String(req.body.ogDescription).trim();
  if (req.body.ogImage !== undefined) item.ogImage = String(req.body.ogImage).trim();
  item.edited = true;
  await item.save();
  return res.json(item);
});

router.post("/bulk-fill-tags", requireAuth, async (_req, res) => {
  const docs = await SeoMeta.find({
    metaKeywords: "",
    "liveTags.0": { $exists: true },
  });
  let updated = 0;
  for (const doc of docs) {
    doc.metaKeywords = doc.liveTags.join(", ");
    doc.edited = true;
    await doc.save();
    updated++;
  }
  const all = await SeoMeta.find().sort({ pageType: 1, url: 1 });
  return res.json({ updated, items: all });
});

router.delete("/:id", requireAuth, async (req, res) => {
  const deleted = await SeoMeta.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ error: "SEO record not found." });
  return res.json({ ok: true, id: String(deleted._id) });
});

export default router;
