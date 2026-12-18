import rawProducts from "./products.json";
import { slugify } from "./utils/html";

export type ProductGroup = "speakers" | "amplifiers" | "sources" | "accessories";

export type ProductCategory = { id?: number; name: string; slug: string };
export type ProductAttribute = { name: string; options: string[] };
export type ProductImage = {
  id?: number;
  src: string;
  thumbnail: string;
  alt: string;
  name: string;
};

/**
 * Solution-website product model (no price, cart, wishlist, stock, or rating fields).
 */
export type Product = {
  id: string;
  name: string;
  slug: string;
  permalink: string;
  group: ProductGroup;
  brand: string;
  colors: string[];
  categories: ProductCategory[];
  attributes: ProductAttribute[];
  featured: boolean;
  status: "published" | "draft";
  shortDescription: string;
  description: string;
  images: ProductImage[];
};

export const initialProducts = rawProducts as Product[];
export const initialProductsBySlug = new Map(initialProducts.map((p) => [p.slug, p]));

/** Exact `filter_brand` slug mapping from https://www.soundville.in/shop/ */
export const brandNameToSlug: Record<string, string> = {
  "B&W": "bw",
  DENON: "denon",
  "FYNE AUDIO": "fyne-audio",
  "MARTIN LOGAN": "martin-logan",
  SVS: "svs",
  TOTEM: "totem",
};

export const brandSlugToName: Record<string, string> = Object.fromEntries(
  Object.entries(brandNameToSlug).map(([name, slug]) => [slug, name]),
);

export function getBrandSlug(brand: string) {
  return brandNameToSlug[brand] || slugify(brand);
}

export function resolveBrandName(slug: string, list: Product[] = initialProducts) {
  if (!slug) return "";
  if (brandSlugToName[slug]) return brandSlugToName[slug];
  const match = list.find((p) => getBrandSlug(p.brand) === slug.toLowerCase());
  return match?.brand || "";
}

/** Exact `filter_color` slug mapping from https://www.soundville.in/shop/ */
export function colorToSlug(color: string) {
  return color.trim().toLowerCase().replace(/\s+/g, "-");
}

export function resolveColorName(slug: string, list: Product[] = initialProducts) {
  if (!slug) return "";
  const target = slug.toLowerCase();
  for (const p of list) {
    for (const c of p.colors) {
      if (colorToSlug(c) === target) return c;
    }
  }
  return "";
}

export function buildProductCategoryMap(list: Product[]) {
  const map = new Map<string, ProductCategory & { count: number; path: string }>();
  for (const product of list) {
    for (const category of product.categories) {
      const existing = map.get(category.slug);
      if (existing) existing.count += 1;
      else {
        map.set(category.slug, {
          ...category,
          count: 1,
          path: `/product-category/${category.slug}/`,
        });
      }
    }
  }
  return map;
}

export function getProductBrands(list: Product[]) {
  return Array.from(new Set(list.map((p) => p.brand).filter(Boolean))).sort();
}

export function getProductColors(list: Product[]) {
  return Array.from(new Set(list.flatMap((p) => p.colors).filter(Boolean))).sort();
}

export const parentCategoryMeta: Record<
  string,
  { name: string; group?: ProductGroup; categorySlugs?: string[] }
> = {
  speakers: { name: "Speakers", group: "speakers" },
  "audio-component": { name: "Audio Component", group: "sources" },
  "av-receivers": {
    name: "AV Receivers",
    categorySlugs: ["x-series-av-receivers", "s-series-av-receivers"],
  },
  "integrated-amplifiers": { name: "Integrated Amplifiers", categorySlugs: ["amplifiers"] },
  cables: {
    name: "Cables",
    categorySlugs: [
      "ultra-speaker-cables",
      "xlr-cables",
      "optical-cables",
      "hdmi-cables",
      "rca-audio-cables",
    ],
  },
  turntables: { name: "Turntables", categorySlugs: ["turntables-cartridges"] },
  "cd-players": { name: "CD Players", categorySlugs: ["cd-sacd-players"] },
  "in-wall-speakers": { name: "In-Wall Speakers", categorySlugs: ["in-wall-flexible-series"] },
  "in-ceiling-atmos-speakers": {
    name: "In-Ceiling/Atmos Speakers",
    categorySlugs: ["in-ceiling-flexible-series"],
  },
  "subwoofers-speakers": { name: "Subwoofers", categorySlugs: ["subwoofers", "sub-woofers"] },
  "centre-speakers": {
    name: "Centre Speakers",
    categorySlugs: ["electrostatic-center-channel-speakers"],
  },
  "wireless-multi-room-speaker": {
    name: "Wireless Multi Room Speaker",
    categorySlugs: ["heos-components"],
  },
};

export const groupLabels: Record<ProductGroup, string> = {
  speakers: "Speakers",
  amplifiers: "Amplifiers & AV Receivers",
  sources: "Sources & Systems",
  accessories: "Accessories & Cables",
};

export const groupPaths: Record<ProductGroup, string> = {
  speakers: "/product-category/speakers/",
  amplifiers: "/product-category/amplifiers/",
  sources: "/product-category/audio-component/",
  accessories: "/product-category/accessories/",
};

export function stripHtml(html: string) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;|&#038;/g, "&")
    .replace(/&#8217;/g, "’")
    .replace(/&#8211;/g, "–")
    .replace(/&#8212;/g, "—")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

export function categoryName(product: Product) {
  return product.categories[0]?.name || groupLabels[product.group];
}

export function categoryPath(product: Product) {
  const first = product.categories[0];
  return first ? `/product-category/${first.slug}/` : groupPaths[product.group];
}

export function brandPath(brand: string) {
  const slug = getBrandSlug(brand);
  return slug ? `/shop/?filter_brand=${slug}` : "/shop/";
}
