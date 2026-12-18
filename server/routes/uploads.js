import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../middleware/auth.js";
import { slugify } from "../middleware/sanitize.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const uploadsDir = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(__dirname, "../../uploads");

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

const MIME_TO_EXT = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

function ensureUploadsDir() {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
}

function detectImageMime(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }
  // GIF: GIF87a / GIF89a
  const head6 = buf.subarray(0, 6).toString("ascii");
  if (head6 === "GIF87a" || head6 === "GIF89a") return "image/gif";
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  // AVIF: ....ftypavif / ftypavis / ftypmif1
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis" || brand === "mif1") return "image/avif";
  }
  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter(_req, file, cb) {
    if (!MIME_TO_EXT[file.mimetype]) {
      return cb(new Error("Unsupported image format. Use JPG, PNG, WebP, GIF, or AVIF."));
    }
    return cb(null, true);
  },
});

const router = Router();

function maybeMultipart(req, res, next) {
  const ct = String(req.headers["content-type"] || "");
  if (ct.includes("multipart/form-data")) {
    return upload.single("file")(req, res, (err) => {
      if (err) {
        const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        return res.status(status).json({
          error:
            err.code === "LIMIT_FILE_SIZE"
              ? "Image is too large. Maximum size is 10 MB."
              : err.message || "Invalid image upload.",
        });
      }
      return next();
    });
  }
  return next();
}

router.post("/", requireAuth, maybeMultipart, async (req, res) => {
  let buffer = null;
  let originalName = "image";

  if (req.file?.buffer) {
    buffer = req.file.buffer;
    originalName = req.file.originalname || "image";
  } else if (typeof req.body?.dataUrl === "string") {
    const match = req.body.dataUrl.match(
      /^data:(image\/(?:png|jpe?g|webp|gif|avif));base64,([A-Za-z0-9+/=\s]+)$/i,
    );
    if (!match) {
      return res.status(400).json({ error: "Invalid image data URL." });
    }
    buffer = Buffer.from(match[2].replace(/\s+/g, ""), "base64");
    originalName = String(req.body.filename || "image");
  }

  if (!buffer || buffer.length === 0) {
    return res.status(400).json({ error: "No image file provided." });
  }
  if (buffer.length > MAX_BYTES) {
    return res.status(413).json({ error: "Image is too large. Maximum size is 10 MB." });
  }

  const detectedMime = detectImageMime(buffer);
  const ext = detectedMime ? MIME_TO_EXT[detectedMime] : null;
  if (!ext) {
    return res.status(400).json({
      error: "File contents are not a supported image (JPG, PNG, WebP, GIF, or AVIF).",
    });
  }

  ensureUploadsDir();
  const base = slugify(path.parse(originalName).name).slice(0, 48) || "image";
  const filename = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${base}.${ext}`;
  const dest = path.join(uploadsDir, filename);
  await fs.promises.writeFile(dest, buffer);

  return res.status(201).json({
    url: `/uploads/${filename}`,
    filename,
    originalName,
    mimeType: detectedMime,
    size: buffer.length,
  });
});

router.get("/", requireAuth, async (_req, res) => {
  ensureUploadsDir();
  const entries = await fs.promises.readdir(uploadsDir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!/\.(jpe?g|png|webp|gif|avif)$/i.test(entry.name)) continue;
    const stat = await fs.promises.stat(path.join(uploadsDir, entry.name));
    files.push({
      filename: entry.name,
      url: `/uploads/${entry.name}`,
      size: stat.size,
      createdAt: stat.mtime.toISOString(),
    });
  }
  files.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(files);
});

router.delete("/:filename", requireAuth, async (req, res) => {
  const safe = path.basename(String(req.params.filename || ""));
  if (!safe || safe !== req.params.filename || !/\.(jpe?g|png|webp|gif|avif)$/i.test(safe)) {
    return res.status(400).json({ error: "Invalid filename." });
  }
  const target = path.join(uploadsDir, safe);
  if (!fs.existsSync(target)) {
    return res.status(404).json({ error: "Uploaded file not found." });
  }
  await fs.promises.unlink(target);
  return res.json({ ok: true, filename: safe });
});

export default router;
