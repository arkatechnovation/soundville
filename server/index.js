import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import { connectDb, getDbStatus } from "./config/db.js";
import { normalizeSeoUrl } from "./middleware/sanitize.js";
import { SeoMeta } from "./models/SeoMeta.js";
import authRoutes from "./routes/auth.js";
import blogRoutes from "./routes/blogs.js";
import contactRoutes from "./routes/contacts.js";
import productRoutes from "./routes/products.js";
import seoRoutes from "./routes/seo.js";
import serviceRoutes from "./routes/services.js";
import settingsRoutes from "./routes/settings.js";
import uploadRoutes, { uploadsDir } from "./routes/uploads.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, "../dist");
const port = Number(process.env.PORT || 4000);

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim()) : true,
    credentials: true,
  }),
);
app.use(express.json({ limit: "15mb" }));

// Serve uploaded admin images from disk (outside dist/ so rebuilds preserve them)
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use(
  "/uploads",
  express.static(uploadsDir, {
    maxAge: "7d",
    index: false,
    setHeaders(res) {
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  }),
);

app.get("/api/health", (_req, res) => {
  const db = getDbStatus();
  res.status(db.connected ? 200 : 503).json({
    ok: db.connected,
    service: "soundville-cms-api",
    database: db,
    tempLoginEnabled: String(process.env.ALLOW_TEMP_LOGIN || "true").toLowerCase() !== "false",
    timestamp: new Date().toISOString(),
  });
});

// Ensure MongoDB is connected before handling CRUD routes
app.use("/api", (_req, res, next) => {
  if (!getDbStatus().connected) {
    return res.status(503).json({ error: "MongoDB is not connected. Check MONGODB_URI." });
  }
  return next();
});

app.use("/api/auth", authRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/blogs", blogRoutes);
app.use("/api/products", productRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/contacts", contactRoutes);
app.use("/api/seo", seoRoutes);
app.use("/api/settings", settingsRoutes);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});

function escAttr(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function injectSeoIntoHtml(html, seo, isAdmin) {
  const out = html;
  // Operate only on the opening <head> prefix before the first inlined <script>/<style>
  const splitIdx = out.search(/<(?:script|style)\b/i);
  let headPrefix = splitIdx > 0 ? out.slice(0, splitIdx) : out;
  const rest = splitIdx > 0 ? out.slice(splitIdx) : "";

  if (isAdmin) {
    headPrefix = headPrefix
      .replace(/<meta\s+name="robots"[^>]*>\s*/gi, "")
      .replace(/<meta\s+name="description"[^>]*>\s*/gi, "")
      .replace(/<meta\s+name="keywords"[^>]*>\s*/gi, "")
      .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, "")
      .replace(
        /<title>[\s\S]*?<\/title>/i,
        '<title>Admin Studio | Soundville</title>\n    <meta name="robots" content="noindex, nofollow" />',
      );
    return headPrefix + rest;
  }
  if (!seo) return out;

  headPrefix = headPrefix
    .replace(/<meta\s+name="description"[^>]*>\s*/gi, "")
    .replace(/<meta\s+name="keywords"[^>]*>\s*/gi, "")
    .replace(/<meta\s+name="robots"[^>]*>\s*/gi, "")
    .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, "");

  const tags = [];
  if (seo.metaDescription) {
    tags.push(`<meta name="description" content="${escAttr(seo.metaDescription)}" />`);
  }
  if (seo.metaKeywords) {
    tags.push(`<meta name="keywords" content="${escAttr(seo.metaKeywords)}" />`);
  }
  if (seo.robots) {
    tags.push(`<meta name="robots" content="${escAttr(seo.robots)}" />`);
  }
  if (seo.canonical) {
    tags.push(`<link rel="canonical" href="${escAttr(seo.canonical)}" />`);
  }
  if (seo.ogTitle || seo.metaTitle) {
    tags.push(`<meta property="og:title" content="${escAttr(seo.ogTitle || seo.metaTitle)}" />`);
  }
  if (seo.ogDescription || seo.metaDescription) {
    tags.push(
      `<meta property="og:description" content="${escAttr(seo.ogDescription || seo.metaDescription)}" />`,
    );
  }
  if (seo.ogImage && !String(seo.ogImage).startsWith("data:")) {
    tags.push(`<meta property="og:image" content="${escAttr(seo.ogImage)}" />`);
  }
  const titleTag = seo.metaTitle ? `<title>${escAttr(seo.metaTitle)}</title>` : "$&";
  const injected = tags.length ? `\n    ${tags.join("\n    ")}` : "";
  headPrefix = headPrefix.replace(/<title>[\s\S]*?<\/title>/i, () =>
    (seo.metaTitle ? titleTag : headPrefix.match(/<title>[\s\S]*?<\/title>/i)?.[0] || "") + injected,
  );
  return headPrefix + rest;
}

// Serve built SPA with server-injected SEO <head> tags when dist/ exists
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { index: false }));
  const indexPath = path.join(distDir, "index.html");
  app.use(async (req, res, next) => {
    if (req.method !== "GET" || !fs.existsSync(indexPath)) return next();
    const rawHtml = fs.readFileSync(indexPath, "utf8");
    const isAdmin =
      req.path === "/admin" ||
      req.path.startsWith("/admin/") ||
      req.path === "/studio" ||
      req.path.startsWith("/studio/") ||
      req.path === "/admin-login" ||
      req.path === "/admin-login/" ||
      req.path === "/login" ||
      req.path === "/login/";
    let seo = null;
    if (!isAdmin) {
      const normalized = normalizeSeoUrl(req.originalUrl);
      if (getDbStatus().connected) {
        seo =
          (await SeoMeta.findOne({ url: normalized }).lean()) ||
          (normalized.includes("?")
            ? await SeoMeta.findOne({ url: normalized.split("?")[0] }).lean()
            : null);
      } else {
        const seedSeoPath = path.resolve(__dirname, "../src/seo.json");
        if (fs.existsSync(seedSeoPath)) {
          const list = JSON.parse(fs.readFileSync(seedSeoPath, "utf8"));
          seo =
            list.find((e) => e.url === normalized) ||
            (normalized.includes("?")
              ? list.find((e) => e.url === normalized.split("?")[0])
              : null) ||
            null;
        }
      }
    }
    res.type("html").send(injectSeoIntoHtml(rawHtml, seo, isAdmin));
  });
}

// Central error handler (Express 5 forwards rejected async handlers here)
app.use((err, _req, res, _next) => {
  if (err?.code === 11000) {
    return res.status(409).json({ error: "A record with that unique URL or slug already exists." });
  }
  if (err?.code === "LIMIT_FILE_SIZE" || err?.type === "entity.too.large") {
    return res.status(413).json({ error: "Payload or image file is too large (max 10 MB)." });
  }
  if (err?.name === "ValidationError" || err?.name === "CastError" || err?.name === "MulterError") {
    return res.status(400).json({ error: err.message });
  }
  console.error("API error:", err);
  return res.status(500).json({ error: "Internal server error." });
});

async function start() {
  try {
    await connectDb();
    console.log("Connected to MongoDB:", getDbStatus().name);
  } catch (err) {
    console.warn("Warning: MongoDB connection failed on startup:", err.message);
    console.warn("Start MongoDB and set MONGODB_URI in .env, then restart.");
  }
  app.listen(port, () => {
    console.log(`Soundville backend listening on http://localhost:${port}`);
  });
}

start();
