export const ACCEPTED_IMAGE_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
] as const;

export const ACCEPTED_IMAGE_ATTR = ACCEPTED_IMAGE_MIME.join(",");
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isDataImageUrl(src: string): boolean {
  return /^data:image\//i.test((src || "").trim());
}

export function isValidImageLink(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (/^data:image\/(?:png|jpe?g|webp|gif|avif);base64,/i.test(value)) return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function describeImageSource(src: string): { badge: string; label: string } {
  const value = (src || "").trim();
  if (!value) return { badge: "Empty", label: "" };
  if (isDataImageUrl(value)) {
    const comma = value.indexOf(",");
    const b64Len = comma >= 0 ? value.length - comma - 1 : value.length;
    const approxBytes = Math.round((b64Len * 3) / 4);
    const mime = value.slice(5, value.indexOf(";")).replace("image/", "").toUpperCase() || "IMG";
    return {
      badge: "Uploaded",
      label: `Uploaded ${mime} · ~${formatBytes(approxBytes)}`,
    };
  }
  if (value.includes("/uploads/")) {
    return { badge: "Uploaded", label: value.split("/").pop() || value };
  }
  if (value.startsWith("/")) {
    return { badge: "Local asset", label: value };
  }
  return { badge: "Link", label: value };
}

export function validateImageFile(file: File): string | null {
  const allowed = (ACCEPTED_IMAGE_MIME as readonly string[]).includes(file.type);
  const extOk = /\.(jpe?g|png|webp|gif|avif)$/i.test(file.name);
  if (!allowed && !(file.type === "" && extOk)) {
    return `"${file.name}" is not a supported image. Use JPG, PNG, WebP, GIF, or AVIF.`;
  }
  if (file.size <= 0) {
    return `"${file.name}" is empty.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `"${file.name}" is ${formatBytes(file.size)}. Maximum allowed size is 10 MB.`;
  }
  return null;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not decode image file."));
    image.src = src;
  });
}

/**
 * Resizes and compresses an uploaded image in the browser for local-preview
 * storage so photos stay sharp while keeping payload size compact.
 */
export async function optimizeImageToDataUrl(
  file: File,
  options: { maxDimension?: number; quality?: number } = {},
): Promise<string> {
  const raw = await readFileAsDataUrl(file);
  // Keep small GIFs (to preserve animation) and already-tiny images untouched
  if (file.type === "image/gif" && file.size <= 1.5 * 1024 * 1024) return raw;
  if (file.size <= 140 * 1024) return raw;

  const maxDim = options.maxDimension ?? 1400;
  const quality = options.quality ?? 0.82;

  try {
    const img = await loadImageElement(raw);
    const { naturalWidth: w, naturalHeight: h } = img;
    if (!w || !h) return raw;
    const scale = Math.min(1, maxDim / Math.max(w, h));
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return raw;
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Prefer WebP (preserves alpha & compresses well); fall back to PNG for PNGs or JPEG otherwise
    const webp = canvas.toDataURL("image/webp", quality);
    if (webp.startsWith("data:image/webp") && webp.length < raw.length) {
      return webp;
    }
    if (file.type === "image/png") {
      const png = canvas.toDataURL("image/png");
      return png.length < raw.length ? png : raw;
    }
    const jpeg = canvas.toDataURL("image/jpeg", quality);
    return jpeg.length < raw.length ? jpeg : raw;
  } catch {
    return raw;
  }
}

/* -------------------------------------------------------------------------- */
/* Lightweight IndexedDB KV mirror so uploaded images exceed 5 MB localStorage */
/* -------------------------------------------------------------------------- */

const IDB_NAME = "soundville_cms_v1";
const IDB_STORE = "kv";

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) {
          req.result.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await openDb();
  if (!db) return undefined;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

export async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function idbDelete(key: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
