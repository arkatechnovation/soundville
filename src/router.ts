import { useEffect, useMemo, useState } from "react";
import {
  brandNameToSlug,
  brandSlugToName,
  buildProductCategoryMap,
  groupPaths,
  initialProducts,
  parentCategoryMeta,
  resolveBrandName,
  stripHtml,
  type Product,
  type ProductGroup,
} from "./catalog";
import {
  SITE_URL,
  buildBlogCategories,
  buildBlogTags,
  initialPosts,
  initialSeo,
  initialServices,
  type BlogPost,
  type SeoEntry,
  type ServicePageRecord,
} from "./data";

export type AdminSection = "dashboard" | "blogs" | "products" | "services" | "contacts" | "seo";

export type Route =
  | { name: "home" }
  | { name: "about" }
  | { name: "services" }
  | { name: "contact" }
  | { name: "policy"; kind: "privacy"; path: string }
  | { name: "shop"; query: string; page: number; categorySlug?: string }
  | { name: "product"; slug: string }
  | { name: "blog"; page: number; categoryPath?: string; tagSlug?: string; author?: string }
  | { name: "service"; slug: string }
  | { name: "article"; slug: string }
  | { name: "admin-login" }
  | { name: "admin"; section: AdminSection }
  | { name: "missing"; path: string };

export type RouteContext = {
  products: Product[];
  posts: BlogPost[];
  services: ServicePageRecord[];
};

const defaultContext: RouteContext = {
  products: initialProducts,
  posts: initialPosts,
  services: initialServices,
};

export function ensureTrailingSlash(pathname: string): string {
  const clean = ("/" + pathname.replace(/^\/+/, "")).replace(/\/{2,}/g, "/");
  return clean.endsWith("/") ? clean : `${clean}/`;
}

export function splitUrl(raw: string): { path: string; query: string; hash: string } {
  let value = (raw || "/").trim();
  value = value.replace(/^https?:\/\/(?:www\.)?soundville\.in/i, "");
  if (value.startsWith("#/")) value = value.slice(1);
  if (!value || value.startsWith("?")) value = `/${value}`;
  const hashIdx = value.indexOf("#");
  const hash = hashIdx >= 0 ? value.slice(hashIdx) : "";
  const withoutHash = hashIdx >= 0 ? value.slice(0, hashIdx) : value;
  const qIdx = withoutHash.indexOf("?");
  const query = qIdx >= 0 ? withoutHash.slice(qIdx + 1) : "";
  const pathRaw = qIdx >= 0 ? withoutHash.slice(0, qIdx) : withoutHash;
  return { path: ensureTrailingSlash(pathRaw || "/"), query, hash };
}

export function formatUrl(path: string, query = "", hash = ""): string {
  const p = ensureTrailingSlash(path);
  return `${p}${query ? `?${query}` : ""}${hash}`;
}

const legacyPathMap: Record<string, string> = {
  "/about/": "/about-us/",
  "/contact/": "/contact-us/",
  "/services/": "/our-services/",
  "/blogs/": "/blog/",
  "/home-cinema/": "/best-home-cinema-in-india/",
  "/home-theatre-service-provider/": "/home-theatre-service-provider-in-noida/",
  "/collection/": "/shop/",
  "/collection/speakers/": "/product-category/speakers/",
  "/collection/amplifiers/": "/product-category/amplifiers/",
  "/collection/accessories/": "/product-category/accessories/",
  "/brands/": "/shop/#brands",
  "/studio-notes/": "/privacy-policy/",
  // Removed e-commerce routes redirect cleanly to solution/catalogue pages
  "/cart/": "/shop/",
  "/wishlist/": "/shop/",
  "/checkout/": "/contact-us/",
  "/my-account/": "/admin/login/",
  "/refund_returns/": "/contact-us/",
  "/delivery-return-2/": "/contact-us/",
  "/compare/": "/shop/",
  // Admin / Studio aliases
  "/studio/": "/admin/",
  "/studio/login/": "/admin/login/",
  "/admin/studio/": "/admin/",
  "/admin/studio/login/": "/admin/login/",
  "/admin-login/": "/admin/login/",
  "/login/": "/admin/login/",
  "/wp-admin/": "/admin/login/",
};

