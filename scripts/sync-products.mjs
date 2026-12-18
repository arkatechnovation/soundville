import { mkdir, writeFile } from "node:fs/promises";

const BASE = "https://www.soundville.in/wp-json/wc/store/v1/products";
const accessoryCategories = new Set([
  "Ultra Speaker Cables",
  "XLR Cables",
  "Optical Cables",
  "HDMI Cables",
  "RCA Audio Cables",
]);
const sourceCategories = new Set(["CD/SACD Players", "Turntables & Cartridges", "HEOS Components", "Mini Systems"]);
const amplifierCategories = new Set(["Amplifiers", "X Series AV Receivers", "S Series AV Receivers"]);
const overrides = {
  "soundpath-tri-band-wireless-audio-adapter": "accessories",
  "soundpath-wireless-audio-adapter-2": "accessories",
  "svs-soundpath-subwoofer-isolation-system-2": "accessories",
  "svs-soundpath-subwoofer-isolation-system": "accessories",
  fs8: "accessories",
  "avs-3": "accessories",
  "avr-x8500h-hdmi-8k-upgrade": "accessories",
  "heos-drive-hs2": "amplifiers",
  "sc-m41": "speakers",
};

function decode(value = "") {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&#038;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#8217;", "’")
    .replaceAll("&#8211;", "–")
    .replaceAll("&nbsp;", " ");
}

function cleanHtml(value = "") {
  return value
    .replace(/<(script|style|iframe|object|form)[\s\S]*?<\/\1>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*')/gi, "")
    .replace(/\s(href|src)\s*=\s*("|')javascript:[\s\S]*?\2/gi, "")
    .trim();
}

function groupFor(product, categories) {
  if (overrides[product.slug]) return overrides[product.slug];
  if (categories.some((name) => accessoryCategories.has(name))) return "accessories";
  if (categories.some((name) => amplifierCategories.has(name))) return "amplifiers";
  if (categories.some((name) => sourceCategories.has(name))) return "sources";
  return "speakers";
}

async function fetchPage(page) {
  const response = await fetch(`${BASE}?per_page=100&page=${page}`, {
    headers: { "User-Agent": "Mozilla/5.0 Soundville catalogue sync" },
  });
  if (!response.ok) throw new Error(`Soundville product API returned ${response.status}`);
  return { items: await response.json(), total: Number(response.headers.get("x-wp-total") || 0) };
}

const first = await fetchPage(1);
const pages = Math.ceil(first.total / 100);
const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => fetchPage(i + 2)));
const source = [...first.items, ...rest.flatMap((page) => page.items)];

// WooCommerce Store API omits the default/hidden Accessories category (id 108); pull it from WP REST
let accessoryIds = new Set();
try {
  const accRes = await fetch("https://www.soundville.in/wp-json/wp/v2/product?product_cat=108&per_page=100&_fields=id", {
    headers: { "User-Agent": "Mozilla/5.0 Soundville catalogue sync" },
  });
  if (accRes.ok) {
    const accList = await accRes.json();
    accessoryIds = new Set(accList.map((item) => item.id));
  }
} catch {
  // fallback ignored if offline
}

const products = source.map((product) => {
  const categories = product.categories.map((category) => ({
    id: category.id,
    name: decode(category.name),
    slug: category.slug,
  }));
  if (accessoryIds.has(product.id) && !categories.some((c) => c.slug === "accessories")) {
    categories.push({ id: 108, name: "Accessories", slug: "accessories" });
  }
  const attributes = product.attributes.map((attribute) => ({
    name: decode(attribute.name),
    options: attribute.terms.map((term) => decode(term.name)),
  }));
  const brand = attributes.find((attribute) => attribute.name === "Brand")?.options[0] || "Soundville";
  const colors = attributes.find((attribute) => attribute.name === "Color")?.options || [];
  const featuredSlugs = new Set([
    "f1-8s",
    "603-s3",
    "avc-a1h",
    "renaissance-esl-15a",
    "pma-1700ne",
    "balancedforce-212",
    "dp-3000ne",
    "f704",
    "neolith",
    "kin-solo",
    "mt-50",
    "svs-soundpath-ultra-speaker-cable",
  ]);
  return {
    id: String(product.id),
    name: decode(product.name),
    slug: product.slug,
    permalink: product.permalink,
    group: groupFor(product, categories.map((category) => category.name)),
    brand,
    colors,
    categories,
    attributes,
    featured: featuredSlugs.has(product.slug),
    status: "published",
    shortDescription: cleanHtml(product.short_description).replace(/<(\/?)h1(\s|>)/gi, "<$1h2$2"),
    description: cleanHtml(product.description).replace(/<(\/?)h1(\s|>)/gi, "<$1h2$2"),
    images: product.images.map((image) => ({
      id: image.id,
      src: image.src,
      thumbnail: image.thumbnail,
      alt: image.alt || "",
      name: image.name || "",
    })),
  };
});

await mkdir(new URL("../src/", import.meta.url), { recursive: true });
await writeFile(new URL("../src/products.json", import.meta.url), `${JSON.stringify(products, null, 2)}\n`);
console.log(`Synced ${products.length} Soundville products and ${products.reduce((sum, p) => sum + p.images.length, 0)} original images.`);
