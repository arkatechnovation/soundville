import { Router } from "express";
import mongoose from "mongoose";
import { Product } from "../models/Product.js";
import { SeoMeta } from "../models/SeoMeta.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { sanitizeHtml, slugify } from "../middleware/sanitize.js";

const SITE = process.env.SITE_URL || "https://www.soundville.in";
const GROUPS = new Set(["speakers", "amplifiers", "sources", "accessories"]);
const router = Router();

function findQuery(idOrSlug) {
  return mongoose.isValidObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };
}

function normalizeCategories(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((c) => {
      if (typeof c === "string") {
        const name = c.trim();
        const slug = slugify(name);
        return slug ? { name, slug } : null;
      }
      const name = String(c?.name || "").trim();
      const slug = slugify(c?.slug || name);
      return slug ? { id: c.id, name: name || slug, slug } : null;
    })
    .filter(Boolean);
}

function normalizeImages(list, fallbackAlt) {
  if (!Array.isArray(list)) return [];
  return list
    .map((img, i) => {
      const src = typeof img === "string" ? img.trim() : String(img?.src || "").trim();
      if (!src) return null;
      return {
        id: typeof img === "object" && img?.id ? Number(img.id) : Date.now() + i,
        src,
        thumbnail: (typeof img === "object" && img?.thumbnail ? String(img.thumbnail).trim() : "") || src,
        alt: (typeof img === "object" && img?.alt ? String(img.alt).trim() : "") || fallbackAlt,
        name: typeof img === "object" && img?.name ? String(img.name).trim() : "",
      };
    })
    .filter(Boolean);
}

router.get("/", optionalAuth, async (req, res) => {
  const filter = {};
  if (!req.auth || req.query.status === "published") filter.status = "published";
  else if (req.query.status === "draft") filter.status = "draft";
  if (req.query.group && GROUPS.has(String(req.query.group))) filter.group = String(req.query.group);
  if (req.query.brand) filter.brand = String(req.query.brand);
  if (req.query.category) filter["categories.slug"] = String(req.query.category);
  const q = String(req.query.q || "").trim();
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { brand: rx }, { slug: rx }, { "categories.name": rx }];
  }
  const items = await Product.find(filter).sort({ createdAt: -1 });
  res.json(items);
});

router.get("/:idOrSlug", optionalAuth, async (req, res) => {
  const item = await Product.findOne(findQuery(req.params.idOrSlug));
  if (!item || (item.status !== "published" && !req.auth)) {
    return res.status(404).json({ error: "Product not found." });
  }
  return res.json(item);
});

router.post("/", requireAuth, async (req, res) => {
  const name = String(req.body?.name || "").trim();
  const brand = String(req.body?.brand || "").trim();
  if (!name || !brand) return res.status(400).json({ error: "Product name and brand are required." });
  const slug = slugify(req.body?.slug || name);
  if (!slug) return res.status(400).json({ error: "Valid URL slug is required." });
  if (await Product.exists({ slug })) {
    return res.status(409).json({ error: `A product with slug "${slug}" already exists.` });
  }
  const group = GROUPS.has(req.body?.group) ? req.body.group : "speakers";
  const path = `/product/${slug}/`;
  const colors = Array.isArray(req.body?.colors)
    ? req.body.colors.map((c) => String(c).trim()).filter(Boolean)
    : [];
  const attributes = Array.isArray(req.body?.attributes)
    ? req.body.attributes
        .map((a) => ({
          name: String(a?.name || "").trim(),
          options: Array.isArray(a?.options) ? a.options.map((o) => String(o).trim()).filter(Boolean) : [],
        }))
        .filter((a) => a.name && a.options.length)
    : [];
  const images = normalizeImages(req.body?.images, name);

  const doc = await Product.create({
    name,
    slug,
    permalink: `${SITE}${path}`,
    group,
    brand,
    colors,
    categories: normalizeCategories(req.body?.categories),
    attributes,
    shortDescription: sanitizeHtml(req.body?.shortDescription || ""),
    description: sanitizeHtml(req.body?.description || ""),
    images,
    featured: Boolean(req.body?.featured),
    status: req.body?.status === "draft" ? "draft" : "published",
  });

  await SeoMeta.findOneAndUpdate(
    { url: path },
    {
      $setOnInsert: {
        url: path,
        pageType: "product",
        label: name,
        metaTitle: `${name} - soundville`,
        metaDescription: "",
        canonical: `${SITE}${path}`,
        metaKeywords: "",
        ogTitle: `${name} - soundville`,
        ogDescription: doc.shortDescription.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 200),
        ogImage: images[0]?.src && !images[0].src.startsWith("data:") ? images[0].src : "",
        scrapedFromLive: false,
        edited: true,
      },
    },
    { upsert: true, returnDocument: "after" },
  );

  return res.status(201).json(doc);
});

router.put("/:id", requireAuth, async (req, res) => {
  const existing = await Product.findOne(findQuery(req.params.id));
  if (!existing) return res.status(404).json({ error: "Product not found." });

  const name = String(req.body?.name ?? existing.name).trim();
  const brand = String(req.body?.brand ?? existing.brand).trim();
  if (!name || !brand) return res.status(400).json({ error: "Product name and brand are required." });
  const slug = slugify(req.body?.slug ?? existing.slug);
  if (!slug) return res.status(400).json({ error: "Valid URL slug is required." });
  if (slug !== existing.slug && (await Product.exists({ slug, _id: { $ne: existing._id } }))) {
    return res.status(409).json({ error: `A product with slug "${slug}" already exists.` });
  }

  existing.name = name;
  existing.brand = brand;
  existing.slug = slug;
  existing.permalink = `${SITE}/product/${slug}/`;
  if (req.body.group && GROUPS.has(req.body.group)) existing.group = req.body.group;
  if (req.body.colors !== undefined) {
    existing.colors = Array.isArray(req.body.colors)
      ? req.body.colors.map((c) => String(c).trim()).filter(Boolean)
      : [];
  }
  if (req.body.categories !== undefined) existing.categories = normalizeCategories(req.body.categories);
  if (req.body.attributes !== undefined) {
    existing.attributes = Array.isArray(req.body.attributes)
      ? req.body.attributes
          .map((a) => ({
            name: String(a?.name || "").trim(),
            options: Array.isArray(a?.options) ? a.options.map((o) => String(o).trim()).filter(Boolean) : [],
          }))
          .filter((a) => a.name && a.options.length)
      : [];
  }
  if (req.body.shortDescription !== undefined) existing.shortDescription = sanitizeHtml(req.body.shortDescription);
  if (req.body.description !== undefined) existing.description = sanitizeHtml(req.body.description);
  if (req.body.images !== undefined) existing.images = normalizeImages(req.body.images, name);
  if (req.body.featured !== undefined) existing.featured = Boolean(req.body.featured);
  if (req.body.status !== undefined) existing.status = req.body.status === "draft" ? "draft" : "published";
  await existing.save();
  return res.json(existing);
});

router.delete("/:id", requireAuth, async (req, res) => {
  const deleted = await Product.findOneAndDelete(findQuery(req.params.id));
  if (!deleted) return res.status(404).json({ error: "Product not found." });
  return res.json({ ok: true, id: String(deleted._id) });
});

export default router;