export function resolveCanonical(raw: string, ctx: RouteContext = defaultContext): string {
  const { path, query, hash } = splitUrl(raw);
  if (legacyPathMap[path]) {
    const mapped = splitUrl(legacyPathMap[path]);
    return formatUrl(mapped.path, query || mapped.query, hash || mapped.hash);
  }
  if (path.startsWith("/studio/")) {
    return formatUrl(`/admin/${path.slice("/studio/".length)}`, query, hash);
  }
  if (path.startsWith("/admin/studio/")) {
    return formatUrl(`/admin/${path.slice("/admin/studio/".length)}`, query, hash);
  }
  if (path.startsWith("/blog/") && !path.startsWith("/blog/page/")) {
    const slug = path.slice("/blog/".length).replace(/\/$/, "");
    if (ctx.posts.some((p) => p.slug === slug)) return formatUrl(`/${slug}/`, query, hash);
  }
  if ((path === "/shop/" || path.startsWith("/product-category/")) && query) {
    const params = new URLSearchParams(query);
    let changed = false;
    // Strip removed e-commerce query params
    for (const key of ["min_price", "max_price", "add-to-cart"]) {
      if (params.has(key)) {
        params.delete(key);
        changed = true;
      }
    }
    const orderby = params.get("orderby");
    if (orderby === "price" || orderby === "price-desc") {
      params.delete("orderby");
      changed = true;
    }
    const oldBrand = params.get("brand");
    if (oldBrand && !params.has("filter_brand")) {
      const slug = brandNameToSlug[oldBrand] || oldBrand.toLowerCase().replace(/\s+/g, "-");
      if (brandSlugToName[slug]) params.set("filter_brand", slug);
      params.delete("brand");
      changed = true;
    }
    const oldGroup = params.get("group") as ProductGroup | null;
    if (
      path === "/shop/" &&
      oldGroup &&
      groupPaths[oldGroup] &&
      !params.has("filter_brand") &&
      !params.has("filter_color")
    ) {
      params.delete("group");
      return formatUrl(groupPaths[oldGroup], params.toString(), hash);
    }
    if (changed) return formatUrl(path, params.toString(), hash);
  }
  return formatUrl(path, query, hash);
}

const adminSections = new Set<AdminSection>([
  "dashboard",
  "blogs",
  "products",
  "services",
  "contacts",
  "seo",
]);

