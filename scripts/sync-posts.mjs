import { mkdir, writeFile } from "node:fs/promises";

const BASE = "https://www.soundville.in/wp-json/wp/v2/posts";

function decode(value = "") {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&#038;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#8220;", "“")
    .replaceAll("&#8221;", "”")
    .replaceAll("&#8216;", "‘")
    .replaceAll("&#8217;", "’")
    .replaceAll("&#8211;", "–")
    .replaceAll("&#8212;", "—")
    .replaceAll("&#8230;", "…")
    .replaceAll("&hellip;", "…")
    .replaceAll("&nbsp;", " ")
    .replaceAll("&#160;", " ");
}

function stripTags(value = "") {
  return decode(value.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function cleanHtml(value = "") {
  let html = value
    .replace(/<(script|style|iframe|object|form|noscript)[\s\S]*?<\/\1>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/\s(href|src)\s*=\s*("|')javascript:[\s\S]*?\2/gi, "")
    .replace(
      /\s(?:class|style|id|data-[a-z0-9_-]+|dir|aria-[a-z-]+|role|width|height|border|cellpadding|cellspacing|decoding|loading|fetchpriority|srcset|sizes)=("[^"]*"|'[^']*')/gi,
      "",
    )
    .replace(/href=(["'])https?:\/\/(?:www\.)?soundville\.in(\/[^"']*)?\1/gi, (_m, q, path) => {
      const target = path || "/";
      return `href=${q}${target}${q}`;
    });
  for (let i = 0; i < 3; i++) {
    html = html.replace(/<span>([\s\S]*?)<\/span>/gi, "$1");
  }
  html = html
    .replace(/<p>\s*(?:&nbsp;|\u00a0)?\s*<\/p>/gi, "")
    .replace(/<div>\s*<\/div>/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return html;
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

const response = await fetch(`${BASE}?per_page=100&_embed=wp:featuredmedia,wp:term`, {
  headers: { "User-Agent": "Mozilla/5.0 Soundville blog sync" },
});
if (!response.ok) throw new Error(`WP posts API returned ${response.status}`);
const raw = await response.json();

const posts = raw.map((post) => {
  const emb = post._embedded || {};
  const media = Array.isArray(emb["wp:featuredmedia"]) ? emb["wp:featuredmedia"][0] : null;
  const image = media?.source_url || "";
  const imageAlt = decode(media?.alt_text || stripTags(post.title?.rendered || ""));
  const terms = (emb["wp:term"] || [])
    .flat()
    .filter((term) => term && term.taxonomy === "category")
    .map((term) => ({
      id: term.id,
      name: decode(term.name),
      slug: term.slug,
      path: (term.link || `/category/${term.slug}/`).replace(/^https?:\/\/(?:www\.)?soundville\.in/i, ""),
    }));
  const tags = (emb["wp:term"] || [])
    .flat()
    .filter((term) => term && term.taxonomy === "post_tag")
    .map((term) => ({
      id: term.id,
      name: decode(term.name),
      slug: term.slug,
      path: (term.link || `/tag/${term.slug}/`).replace(/^https?:\/\/(?:www\.)?soundville\.in/i, ""),
    }));
  const yoast = post.yoast_head_json || {};
  const title = stripTags(post.title?.rendered || "");
  const excerpt = stripTags(post.excerpt?.rendered || "").replace(/\[\s*…\s*\]$/, "…");
  return {
    id: String(post.id),
    slug: post.slug,
    path: `/${post.slug}/`,
    permalink: post.link,
    title,
    seoTitle: decode(yoast.title || `${title} - soundville`),
    seoDescription: decode(yoast.description || ""),
    date: formatDate(post.modified || post.date),
    publishedDate: formatDate(post.date),
    isoDate: post.date,
    modifiedDate: post.modified,
    author: "admin",
    status: "published",
    categories: terms,
    tags,
    image,
    imageAlt,
    excerpt,
    content: cleanHtml(post.content?.rendered || "").replace(/<(\/?)h1(\s|>)/gi, "<$1h2$2"),
  };
});

await mkdir(new URL("../src/", import.meta.url), { recursive: true });
await writeFile(new URL("../src/posts.json", import.meta.url), JSON.stringify(posts));
console.log(`Synced ${posts.length} Soundville blog posts.`);
