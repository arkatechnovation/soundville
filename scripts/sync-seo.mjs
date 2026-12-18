import { mkdir, writeFile } from "node:fs/promises";

const SITE = "https://www.soundville.in";
const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
};

function decode(value = "") {
  return value
    .replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCodePoint(parseInt(n, 16)))
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&nbsp;", " ")
    .replaceAll("&hellip;", "…")
    .replaceAll("&ndash;", "–")
    .replaceAll("&mdash;", "—")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizePath(rawUrl) {
  const u = new URL(rawUrl, SITE);
  let p = u.pathname.replace(/\/{2,}/g, "/");
  if (!p.endsWith("/")) p += "/";
  return p + (u.search || "");
}

function getAttr(tag, attr) {
  const m = tag.match(new RegExp(`\\b${attr}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? decode(m[1] ?? m[2] ?? m[3] ?? "") : "";
}

function parseSeoFromHtml(html) {
  const headMatch = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
  const head = headMatch ? headMatch[1] : html;

  const titleMatch = head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const metaTitle = titleMatch ? decode(titleMatch[1]) : "";

  const findMeta = (scope, keyAttr, keyVal) => {
    const tags = scope.match(/<meta\b[^>]*>/gi) || [];
    for (const tag of tags) {
      if (getAttr(tag, keyAttr).toLowerCase() === keyVal.toLowerCase()) {
        const content = getAttr(tag, "content");
        if (content) return content;
      }
    }
    return "";
  };

  // Prefer <head>, then fall back to embedded Elementor <meta> in full document (e.g. /home-sound-solution/, /commercial-sound-solution/)
  const metaDescription =
    findMeta(head, "name", "description") || findMeta(html, "name", "description");
  const metaKeywords =
    findMeta(head, "name", "keywords") || findMeta(html, "name", "keywords");
  const robots = findMeta(head, "name", "robots") || "index, follow";
  const ogTitle = findMeta(head, "property", "og:title");
  const ogDescription = findMeta(head, "property", "og:description");
  const ogImage = findMeta(head, "property", "og:image");

  let canonical = "";
  const linkTags = head.match(/<link\b[^>]*>/gi) || [];
  for (const tag of linkTags) {
    if (getAttr(tag, "rel").toLowerCase() === "canonical") {
      canonical = getAttr(tag, "href");
      if (canonical) break;
    }
  }

  // Also capture JSON-LD keywords if present
  let schemaKeywords = "";
  const ldBlocks = html.match(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const block of ldBlocks) {
    const inner = block.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, "");
    try {
      const parsed = JSON.parse(inner);
      const nodes = Array.isArray(parsed?.["@graph"]) ? parsed["@graph"] : [parsed];
      for (const node of nodes) {
        if (node?.keywords) {
          schemaKeywords = Array.isArray(node.keywords)
            ? node.keywords.map((x) => decode(String(x))).join(", ")
            : decode(String(node.keywords));
          if (schemaKeywords) break;
        }
      }
    } catch {
      // ignore malformed JSON-LD
    }
    if (schemaKeywords) break;
  }

  return {
    metaTitle,
    metaDescription,
    canonical,
    metaKeywords: metaKeywords || schemaKeywords,
    keywordSource: metaKeywords ? "meta" : schemaKeywords ? "jsonld" : "none",
    robots,
    ogTitle,
    ogDescription,
    ogImage,
  };
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) throw new Error(`GET ${url} -> ${res.status}`);
  return res.json();
}

async function fetchHtml(url, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 25000);
      const res = await fetch(url, { headers: HEADERS, signal: ctrl.signal, redirect: "follow" });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      if (attempt === retries) throw err;
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
}

async function mapPool(items, limit, worker) {
  const results = new Array(items.length);
  let idx = 0;
  async function run() {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await worker(items[current], current);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run));
  return results;
}

console.log("Fetching live WordPress URL lists from soundville.in...");

const [posts, tags, prod1, prod2, prodCats, blogCats] = await Promise.all([
  fetchJson(`${SITE}/wp-json/wp/v2/posts?per_page=100&_fields=id,slug,link,title,tags,yoast_head_json`),
  fetchJson(`${SITE}/wp-json/wp/v2/tags?per_page=100&_fields=id,name,slug,count,link,yoast_head_json`),
  fetchJson(`${SITE}/wp-json/wp/v2/product?per_page=100&page=1&_fields=id,slug,link,title,yoast_head_json`),
  fetchJson(`${SITE}/wp-json/wp/v2/product?per_page=100&page=2&_fields=id,slug,link,title,yoast_head_json`),
  fetchJson(`${SITE}/wp-json/wp/v2/product_cat?per_page=100&_fields=id,slug,name,count,link,yoast_head_json`),
  fetchJson(`${SITE}/wp-json/wp/v2/categories?per_page=100&_fields=id,slug,name,count,link,yoast_head_json`),
]);

const tagById = new Map(tags.map((t) => [t.id, decode(t.name)]));
const products = [...prod1, ...prod2];

const coreTargets = [
  { url: "/", pageType: "page", label: "Home" },
  { url: "/about-us/", pageType: "page", label: "About Us" },
  { url: "/our-services/", pageType: "service", label: "Our Services" },
  { url: "/home-theatre-solutions/", pageType: "service", label: "Home Theatre Solutions" },
  { url: "/best-home-cinema-in-india/", pageType: "service", label: "Home Cinema" },
  { url: "/home-sound-solution/", pageType: "service", label: "Home Sound Solution" },
  { url: "/home-theatre-service-provider-in-noida/", pageType: "service", label: "Home Theatre Service Provider" },
  { url: "/home-theatre-design/", pageType: "service", label: "Home Theatre Design" },
  { url: "/commercial-sound-solution/", pageType: "service", label: "Commercial Sound Solution" },
  { url: "/luxury-home-theatre/", pageType: "service", label: "Luxury Home theatre" },
  { url: "/home-theatre-system/", pageType: "service", label: "Home Theatre System" },
  { url: "/shop/", pageType: "page", label: "Products (/shop/)" },
  { url: "/blog/", pageType: "page", label: "Blog" },
  { url: "/contact-us/", pageType: "page", label: "Contact Us" },
  { url: "/author/admin/", pageType: "archive", label: "Author: admin" },
];

const parentCatSlugs = new Set(["speakers", "audio-component", "cables"]);
const activeProdCats = prodCats.filter((c) => c.count > 0 || parentCatSlugs.has(c.slug));
const activeBlogCats = blogCats.filter((c) => c.count > 0);
const activeTags = tags.filter((t) => t.count > 0);

const targets = [
  ...coreTargets.map((t) => ({ ...t, fullUrl: `${SITE}${t.url}`, liveTags: [], yoast: null })),
  ...posts.map((p) => ({
    url: normalizePath(p.link),
    fullUrl: p.link,
    pageType: "blog",
    label: decode(p.title?.rendered || p.slug),
    liveTags: (p.tags || []).map((id) => tagById.get(id)).filter(Boolean),
    yoast: p.yoast_head_json || null,
  })),
  ...products.map((p) => ({
    url: normalizePath(p.link),
    fullUrl: p.link,
    pageType: "product",
    label: decode(p.title?.rendered || p.slug),
    liveTags: [],
    yoast: p.yoast_head_json || null,
  })),
  ...activeProdCats.map((c) => ({
    url: normalizePath(c.link),
    fullUrl: c.link,
    pageType: "product-category",
    label: decode(c.name),
    liveTags: [],
    yoast: c.yoast_head_json || null,
  })),
  ...activeBlogCats.map((c) => ({
    url: normalizePath(c.link),
    fullUrl: c.link,
    pageType: "blog-category",
    label: decode(c.name),
    liveTags: [],
    yoast: c.yoast_head_json || null,
  })),
  ...activeTags.map((t) => ({
    url: normalizePath(t.link),
    fullUrl: t.link,
    pageType: "tag",
    label: `Tag: ${decode(t.name)}`,
    liveTags: [decode(t.name)],
    yoast: t.yoast_head_json || null,
  })),
];

// Deduplicate by normalized URL
const seen = new Set();
const uniqueTargets = targets.filter((t) => {
  if (seen.has(t.url)) return false;
  seen.add(t.url);
  return true;
});

console.log(`Scraping live HTML <head> & meta tags for ${uniqueTargets.length} URLs...`);
const scrapedAt = new Date().toISOString();
let htmlOk = 0;
let yoastFallback = 0;

const records = await mapPool(uniqueTargets, 10, async (target, i) => {
  let seo = null;
  try {
    const html = await fetchHtml(target.fullUrl);
    seo = parseSeoFromHtml(html);
    htmlOk++;
  } catch (err) {
    yoastFallback++;
    const y = target.yoast || {};
    const robotsObj = y.robots && typeof y.robots === "object" ? Object.values(y.robots).join(", ") : "index, follow";
    seo = {
      metaTitle: decode(y.title || ""),
      metaDescription: decode(y.description || ""),
      canonical: y.canonical || target.fullUrl,
      metaKeywords: "",
      keywordSource: "none",
      robots: robotsObj,
      ogTitle: decode(y.og_title || ""),
      ogDescription: decode(y.og_description || ""),
      ogImage: y.og_image?.[0]?.url || "",
    };
    console.warn(`  Fallback to Yoast REST for ${target.url}: ${err.message}`);
  }
  if ((i + 1) % 40 === 0 || i + 1 === uniqueTargets.length) {
    console.log(`  Progress: ${i + 1}/${uniqueTargets.length}`);
  }
  return {
    id: `seo-${target.url.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "home"}`,
    url: target.url,
    pageType: target.pageType,
    label: target.label,
    metaTitle: seo.metaTitle,
    metaDescription: seo.metaDescription,
    canonical: seo.canonical || target.fullUrl,
    metaKeywords: seo.metaKeywords,
    liveTags: target.liveTags,
    robots: seo.robots || "index, follow",
    ogTitle: seo.ogTitle,
    ogDescription: seo.ogDescription,
    ogImage: seo.ogImage,
    scrapedFromLive: true,
    updatedAt: scrapedAt,
  };
});

await mkdir(new URL("../src/", import.meta.url), { recursive: true });
await writeFile(new URL("../src/seo.json", import.meta.url), JSON.stringify(records, null, 2) + "\n");

const stats = {
  total: records.length,
  htmlOk,
  yoastFallback,
  withTitle: records.filter((r) => r.metaTitle).length,
  withDescription: records.filter((r) => r.metaDescription).length,
  withOgDescription: records.filter((r) => r.ogDescription).length,
  withCanonical: records.filter((r) => r.canonical).length,
  withMetaKeywords: records.filter((r) => r.metaKeywords).length,
  withLiveTags: records.filter((r) => r.liveTags.length > 0).length,
  byType: records.reduce((acc, r) => {
    acc[r.pageType] = (acc[r.pageType] || 0) + 1;
    return acc;
  }, {}),
};
console.log("SEO scrape complete:", JSON.stringify(stats, null, 2));
console.log(
  "Pages with live <meta name=keywords>:",
  records.filter((r) => r.metaKeywords).map((r) => ({ url: r.url, kw: r.metaKeywords })),
);
