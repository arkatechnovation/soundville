/**
 * Sanitizes rich HTML from CMS/WordPress and enforces the single-H1-per-page
 * rule by demoting any embedded <h1> elements to <h2>.
 */
export function sanitizeRichHtml(value = ""): string {
  if (!value) return "";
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

export function slugify(value = ""): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeSeoUrl(raw = ""): string {
  let value = raw.trim();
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

const MONTHS: Record<string, number> = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
};

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

/** Returns today's calendar date as YYYY-MM-DD for <input type="date">. */
export function todayDateInput(now = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

/**
 * Converts a YYYY-MM-DD, ISO timestamp, or display date like "December 3, 2026"
 * into YYYY-MM-DD without shifting the calendar day across timezones.
 */
export function toDateInputValue(value?: string): string {
  const str = (value || "").trim();
  if (!str) return todayDateInput();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  const mdyMatch = str.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (mdyMatch) {
    const month = MONTHS[mdyMatch[1].toLowerCase()];
    if (month) return `${mdyMatch[3]}-${pad2(month)}-${pad2(Number(mdyMatch[2]))}`;
  }
  const dmyMatch = str.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/);
  if (dmyMatch) {
    const month = MONTHS[dmyMatch[2].toLowerCase()];
    if (month) return `${dmyMatch[3]}-${pad2(month)}-${pad2(Number(dmyMatch[1]))}`;
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.getUTCFullYear()}-${pad2(parsed.getUTCMonth() + 1)}-${pad2(parsed.getUTCDate())}`;
  }
  return todayDateInput();
}

/** Converts YYYY-MM-DD (or ISO string) into a timezone-safe UTC-noon ISO timestamp. */
export function dateInputToIso(value?: string): string {
  const ymd = toDateInputValue(value);
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return Number.isNaN(dt.getTime()) ? new Date().toISOString() : dt.toISOString();
}

/** Formats YYYY-MM-DD or ISO timestamp as "Month D, YYYY" without timezone drift. */
export function formatBlogDate(value?: string): string {
  const iso = dateInputToIso(value);
  return new Date(iso).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
