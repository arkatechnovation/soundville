/**
 * Sanitizes CMS HTML and demotes any <h1> tags to <h2> so every rendered
 * page preserves a strict single-H1 SEO structure.
 */
export function sanitizeHtml(value = "") {
  if (typeof value !== "string" || !value) return "";
  return value
    .replace(/<(script|style|iframe|object|embed|form|noscript|base|meta|link)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed|form|noscript|base|meta|link|input|button)\b[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\s(href|src|xlink:href)\s*=\s*("|')\s*javascript:[\s\S]*?\2/gi, "")
    .replace(
      /\s(href|src|xlink:href)\s*=\s*("|')\s*data:(?!image\/(?:png|jpe?g|webp|gif|avif);base64,)[\s\S]*?\2/gi,
      "",
    )
    .replace(/<(\/?)h1(\s|>)/gi, "<$1h2$2")
    .trim();
}

export function slugify(value = "") {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeSeoUrl(raw = "") {
  let value = String(raw || "").trim();
  if (!value) return "/";
  value = value.replace(/^https?:\/\/(?:www\.)?soundville\.in/i, "");
  try {
    if (/^https?:\/\//i.test(value)) {
      const parsed = new URL(value);
      value = `${parsed.pathname}${parsed.search}`;
    }
  } catch {
    // keep as-is
  }
  const hashIdx = value.indexOf("#");
  if (hashIdx >= 0) value = value.slice(0, hashIdx);
  if (!value.startsWith("/")) value = `/${value}`;
  const qIdx = value.indexOf("?");
  const pathPart = qIdx >= 0 ? value.slice(0, qIdx) : value;
  const queryPart = qIdx >= 0 ? value.slice(qIdx + 1) : "";
  let cleanPath = pathPart.replace(/\/{2,}/g, "/");
  if (!cleanPath.endsWith("/")) cleanPath += "/";
  return queryPart ? `${cleanPath}?${queryPart}` : cleanPath;
}

export function formatDisplayDate(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) {
    return new Date().toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  return d.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Parses a YYYY-MM-DD or ISO date string into a timezone-safe UTC-noon Date
 * so calendar days never shift across timezones.
 */
export function parseBlogDate(raw, fallback = new Date()) {
  const str = String(raw || "").trim();
  const ymd = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  let dateObj;
  if (ymd) {
    const year = Number(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    dateObj = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  } else if (str) {
    const parsed = new Date(str);
    dateObj = Number.isNaN(parsed.getTime()) ? new Date(fallback) : parsed;
  } else {
    dateObj = new Date(fallback);
  }
  if (Number.isNaN(dateObj.getTime())) dateObj = new Date();
  return {
    dateObj,
    isoDate: dateObj.toISOString(),
    displayDate: formatDisplayDate(dateObj),
  };
}
