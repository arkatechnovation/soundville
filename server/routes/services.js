import { Router } from "express";
import mongoose from "mongoose";
import { ServicePage } from "../models/ServicePage.js";
import { SeoMeta } from "../models/SeoMeta.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { sanitizeHtml, slugify } from "../middleware/sanitize.js";

const SITE = process.env.SITE_URL || "https://www.soundville.in";
const RESERVED = new Set([
  "about-us",
  "our-services",
  "contact-us",
  "shop",
  "blog",
  "product",
  "product-category",
  "category",
  "tag",
  "author",
  "admin",
  "admin-login",
  "studio",
  "login",
  "wp-admin",
  "uploads",
  "api",
  "privacy-policy",
]);
const router = Router();

function findQuery(idOrSlug) {
  return mongoose.isValidObjectId(idOrSlug)
    ? { _id: idOrSlug }
    : { $or: [{ slug: idOrSlug.toLowerCase() }, { builtinKey: idOrSlug }] };
}

function normalizeSections(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((s, i) => ({
      id: String(s?.id || `sec-${i + 1}`),
      kicker: String(s?.kicker || "").trim(),
      heading: String(s?.heading || "").trim(),
      body: String(s?.body || "").trim(),
      bullets: Array.isArray(s?.bullets) ? s.bullets.map((b) => String(b).trim()).filter(Boolean) : [],
      variant: s?.variant === "dark" || s?.variant === "cream" ? s.variant : "paper",
    }))
    .filter((s) => s.heading);
}

function normalizeFaqs(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((f) => ({ q: String(f?.q || "").trim(), a: String(f?.a || "").trim() }))
    .filter((f) => f.q && f.a);
}

router.get("/", optionalAuth, async (req, res) => {
  const filter = {};
  if (!req.auth || req.query.status === "published") filter.status = "published";
  const items = await ServicePage.find(filter).sort({ order: 1, createdAt: 1 });
  res.json(items);
});

router.get("/:idOrSlug", optionalAuth, async (req, res) => {
  const item = await ServicePage.findOne(findQuery(req.params.idOrSlug));
  if (!item || (item.status !== "published" && !req.auth)) {
    return res.status(404).json({ error: "Service page not found." });
  }
  return res.json(item);
});

router.post("/", requireAuth, async (req, res) => {
  const nav = String(req.body?.nav || "").trim();
  const title = String(req.body?.title || nav).trim();
  if (!nav || !title) return res.status(400).json({ error: "Navigation label and H1 title are required." });
  const slug = slugify(req.body?.slug || nav);
  if (!slug || RESERVED.has(slug)) {
    return res.status(400).json({ error: `Slug "${slug}" is invalid or reserved.` });
  }
  if (await ServicePage.exists({ slug })) {
    return res.status(409).json({ error: `A service page with slug "${slug}" already exists.` });
  }
  const path = `/${slug}/`;
  const count = await ServicePage.countDocuments();
  const doc = await ServicePage.create({
    builtinKey: "",
    customized: true,
    slug,
    path,
    nav,
    order: Number.isFinite(Number(req.body?.order)) ? Number(req.body.order) : count + 1,
    showInNav: req.body?.showInNav !== false,
    status: req.body?.status === "draft" ? "draft" : "published",
    theme: req.body?.theme === "dark" ? "dark" : "light",
    eyebrow: String(req.body?.eyebrow || "").trim(),
    title,
    summary: String(req.body?.summary || "").trim(),
    introText: String(req.body?.introText || req.body?.summary || "").trim(),
    heroImage: String(req.body?.heroImage || "").trim(),
    galleryImages: Array.isArray(req.body?.galleryImages)
      ? req.body.galleryImages.map((u) => String(u).trim()).filter(Boolean)
      : [],
    sections: normalizeSections(req.body?.sections),
    contentHtml: sanitizeHtml(req.body?.contentHtml || ""),
    faqs: normalizeFaqs(req.body?.faqs),
    ctaKicker: String(req.body?.ctaKicker || "Book a Consultation").trim(),
    ctaTitle: String(req.body?.ctaTitle || "Let's design your room.").trim(),
    ctaCopy: String(req.body?.ctaCopy || "").trim(),
    ctaAction: String(req.body?.ctaAction || "Book a Consultation").trim(),
  });

  await SeoMeta.findOneAndUpdate(
    { url: path },
    {
      $setOnInsert: {
        url: path,
        pageType: "service",
        label: nav,
        metaTitle: `${title} | Soundville`,
        metaDescription: doc.summary.slice(0, 160),
        canonical: `${SITE}${path}`,
        metaKeywords: "",
        ogTitle: `${title} | Soundville`,
        ogDescription: doc.summary.slice(0, 200),
        ogImage: doc.heroImage && !doc.heroImage.startsWith("data:") ? doc.heroImage : "",
        scrapedFromLive: false,
        edited: true,
      },
    },
    { upsert: true, returnDocument: "after" },
  );

  return res.status(201).json(doc);
});