export function parseRoute(raw: string, ctx: RouteContext = defaultContext): Route {
  const { path, query } = splitUrl(resolveCanonical(raw, ctx));

  if (path === "/admin/login/") return { name: "admin-login" };
  if (path === "/admin/") return { name: "admin", section: "dashboard" };
  if (path.startsWith("/admin/")) {
    const seg = path.slice("/admin/".length).replace(/\/$/, "") as AdminSection;
    if (adminSections.has(seg)) return { name: "admin", section: seg };
    return { name: "admin", section: "dashboard" };
  }

  if (path === "/") return { name: "home" };
  if (path === "/about-us/") return { name: "about" };
  if (path === "/our-services/") return { name: "services" };
  if (path === "/contact-us/") return { name: "contact" };
  if (path === "/privacy-policy/") return { name: "policy", kind: "privacy", path };

  if (path === "/shop/") return { name: "shop", query, page: 1 };
  const shopPage = path.match(/^\/shop\/page\/(\d+)\/$/);
  if (shopPage) return { name: "shop", query, page: Math.max(1, Number(shopPage[1])) };

  if (path.startsWith("/product-category/")) {
    const rest = path.slice("/product-category/".length).replace(/\/$/, "");
    const parts = rest.split("/").filter(Boolean);
    const pageIdx = parts.indexOf("page");
    const page = pageIdx >= 0 && parts[pageIdx + 1] ? Math.max(1, Number(parts[pageIdx + 1])) : 1;
    const slugParts = pageIdx >= 0 ? parts.slice(0, pageIdx) : parts;
    const slug = decodeURIComponent(slugParts[slugParts.length - 1] || "");
    if (slug) return { name: "shop", query, page, categorySlug: slug };
  }

  if (path.startsWith("/product/")) {
    const slug = decodeURIComponent(path.slice("/product/".length).replace(/\/$/, ""));
    return ctx.products.some((p) => p.slug === slug)
      ? { name: "product", slug }
      : { name: "missing", path };
  }

  if (path === "/blog/") return { name: "blog", page: 1 };
  const blogPage = path.match(/^\/blog\/page\/(\d+)\/$/);
  if (blogPage) return { name: "blog", page: Math.max(1, Number(blogPage[1])) };

  if (path.startsWith("/category/")) {
    const pageMatch = path.match(/^(\/category\/.+?\/)page\/(\d+)\/$/);
    const catPath = pageMatch ? pageMatch[1] : path;
    const page = pageMatch ? Math.max(1, Number(pageMatch[2])) : 1;
    const cats = buildBlogCategories(ctx.posts);
    if (cats.some((c) => c.path === catPath)) {
      return { name: "blog", categoryPath: catPath, page };
    }
    const tail = catPath.replace(/\/$/, "").split("/").pop();
    const bySlug = cats.find((c) => c.slug === tail);
    if (bySlug) return { name: "blog", categoryPath: bySlug.path, page };
  }

  if (path.startsWith("/tag/")) {
    const pageMatch = path.match(/^\/tag\/([^/]+)\/page\/(\d+)\/$/);
    const tagSlug = decodeURIComponent(
      pageMatch ? pageMatch[1] : path.slice("/tag/".length).replace(/\/$/, ""),
    );
    const page = pageMatch ? Math.max(1, Number(pageMatch[2])) : 1;
    const tags = buildBlogTags(ctx.posts);
    if (tags.some((t) => t.slug === tagSlug) || initialSeo.some((s) => s.url === `/tag/${tagSlug}/`)) {
      return { name: "blog", tagSlug, page };
    }
  }

  if (path === "/author/admin/") return { name: "blog", author: "admin", page: 1 };

  const svc = ctx.services.find((s) => ensureTrailingSlash(s.path) === path);
  if (svc) return { name: "service", slug: svc.slug };

  const singleSlug = path.slice(1, -1);
  if (singleSlug && !singleSlug.includes("/") && ctx.posts.some((p) => p.slug === singleSlug)) {
    return { name: "article", slug: singleSlug };
  }

  return { name: "missing", path };
}

function detectEnvironment() {
  if (typeof window === "undefined") return { base: "", useHistory: false };
  const { protocol, origin, pathname } = window.location;
  const http = (protocol === "http:" || protocol === "https:") && origin !== "null";
  if (!http) return { base: "", useHistory: false };

  if (pathname.endsWith("/index.html")) {
    return { base: pathname.slice(0, -"/index.html".length), useHistory: true };
  }
  let inFrame = false;
  try {
    inFrame = window.self !== window.top;
  } catch {
    inFrame = true;
  }
  if (inFrame && pathname !== "/" && parseRoute(pathname).name === "missing") {
    // Preserve trailing /admin... or /studio... when hosted under a preview subpath
    const stripped = pathname.replace(/\/(?:admin|studio|admin-login|login)(?:\/.*)?$/i, "");
    return { base: stripped.replace(/\/$/, ""), useHistory: true };
  }
  return { base: "", useHistory: true };
}

const ENV = detectEnvironment();
let historyEnabled = ENV.useHistory;
function canUseHash() {
  if (typeof window === "undefined") return false;
  const p = window.location.protocol;
  return p === "http:" || p === "https:" || p === "file:";
}

export function assetUrl(path: string) {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  return `${ENV.base}${path}`;
}

export function hrefFor(path: string) {
  if (/^(https?:|mailto:|tel:)/i.test(path)) return path;
  if (path.startsWith("#") && !path.startsWith("#/")) return path;
  const canonical = resolveCanonical(path);
  return historyEnabled ? `${ENV.base}${canonical}` : `#${canonical}`;
}

function readWindowUrl(): string {
  if (typeof window === "undefined") return "/";
  const { pathname, search, hash } = window.location;
  if (hash.startsWith("#/")) return resolveCanonical(hash.slice(1));
  if (!historyEnabled) return "/";
  let rel = pathname;
  if (ENV.base && rel.startsWith(ENV.base)) {
    rel = rel.slice(ENV.base.length) || "/";
  }
  if (rel.endsWith("/index.html")) rel = rel.slice(0, -"/index.html".length) || "/";
  return resolveCanonical(`${rel}${search}${hash}`);
}

