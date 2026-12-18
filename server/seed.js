import "dotenv/config";
import { readFile } from "node:fs/promises";
import mongoose from "mongoose";
import { connectDb } from "./config/db.js";
import {
  AdminUser,
  Blog,
  Product,
  SeoMeta,
  ServicePage,
  SiteSetting,
} from "./models/index.js";
import { normalizeSeoUrl, sanitizeHtml } from "./middleware/sanitize.js";

async function readJson(rel) {
  const raw = await readFile(new URL(rel, import.meta.url), "utf8");
  return JSON.parse(raw);
}

async function seed() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/soundville";
  console.log(`Connecting to MongoDB at ${uri.replace(/\/\/[^@]+@/, "//***@")}...`);
  await connectDb(uri);

  // 1. Admin account
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@soundville.in").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "Soundville@2026";
  const adminName = process.env.ADMIN_NAME || "Soundville Admin";
  const existingAdmin = await AdminUser.findOne({ email: adminEmail });
  if (!existingAdmin) {
    await AdminUser.create({
      name: adminName,
      email: adminEmail,
      passwordHash: await AdminUser.hashPassword(adminPassword),
      role: "superadmin",
      isActive: true,
    });
    console.log(`Created admin user: ${adminEmail}`);
  } else {
    console.log(`Admin user already exists: ${adminEmail}`);
  }

  // 2. Contact / site settings
  await SiteSetting.findOneAndUpdate(
    { key: "contact" },
    { $setOnInsert: { key: "contact" } },
    { upsert: true },
  );

  // 3. Blogs
  const posts = await readJson("../src/posts.json");
  let blogUpserts = 0;
  for (const post of posts) {
    const res = await Blog.updateOne(
      { slug: post.slug },
      {
        $setOnInsert: {
          wpId: String(post.id || ""),
          title: post.title,
          slug: post.slug,
          path: post.path,
          permalink: post.permalink,
          excerpt: post.excerpt || "",
          content: sanitizeHtml(post.content || ""),
          image: post.image || "",
          imageAlt: post.imageAlt || post.title,
          author: post.author || "admin",
          status: post.status || "published",
          categories: post.categories || [],
          tags: post.tags || [],
          seoTitle: post.seoTitle || "",
          seoDescription: post.seoDescription || "",
          date: post.date || "",
          publishedDate: post.publishedDate || "",
          publishedAt: post.isoDate ? new Date(post.isoDate) : new Date(),
          isoDate: post.isoDate || new Date().toISOString(),
          modifiedDate: post.modifiedDate || new Date().toISOString(),
        },
      },
      { upsert: true },
    );
    if (res.upsertedCount) blogUpserts++;
  }
  console.log(`Blogs: ${blogUpserts} inserted (${posts.length} in seed)`);

  // 4. Products (solution showcase, no e-commerce fields)
  const products = await readJson("../src/products.json");
  let prodUpserts = 0;
  for (const p of products) {
    const res = await Product.updateOne(
      { slug: p.slug },
      {
        $setOnInsert: {
          wpId: String(p.id || ""),
          name: p.name,
          slug: p.slug,
          permalink: p.permalink,
          group: p.group,
          brand: p.brand,
          colors: p.colors || [],
          categories: p.categories || [],
          attributes: p.attributes || [],
          shortDescription: sanitizeHtml(p.shortDescription || ""),
          description: sanitizeHtml(p.description || ""),
          images: p.images || [],
          featured: Boolean(p.featured),
          status: p.status || "published",
        },
      },
      { upsert: true },
    );
    if (res.upsertedCount) prodUpserts++;
  }
  console.log(`Products: ${prodUpserts} inserted (${products.length} in seed)`);

  // 5. Service pages
  const services = await readJson("../src/services.json");
  let svcUpserts = 0;
  for (const s of services) {
    const res = await ServicePage.updateOne(
      { slug: s.slug },
      {
        $setOnInsert: {
          builtinKey: s.builtinKey || "",
          customized: Boolean(s.customized),
          slug: s.slug,
          path: s.path,
          nav: s.nav,
          order: s.order,
          showInNav: s.showInNav !== false,
          status: s.status || "published",
          theme: s.theme === "dark" ? "dark" : "light",
          eyebrow: s.eyebrow || "",
          title: s.title,
          summary: s.summary || "",
          introText: s.introText || "",
          heroImage: s.heroImage || "",
          galleryImages: s.galleryImages || [],
          sections: s.sections || [],
          contentHtml: sanitizeHtml(s.contentHtml || ""),
          faqs: s.faqs || [],
          ctaKicker: s.ctaKicker || "Book a Consultation",
          ctaTitle: s.ctaTitle || "",
          ctaCopy: s.ctaCopy || "",
          ctaAction: s.ctaAction || "Book a Consultation",
        },
      },
      { upsert: true },
    );
    if (res.upsertedCount) svcUpserts++;
  }
  console.log(`Service pages: ${svcUpserts} inserted (${services.length} in seed)`);

  // 6. Scraped Global SEO metadata
  const seoList = await readJson("../src/seo.json");
  let seoUpserts = 0;
  for (const item of seoList) {
    const url = normalizeSeoUrl(item.url);
    const res = await SeoMeta.updateOne(
      { url },
      {
        $setOnInsert: {
          url,
          pageType: item.pageType || "custom",
          label: item.label || url,
          metaTitle: item.metaTitle || "",
          metaDescription: item.metaDescription || "",
          canonical: item.canonical || "",
          metaKeywords: item.metaKeywords || "",
          liveTags: item.liveTags || [],
          robots: item.robots || "index, follow",
          ogTitle: item.ogTitle || "",
          ogDescription: item.ogDescription || "",
          ogImage: item.ogImage || "",
          scrapedFromLive: Boolean(item.scrapedFromLive),
          edited: false,
        },
      },
      { upsert: true },
    );
    if (res.upsertedCount) seoUpserts++;
  }
  console.log(`SEO metadata: ${seoUpserts} inserted (${seoList.length} in seed)`);

  await mongoose.disconnect();
  console.log("Seed finished cleanly.");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