router.put("/:id", requireAuth, async (req, res) => {
  const existing = await ServicePage.findOne(findQuery(req.params.id));
  if (!existing) return res.status(404).json({ error: "Service page not found." });

  const nav = String(req.body?.nav ?? existing.nav).trim();
  const title = String(req.body?.title ?? existing.title).trim();
  const slug = slugify(req.body?.slug ?? existing.slug);
  if (!nav || !title) return res.status(400).json({ error: "Navigation label and H1 title are required." });
  if (!slug || RESERVED.has(slug)) {
    return res.status(400).json({ error: `Slug "${slug}" is invalid or reserved.` });
  }
  if (slug !== existing.slug && (await ServicePage.exists({ slug, _id: { $ne: existing._id } }))) {
    return res.status(409).json({ error: `A service page with slug "${slug}" already exists.` });
  }

  existing.nav = nav;
  existing.title = title;
  existing.slug = slug;
  existing.path = `/${slug}/`;
  if (req.body.customized !== undefined) existing.customized = Boolean(req.body.customized);
  if (req.body.order !== undefined && Number.isFinite(Number(req.body.order))) existing.order = Number(req.body.order);
  if (req.body.showInNav !== undefined) existing.showInNav = Boolean(req.body.showInNav);
  if (req.body.status !== undefined) existing.status = req.body.status === "draft" ? "draft" : "published";
  if (req.body.theme !== undefined) existing.theme = req.body.theme === "dark" ? "dark" : "light";
  if (req.body.eyebrow !== undefined) existing.eyebrow = String(req.body.eyebrow).trim();
  if (req.body.summary !== undefined) existing.summary = String(req.body.summary).trim();
  if (req.body.introText !== undefined) existing.introText = String(req.body.introText).trim();
  if (req.body.heroImage !== undefined) existing.heroImage = String(req.body.heroImage).trim();
  if (req.body.galleryImages !== undefined) {
    existing.galleryImages = Array.isArray(req.body.galleryImages)
      ? req.body.galleryImages.map((u) => String(u).trim()).filter(Boolean)
      : [];
  }
  if (req.body.sections !== undefined) existing.sections = normalizeSections(req.body.sections);
  if (req.body.contentHtml !== undefined) existing.contentHtml = sanitizeHtml(req.body.contentHtml);
  if (req.body.faqs !== undefined) existing.faqs = normalizeFaqs(req.body.faqs);
  if (req.body.ctaKicker !== undefined) existing.ctaKicker = String(req.body.ctaKicker).trim();
  if (req.body.ctaTitle !== undefined) existing.ctaTitle = String(req.body.ctaTitle).trim();
  if (req.body.ctaCopy !== undefined) existing.ctaCopy = String(req.body.ctaCopy).trim();
  if (req.body.ctaAction !== undefined) existing.ctaAction = String(req.body.ctaAction).trim();
  await existing.save();
  return res.json(existing);
});

router.delete("/:id", requireAuth, async (req, res) => {
  const deleted = await ServicePage.findOneAndDelete(findQuery(req.params.id));
  if (!deleted) return res.status(404).json({ error: "Service page not found." });
  return res.json({ ok: true, id: String(deleted._id) });
});

export default router;