let currentUrl = readWindowUrl();
let shouldScrollOnNext = true;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== "undefined" && historyEnabled) {
  const desired = `${ENV.base}${currentUrl}`;
  const actual = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (desired !== actual) {
    try {
      window.history.replaceState(null, "", desired);
    } catch {
      historyEnabled = false;
    }
  }
}

export function scrollToHash(hash: string) {
  const id = hash.replace(/^#/, "");
  if (!id) return;
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function go(raw: string, options: { replace?: boolean; scroll?: boolean } = {}) {
  if (raw.startsWith("#") && !raw.startsWith("#/")) {
    scrollToHash(raw);
    return;
  }
  const next = resolveCanonical(raw);
  const { path: prevPath, query: prevQuery } = splitUrl(currentUrl);
  const { path: nextPath, query: nextQuery, hash: nextHash } = splitUrl(next);
  const sameRoute = prevPath === nextPath && prevQuery === nextQuery;

  shouldScrollOnNext = options.scroll !== false;
  currentUrl = next;

  if (typeof window !== "undefined") {
    if (historyEnabled) {
      try {
        const target = `${ENV.base}${next}`;
        if (options.replace || sameRoute) window.history.replaceState(null, "", target);
        else window.history.pushState(null, "", target);
      } catch {
        historyEnabled = false;
        if (canUseHash()) {
          try {
            window.location.hash = `#${next}`;
          } catch {
            // keep in-memory navigation
          }
        }
      }
    } else if (canUseHash()) {
      // Avoid window.location.replace() in sandboxed/srcdoc iframes where it can reload or fail
      try {
        window.location.hash = `#${next}`;
      } catch {
        // keep in-memory navigation
      }
    }
  }

  if (sameRoute) {
    if (nextHash) scrollToHash(nextHash);
    else if (options.scroll !== false) window.scrollTo({ top: 0, behavior: "smooth" });
  }
  notify();
}

export function useUrl() {
  const [url, setUrl] = useState(currentUrl);
  useEffect(() => {
    const sync = () => setUrl(currentUrl);
    const onBrowserNav = () => {
      if (!historyEnabled && !canUseHash()) return;
      const next = readWindowUrl();
      if (next !== currentUrl) {
        shouldScrollOnNext = true;
        currentUrl = next;
        notify();
      }
    };
    listeners.add(sync);
    window.addEventListener("popstate", onBrowserNav);
    window.addEventListener("hashchange", onBrowserNav);
    return () => {
      listeners.delete(sync);
      window.removeEventListener("popstate", onBrowserNav);
      window.removeEventListener("hashchange", onBrowserNav);
    };
  }, []);
  return url;
}

export function useRoute(ctx: RouteContext = defaultContext) {
  const url = useUrl();
  const { path, query } = splitUrl(url);
  return useMemo(
    () => parseRoute(formatUrl(path, query), ctx),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [path, query, ctx.products, ctx.posts, ctx.services],
  );
}

export function useRouteSeoAndScroll(
  route: Route,
  ctx: RouteContext,
  getSeoForUrl: (path: string, query?: string) => SeoEntry | undefined,
) {
  const url = useUrl();

  useEffect(() => {
    const { path, query } = splitUrl(url);
    const isAdmin = route.name === "admin" || route.name === "admin-login";

    const setOrRemoveMeta = (sel: string, attr: string, name: string, content: string) => {
      let el = document.head.querySelector(sel);
      if (!content) {
        if (el) el.remove();
        return;
      }
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, name);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    if (isAdmin) {
      document.title =
        route.name === "admin-login" ? "Admin Login | Soundville" : "Admin Panel | Soundville";
      setOrRemoveMeta('meta[name="robots"]', "name", "robots", "noindex, nofollow");
      setOrRemoveMeta('meta[name="description"]', "name", "description", "");
      setOrRemoveMeta('meta[name="keywords"]', "name", "keywords", "");
      return;
    }

    const entry = getSeoForUrl(path, query);

    let fallbackTitle = "Soundville | Home Theatre & Home Theatre System | Home Cinema";
    let fallbackDesc = "";
    let fallbackCanonical = `${SITE_URL}${path}`;
    let fallbackOgDesc = "";
    let fallbackOgImage = "";

    if (route.name === "service") {
      const svc = ctx.services.find((s) => s.slug === route.slug);
      if (svc) {
        fallbackTitle = `${svc.title} | Soundville`;
        fallbackDesc = svc.summary.slice(0, 160);
        fallbackOgImage = svc.heroImage;
      }
    } else if (route.name === "article") {
      const post = ctx.posts.find((p) => p.slug === route.slug);
      if (post) {
        fallbackTitle = post.seoTitle || `${post.title} - soundville`;
        fallbackDesc = post.seoDescription || "";
        fallbackOgDesc = post.excerpt;
        fallbackOgImage = post.image;
      }
    } else if (route.name === "product") {
      const prod = ctx.products.find((p) => p.slug === route.slug);
      if (prod) {
        fallbackTitle = `${prod.name} - soundville`;
        fallbackOgDesc = stripHtml(prod.shortDescription).slice(0, 200);
        fallbackOgImage = prod.images[0]?.src || "";
      }
    } else if (route.name === "shop") {
      if (route.categorySlug) {
        const cat = buildProductCategoryMap(ctx.products).get(route.categorySlug);
        const parent = parentCategoryMeta[route.categorySlug];
        const label = cat?.name || parent?.name || route.categorySlug.replace(/-/g, " ");
        fallbackTitle = `${label} Archives - soundville`;
      } else if (route.query) {
        const brandSlug = new URLSearchParams(route.query).get("filter_brand") || "";
        const brandName = resolveBrandName(brandSlug, ctx.products);
        if (brandName) fallbackTitle = `${brandName} | Soundville`;
        fallbackCanonical = `${SITE_URL}/shop/`;
      }
    } else if (route.name === "blog" && route.page > 1) {
      fallbackTitle = `Soundville Blog - Page ${route.page} | Soundville`;
    } else if (route.name === "policy") {
      fallbackTitle = "Privacy Policy - soundville";
      fallbackDesc = "Privacy policy and consultation information for Soundville, Noida.";
    } else if (route.name === "missing") {
      fallbackTitle = "Page not found - soundville";
    }

    // For /shop/?filter_brand=... without an exact query SEO override, keep brand title if user didn't edit
    const hasExactQueryEntry = Boolean(query && entry && entry.url.includes("?"));
    const title =
      route.name === "shop" && query && !hasExactQueryEntry && new URLSearchParams(query).has("filter_brand")
        ? fallbackTitle
        : entry?.metaTitle || fallbackTitle;
    const description = entry ? entry.metaDescription : fallbackDesc;
    const keywords = entry?.metaKeywords || "";
    const canonical = entry?.canonical || fallbackCanonical;
    const robots =
      route.name === "missing" ? "noindex, follow" : entry?.robots || "index, follow";
    const ogTitle = entry?.ogTitle || title;
    const ogDescription = entry?.ogDescription || description || fallbackOgDesc;
    const rawOgImage = entry?.ogImage || fallbackOgImage;
    const ogImage = rawOgImage && !rawOgImage.startsWith("data:") ? rawOgImage : "";

    document.title = title;
    setOrRemoveMeta('meta[name="description"]', "name", "description", description);
    setOrRemoveMeta('meta[name="keywords"]', "name", "keywords", keywords);
    setOrRemoveMeta('meta[name="robots"]', "name", "robots", robots);
    setOrRemoveMeta('meta[property="og:title"]', "property", "og:title", ogTitle);
    setOrRemoveMeta('meta[property="og:description"]', "property", "og:description", ogDescription);
    setOrRemoveMeta('meta[property="og:url"]', "property", "og:url", canonical);
    setOrRemoveMeta('meta[property="og:image"]', "property", "og:image", ogImage);

    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = canonical;
  }, [url, route, ctx.products, ctx.posts, ctx.services, getSeoForUrl]);

  useEffect(() => {
    const { hash } = splitUrl(url);
    if (hash) {
      const id = window.setTimeout(() => scrollToHash(hash), 80);
      return () => window.clearTimeout(id);
    }
    if (shouldScrollOnNext) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
    shouldScrollOnNext = true;
    return undefined;
  }, [url]);
}
