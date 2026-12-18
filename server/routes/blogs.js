import { Router } from "express";
import mongoose from "mongoose";
import { Blog } from "../models/Blog.js";
import { SeoMeta } from "../models/SeoMeta.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { parseBlogDate, sanitizeHtml, slugify } from "../middleware/sanitize.js";

const SITE = process.env.SITE_URL || "https://www.soundville.in";
const router = Router();

function findQuery(idOrSlug) {
  return mongoose.isValidObjectId(idOrSlug) ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };
}

function normalizeTerms(list, prefix) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => {
      if (typeof item === "string") {
        const name = item.trim();
        const slug = slugify(name);
        return slug ? { name, slug, path: `/${prefix}/${slug}/` } : null;
      }
      const name = String(item?.name || "").trim();
      const slug = slugify(item?.slug || name);
      if (!slug) return null;
      return {
        id: item.id,
        name: name || slug,
        slug,
        path: item.path || `/${prefix}/${slug}/`,
      };
    })
    .filter(Boolean);
}

router.get("/", optionalAuth, async (req, res) => {
  const filter = {};
  if (!req.auth || req.query.status === "published") {
    filter.status = "published";
  } else if (req.query.status === "draft") {
    filter.status = "draft";
  }
  if (req.query.category) filter["categories.path"] = String(req.query.category);
  if (req.query.tag) filter["tags.slug"] = String(req.query.tag).toLowerCase();
  const q = String(req.query.q || "").trim();
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ title: rx }, { slug: rx }, { excerpt: rx }];
  }
  const items = await Blog.find(filter).sort({ isoDate: -1, createdAt: -1 });
  res.json(items);
});

router.get("/:idOrSlug", optionalAuth, async (req, res) => {
  const item = await Blog.findOne(findQuery(req.params.idOrSlug));
  if (!item || (item.status !== "published" && !req.auth)) {
    return res.status(404).json({ error: "Blog post not found." });
  }
  return res.json(item);
});

router.post("/", requireAuth, async (req, res) => {
  const title = String(req.body?.title || "").trim();
  if (!title) return res.status(400).json({ error: "Title is required." });
  const slug = slugify(req.body?.slug || title);
  if (!slug) return res.status(400).json({ error: "Valid URL slug is required." });
  if (await Blog.exists({ slug })) {
    return res.status(409).json({ error: `A blog post with slug "${slug}" already exists.` });
  }
  const now = new Date();
  const rawDate = req.body?.publishDate || req.body?.isoDate || req.body?.date;
  const parsedDate = parseBlogDate(rawDate, now);
  const path = `/${slug}/`;
  const categories = normalizeTerms(req.body?.categories, "category");
  const tags = normalizeTerms(req.body?.tags, "tag");
  const image = String(req.body?.image || "").trim();
  const doc = await Blog.create({
    title,
    slug,
    path,
    permalink: `${SITE}${path}`,
    excerpt: String(req.body?.excerpt || "").trim(),
    content: sanitizeHtml(req.body?.content || ""),
    image,
    imageAlt: String(req.body?.imageAlt || title).trim(),
    author: String(req.body?.author || "admin").trim() || "admin",
    status: req.body?.status === "draft" ? "draft" : "published",
    categories: categories.length ? categories : [{ name: "blog", slug: "blog", path: "/category/blog/" }],
    tags,
    seoTitle: String(req.body?.seoTitle || `${title} - soundville`).trim(),
    seoDescription: String(req.body?.seoDescription || "").trim(),
    date: parsedDate.displayDate,
    publishedDate: parsedDate.displayDate,
    publishedAt: parsedDate.dateObj,
    isoDate: parsedDate.isoDate,
    modifiedDate: now.toISOString(),
  });

  await SeoMeta.findOneAndUpdate(
    { url: path },
    {
      $setOnInsert: {
        url: path,
        pageType: "blog",
        label: title,
        metaTitle: doc.seoTitle,
        metaDescription: doc.seoDescription,
        canonical: `${SITE}${path}`,
        metaKeywords: String(req.body?.metaKeywords || "").trim(),
        liveTags: tags.map((t) => t.name),
        ogTitle: doc.seoTitle,
        ogDescription: doc.seoDescription || doc.excerpt,
        ogImage: image.startsWith("data:") ? "" : image,
        scrapedFromLive: false,
        edited: true,
      },
    },
    { upsert: true, returnDocument: "after" },
  );

  return res.status(201).json(doc);
});

router.put("/:id", requireAuth, async (req, res) => {
  const existing = await Blog.findOne(findQuery(req.params.id));
  if (!existing) return res.status(404).json({ error: "Blog post not found." });

  const title = String(req.body?.title ?? existing.title).trim();
  if (!title) return res.status(400).json({ error: "Title is required." });
  const slug = slugify(req.body?.slug ?? existing.slug);
  if (!slug) return res.status(400).json({ error: "Valid URL slug is required." });
  if (slug !== existing.slug && (await Blog.exists({ slug, _id: { $ne: existing._id } }))) {
    return res.status(409).json({ error: `A blog post with slug "${slug}" already exists.` });
  }

  const now = new Date();
  const path = `/${slug}/`;
  existing.title = title;
  existing.slug = slug;
  existing.path = path;
  existing.permalink = `${SITE}${path}`;
  if (req.body.excerpt !== undefined) existing.excerpt = String(req.body.excerpt).trim();
  if (req.body.content !== undefined) existing.content = sanitizeHtml(req.body.content);
  if (req.body.image !== undefined) existing.image = String(req.body.image).trim();
  if (req.body.imageAlt !== undefined) existing.imageAlt = String(req.body.imageAlt).trim();
  if (req.body.author !== undefined) existing.author = String(req.body.author).trim() || "admin";
  if (req.body.status !== undefined) existing.status = req.body.status === "draft" ? "draft" : "published";
  if (req.body.categories !== undefined) existing.categories = normalizeTerms(req.body.categories, "category");
  if (req.body.tags !== undefined) existing.tags = normalizeTerms(req.body.tags, "tag");
  if (req.body.seoTitle !== undefined) existing.seoTitle = String(req.body.seoTitle).trim();
  if (req.body.seoDescription !== undefined) existing.seoDescription = String(req.body.seoDescription).trim();

  const rawDate = req.body?.publishDate ?? req.body?.isoDate ?? req.body?.date;
  if (rawDate !== undefined && String(rawDate).trim() !== "") {
    const parsedDate = parseBlogDate(rawDate, existing.publishedAt || existing.isoDate || now);
    existing.date = parsedDate.displayDate;
    existing.publishedDate = parsedDate.displayDate;
    existing.publishedAt = parsedDate.dateObj;
    existing.isoDate = parsedDate.isoDate;
  }
  existing.modifiedDate = now.toISOString();
  await existing.save();
  return res.json(existing);
});

router.delete("/:id", requireAuth, async (req, res) => {
  const deleted = await Blog.findOneAndDelete(findQuery(req.params.id));
  if (!deleted) return res.status(404).json({ error: "Blog post not found." });
  return res.json({ ok: true, id: String(deleted._id) });
});

export default router;
