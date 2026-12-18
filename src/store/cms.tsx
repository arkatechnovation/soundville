import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { initialProducts, type Product } from "../catalog";
import {
  SITE_URL,
  defaultContactInfo,
  initialPosts,
  initialSeo,
  initialServices,
  type AdminUser,
  type BlogPost,
  type ContactEnquiry,
  type ContactInfo,
  type SeoEntry,
  type ServicePageRecord,
} from "../data";
import {
  dateInputToIso,
  formatBlogDate,
  normalizeSeoUrl,
  sanitizeRichHtml,
  slugify,
  todayDateInput,
} from "../utils/html";
import {
  idbDelete,
  idbGet,
  idbSet,
  isDataImageUrl,
  optimizeImageToDataUrl,
  validateImageFile,
} from "../utils/imageUpload";

const API_BASE = (
  (typeof import.meta !== "undefined" &&
    (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_API_URL) ||
  ""
).replace(/\/$/, "");
const TOKEN_KEY = "sv_admin_token";
const LOCAL_USER_KEY = "sv_admin_local_user";
const LOCAL_PASS_KEY = "sv_admin_local_pw";
const DELTA_PREFIX = "sv_cms_delta_v1_";
const CONTACTS_KEY = "sv_cms_contacts_v1";
const SETTINGS_KEY = "sv_cms_settings_v1";

export const DEFAULT_ADMIN_EMAIL = "admin@soundville.in";
export const DEFAULT_ADMIN_PASSWORD = "Soundville@2026";
const TEMP_ADMIN_IDENTIFIERS = new Set([
  "admin@soundville.in",
  "admin",
  "studio",
  "studio@soundville.in",
]);
const TEMP_ADMIN_PASSWORDS = new Set(["Soundville@2026", "admin123", "studio"]);

type Delta<T> = {
  upserts: Record<string, T>;
  deleted: string[];
};

// In-memory mirror so auth & edits keep working even when localStorage is blocked in sandboxed iframes
const memoryStorage = new Map<string, string>();

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw !== null) return JSON.parse(raw) as T;
  } catch {
    // fall through to memoryStorage
  }
  const mem = memoryStorage.get(key);
  if (mem !== undefined) {
    try {
      return JSON.parse(mem) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function writeStorage(key: string, value: unknown): boolean {
  const serialized = JSON.stringify(value);
  memoryStorage.set(key, serialized);
  if (typeof window === "undefined") return true;
  try {
    window.localStorage.setItem(key, serialized);
    return true;
  } catch {
    // QuotaExceededError or SecurityError — caller also mirrors deltas to IndexedDB
    return false;
  }
}

function applyDelta<T extends { id: string }>(seed: T[], delta: Delta<T>): T[] {
  const deleted = new Set(delta.deleted || []);
  const upserts = delta.upserts || {};
  const seen = new Set<string>();
  const result: T[] = [];
  // New records appear first
  for (const [id, item] of Object.entries(upserts)) {
    if (!deleted.has(id) && !seed.some((s) => s.id === id)) {
      result.push(item);
      seen.add(id);
    }
  }
  for (const item of seed) {
    if (deleted.has(item.id) || seen.has(item.id)) continue;
    result.push(upserts[item.id] ?? item);
  }
  return result;
}

const RESERVED_SLUGS = new Set([
  "about-us",
  "our-services",
  "contact-us",
  "shop",
  "blog",
  "product",
  "product-category",
  "category",
  "tag",
  "author",
  "admin",
  "admin-login",
  "studio",
  "login",
  "wp-admin",
  "uploads",
  "api",
  "privacy-policy",
]);

export type CmsMode = "checking" | "api" | "local";

export type BlogInput = Omit<
  BlogPost,
  "id" | "path" | "permalink" | "date" | "publishedDate" | "publishedAt" | "isoDate" | "modifiedDate"
> & { metaKeywords?: string; publishDate?: string };

export type ProductInput = Omit<Product, "id" | "permalink">;

export type ServiceInput = Omit<ServicePageRecord, "id" | "path">;

export type ContactInput = {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  city?: string;
  message?: string;
  source?: string;
  status?: ContactEnquiry["status"];
  adminNotes?: string;
};

export type SeoInput = {
  url: string;
  pageType: SeoEntry["pageType"];
  label?: string;
  metaTitle: string;
  metaDescription: string;
  canonical: string;
  metaKeywords: string;
  robots?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
};

type CmsContextValue = {
  mode: CmsMode;
  dbName: string;
  recheckApi: () => Promise<void>;
  user: AdminUser | null;
  authReady: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginTemporary: () => Promise<void>;
  logout: () => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  uploadImage: (file: File) => Promise<string>;

  // Data (all = includes drafts for admin; published* = public site)
  posts: BlogPost[];
  publishedPosts: BlogPost[];
  products: Product[];
  publishedProducts: Product[];
  services: ServicePageRecord[];
  publishedServices: ServicePageRecord[];
  navServices: ServicePageRecord[];
  contacts: ContactEnquiry[];
  contactInfo: ContactInfo;
  seo: SeoEntry[];
  getSeoForUrl: (path: string, query?: string) => SeoEntry | undefined;

  // Blog CRUD
  createBlog: (input: BlogInput) => Promise<BlogPost>;
  updateBlog: (id: string, input: Partial<BlogInput>) => Promise<BlogPost>;
  deleteBlog: (id: string) => Promise<void>;

  // Product CRUD
  createProduct: (input: ProductInput) => Promise<Product>;
  updateProduct: (id: string, input: Partial<ProductInput>) => Promise<Product>;
  deleteProduct: (id: string) => Promise<void>;

  // Service Pages CRUD
  createService: (input: ServiceInput) => Promise<ServicePageRecord>;
  updateService: (id: string, input: Partial<ServiceInput>) => Promise<ServicePageRecord>;
  deleteService: (id: string) => Promise<void>;
  restoreService: (id: string) => Promise<ServicePageRecord>;

  // Contact Us CRUD + Settings
  submitEnquiry: (input: ContactInput) => Promise<ContactEnquiry>;
  createContact: (input: ContactInput) => Promise<ContactEnquiry>;
  updateContact: (id: string, input: Partial<ContactInput>) => Promise<ContactEnquiry>;
  deleteContact: (id: string) => Promise<void>;
  updateContactInfo: (input: ContactInfo) => Promise<ContactInfo>;

  // Global SEO CRUD
  createSeo: (input: SeoInput) => Promise<SeoEntry>;
  upsertSeo: (input: SeoInput) => Promise<SeoEntry>;
  updateSeo: (id: string, input: Partial<SeoInput>) => Promise<SeoEntry>;
  deleteSeo: (id: string) => Promise<void>;
  bulkFillKeywordsFromTags: () => Promise<number>;

  resetLocalChanges: () => void;
};

const CmsContext = createContext<CmsContextValue | null>(null);

export function useCms() {
  const ctx = useContext(CmsContext);
  if (!ctx) throw new Error("useCms must be used within CmsProvider");
  return ctx;
}

const emptyDelta = <T,>(): Delta<T> => ({ upserts: {}, deleted: [] });

export function CmsProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<CmsMode>("local");
  const [dbName, setDbName] = useState("soundville");
  const [token, setToken] = useState<string>(() => readStorage(TOKEN_KEY, ""));
  const [user, setUser] = useState<AdminUser | null>(() => readStorage<AdminUser | null>(LOCAL_USER_KEY, null));
  const [authReady, setAuthReady] = useState(false);
  const authVersionRef = useRef(0);
  const deltaTouchedRef = useRef(false);

  // Local delta states (used when MongoDB API is not reachable)
  const [postDelta, setPostDelta] = useState<Delta<BlogPost>>(() =>
    readStorage(`${DELTA_PREFIX}posts`, emptyDelta()),
  );
  const [productDelta, setProductDelta] = useState<Delta<Product>>(() =>
    readStorage(`${DELTA_PREFIX}products`, emptyDelta()),
  );
  const [serviceDelta, setServiceDelta] = useState<Delta<ServicePageRecord>>(() =>
    readStorage(`${DELTA_PREFIX}services`, emptyDelta()),
  );
  const [seoDelta, setSeoDelta] = useState<Delta<SeoEntry>>(() =>
    readStorage(`${DELTA_PREFIX}seo`, emptyDelta()),
  );
  const [localContacts, setLocalContacts] = useState<ContactEnquiry[]>(() =>
    readStorage(CONTACTS_KEY, []),
  );
  const [localSettings, setLocalSettings] = useState<ContactInfo>(() =>
    readStorage(SETTINGS_KEY, defaultContactInfo),
  );

  // API-backed states (used when Express + MongoDB responds healthy)
  const [apiPosts, setApiPosts] = useState<BlogPost[] | null>(null);
  const [apiProducts, setApiProducts] = useState<Product[] | null>(null);
  const [apiServices, setApiServices] = useState<ServicePageRecord[] | null>(null);
  const [apiSeo, setApiSeo] = useState<SeoEntry[] | null>(null);
  const [apiContacts, setApiContacts] = useState<ContactEnquiry[]>([]);
  const [apiSettings, setApiSettings] = useState<ContactInfo | null>(null);

  const apiFetch = useCallback(
    async <T,>(path: string, init: RequestInit = {}, authToken = token): Promise<T> => {
      const headers = new Headers(init.headers || {});
      if (init.body && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
      }
      if (authToken) headers.set("Authorization", `Bearer ${authToken}`);
      const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
      }
      return data as T;
    },
    [token],
  );

  const loadApiCollections = useCallback(
    async (authToken: string) => {
      const [b, p, s, seoList, settings] = await Promise.all([
        apiFetch<BlogPost[]>("/api/blogs", {}, authToken),
        apiFetch<Product[]>("/api/products", {}, authToken),
        apiFetch<ServicePageRecord[]>("/api/services", {}, authToken),
        apiFetch<SeoEntry[]>("/api/seo", {}, authToken),
        apiFetch<ContactInfo>("/api/settings/contact", {}, authToken),
      ]);
      setApiPosts(b);
      setApiProducts(p);
      setApiServices(s);
      setApiSeo(seoList);
      setApiSettings({ ...defaultContactInfo, ...settings });
      if (authToken) {
        try {
          const c = await apiFetch<ContactEnquiry[]>("/api/contacts", {}, authToken);
          setApiContacts(c);
        } catch {
          setApiContacts([]);
        }
      }
    },
    [apiFetch],
  );

  const recheckApi = useCallback(async () => {
    if (typeof window === "undefined") return;
    const checkVersion = authVersionRef.current;
    setMode("checking");
    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 2200);
      const res = await fetch(`${API_BASE}/api/health`, {
        signal: ctrl.signal,
        headers: { Accept: "application/json" },
      });
      window.clearTimeout(timer);
      const ct = res.headers.get("content-type") || "";
      if (!res.ok || !ct.includes("application/json")) throw new Error("offline");
      const health = (await res.json()) as {
        ok?: boolean;
        service?: string;
        database?: { connected?: boolean; name?: string };
      };
      if (!health.ok || health.service !== "soundville-cms-api" || !health.database?.connected) {
        throw new Error("db-disconnected");
      }
      // If the user already signed in/out while the health check was running, don't overwrite their session
      if (authVersionRef.current !== checkVersion) return;

      setDbName(health.database.name || "soundville");
      const savedToken = readStorage<string>(TOKEN_KEY, "");
      let validToken = "";
      if (savedToken) {
        try {
          const me = await apiFetch<{ user: AdminUser }>("/api/auth/me", {}, savedToken);
          if (authVersionRef.current !== checkVersion) return;
          setUser(me.user);
          validToken = savedToken;
        } catch {
          if (authVersionRef.current !== checkVersion) return;
          setToken("");
          writeStorage(TOKEN_KEY, "");
          setUser(null);
        }
      } else {
        setUser(null);
      }
      await loadApiCollections(validToken);
      if (authVersionRef.current !== checkVersion) return;
      setMode("api");
    } catch {
      if (authVersionRef.current !== checkVersion) return;
      setMode("local");
      setUser((prev) => prev ?? readStorage<AdminUser | null>(LOCAL_USER_KEY, null));
    } finally {
      setAuthReady(true);
    }
  }, [apiFetch, loadApiCollections]);

  useEffect(() => {
    void recheckApi();
    // Hydrate larger local-preview deltas (e.g. uploaded images) from IndexedDB
    let cancelled = false;
    void (async () => {
      const [p, pr, sv, se] = await Promise.all([
        idbGet<Delta<BlogPost>>(`${DELTA_PREFIX}posts`),
        idbGet<Delta<Product>>(`${DELTA_PREFIX}products`),
        idbGet<Delta<ServicePageRecord>>(`${DELTA_PREFIX}services`),
        idbGet<Delta<SeoEntry>>(`${DELTA_PREFIX}seo`),
      ]);
      if (cancelled || deltaTouchedRef.current) return;
      if (p && (Object.keys(p.upserts || {}).length || p.deleted?.length)) setPostDelta(p);
      if (pr && (Object.keys(pr.upserts || {}).length || pr.deleted?.length)) setProductDelta(pr);
      if (sv && (Object.keys(sv.upserts || {}).length || sv.deleted?.length)) setServiceDelta(sv);
      if (se && (Object.keys(se.upserts || {}).length || se.deleted?.length)) setSeoDelta(se);
    })();
    return () => {
      cancelled = true;
    };
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist local deltas to localStorage (fast sync) + IndexedDB (handles large uploaded images)
  const savePostDelta = (next: Delta<BlogPost>) => {
    deltaTouchedRef.current = true;
    setPostDelta(next);
    writeStorage(`${DELTA_PREFIX}posts`, next);
    void idbSet(`${DELTA_PREFIX}posts`, next);
  };
  const saveProductDelta = (next: Delta<Product>) => {
    deltaTouchedRef.current = true;
    setProductDelta(next);
    writeStorage(`${DELTA_PREFIX}products`, next);
    void idbSet(`${DELTA_PREFIX}products`, next);
  };
  const saveServiceDelta = (next: Delta<ServicePageRecord>) => {
    deltaTouchedRef.current = true;
    setServiceDelta(next);
    writeStorage(`${DELTA_PREFIX}services`, next);
    void idbSet(`${DELTA_PREFIX}services`, next);
  };
  const saveSeoDelta = (next: Delta<SeoEntry>) => {
    deltaTouchedRef.current = true;
    setSeoDelta(next);
    writeStorage(`${DELTA_PREFIX}seo`, next);
    void idbSet(`${DELTA_PREFIX}seo`, next);
  };

  const posts = useMemo(() => {
    const list = mode === "api" && apiPosts ? apiPosts : applyDelta(initialPosts, postDelta);
    return [...list].sort((a, b) => (b.isoDate || "").localeCompare(a.isoDate || ""));
  }, [mode, apiPosts, postDelta]);

  const products = useMemo(
    () => (mode === "api" && apiProducts ? apiProducts : applyDelta(initialProducts, productDelta)),
    [mode, apiProducts, productDelta],
  );

  const services = useMemo(() => {
    const list =
      mode === "api" && apiServices ? apiServices : applyDelta(initialServices, serviceDelta);
    return [...list].sort((a, b) => a.order - b.order);
  }, [mode, apiServices, serviceDelta]);

  const seo = useMemo(
    () => (mode === "api" && apiSeo ? apiSeo : applyDelta(initialSeo, seoDelta)),
    [mode, apiSeo, seoDelta],
  );

  const contacts = mode === "api" ? apiContacts : localContacts;
  const contactInfo = mode === "api" && apiSettings ? apiSettings : localSettings;

  const publishedPosts = useMemo(() => posts.filter((p) => p.status !== "draft"), [posts]);
  const publishedProducts = useMemo(() => products.filter((p) => p.status !== "draft"), [products]);
  const publishedServices = useMemo(() => services.filter((s) => s.status !== "draft"), [services]);
  const navServices = useMemo(
    () => publishedServices.filter((s) => s.showInNav),
    [publishedServices],
  );

  const seoByUrl = useMemo(() => {
    const map = new Map<string, SeoEntry>();
    for (const entry of seo) {
      map.set(normalizeSeoUrl(entry.url), entry);
    }
    return map;
  }, [seo]);

  const getSeoForUrl = useCallback(
    (path: string, query = "") => {
      if (query) {
        const exact = seoByUrl.get(normalizeSeoUrl(`${path}?${query}`));
        if (exact) return exact;
      }
      return seoByUrl.get(normalizeSeoUrl(path));
    },
    [seoByUrl],
  );

  // --- Auth ---
  const startLocalSession = useCallback((isTemporary: boolean) => {
    authVersionRef.current += 1;
    const localAdmin: AdminUser = {
      id: "local-admin",
      name: "Soundville Admin",
      email: DEFAULT_ADMIN_EMAIL,
      role: "superadmin",
      isTemporary,
    };
    setMode("local");
    setToken("");
    setUser(localAdmin);
    setAuthReady(true);
    writeStorage(LOCAL_USER_KEY, localAdmin);
  }, []);

  const login = useCallback(
    async (emailRaw: string, passwordRaw: string) => {
      const email = emailRaw.trim().toLowerCase();
      const password = passwordRaw;
      const trimmedPw = passwordRaw.trim();
      if (!email || !trimmedPw) {
        throw new Error("Please enter both email/username and password, or use Temporary Login.");
      }
      if (mode === "api") {
        try {
          authVersionRef.current += 1;
          const res = await apiFetch<{ token: string; user: AdminUser }>(
            "/api/auth/login",
            { method: "POST", body: JSON.stringify({ email, password }) },
            "",
          );
          setToken(res.token);
          writeStorage(TOKEN_KEY, res.token);
          setUser(res.user);
          setAuthReady(true);
          await loadApiCollections(res.token);
          return;
        } catch (err) {
          const msg = err instanceof Error ? err.message : "";
          const isAuthRejection = /invalid email or password|required/i.test(msg);
          if (isAuthRejection) throw err;
          // Backend became unreachable or returned 503 — fall back to local preview auth below
        }
      }
      const expectedPw = readStorage<string>(LOCAL_PASS_KEY, DEFAULT_ADMIN_PASSWORD);
      const validId = TEMP_ADMIN_IDENTIFIERS.has(email);
      const matchesSaved = password === expectedPw || trimmedPw === expectedPw;
      const matchesTemp = TEMP_ADMIN_PASSWORDS.has(trimmedPw);
      if (!validId || (!matchesSaved && !matchesTemp)) {
        throw new Error(
          "Invalid email or password. Use admin@soundville.in / Soundville@2026 or click Temporary Login.",
        );
      }
      startLocalSession(!matchesSaved || email !== DEFAULT_ADMIN_EMAIL);
    },
    [mode, apiFetch, loadApiCollections, startLocalSession],
  );

  const loginTemporary = useCallback(async () => {
    if (mode === "api") {
      try {
        authVersionRef.current += 1;
        const res = await apiFetch<{ token: string; user: AdminUser }>(
          "/api/auth/temp-login",
          { method: "POST" },
          "",
        );
        setToken(res.token);
        writeStorage(TOKEN_KEY, res.token);
        setUser({ ...res.user, isTemporary: true });
        setAuthReady(true);
        await loadApiCollections(res.token);
        return;
      } catch {
        // Fall back to local preview temporary session so the user is never locked out
      }
    }
    startLocalSession(true);
  }, [mode, apiFetch, loadApiCollections, startLocalSession]);

  const logout = useCallback(() => {
    authVersionRef.current += 1;
    if (mode === "api" && token) {
      void apiFetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
      void loadApiCollections("");
    }
    setToken("");
    setUser(null);
    setApiContacts([]);
    writeStorage(TOKEN_KEY, "");
    writeStorage(LOCAL_USER_KEY, null);
  }, [mode, token, apiFetch, loadApiCollections]);

  const uploadImage = useCallback(
    async (file: File): Promise<string> => {
      const invalid = validateImageFile(file);
      if (invalid) throw new Error(invalid);
      if (mode === "api" && token) {
        try {
          const form = new FormData();
          form.append("file", file);
          const res = await fetch(`${API_BASE}/api/uploads`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
            body: form,
          });
          const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
          if (res.ok && data.url) {
            return data.url.startsWith("http") ? data.url : `${API_BASE}${data.url}`;
          }
          if (res.status === 400 || res.status === 413) {
            throw new Error(data.error || "Image upload rejected.");
          }
        } catch (err) {
          if (err instanceof Error && /rejected|too large|not a supported|Unsupported/i.test(err.message)) {
            throw err;
          }
          // Fall back to optimized browser data URL if upload endpoint is unavailable
        }
      }
      return optimizeImageToDataUrl(file);
    },
    [mode, token],
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (newPassword.length < 8) {
        throw new Error("New password must be at least 8 characters.");
      }
      if (mode === "api") {
        await apiFetch("/api/auth/change-password", {
          method: "POST",
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        return;
      }
      const expectedPw = readStorage<string>(LOCAL_PASS_KEY, DEFAULT_ADMIN_PASSWORD);
      if (currentPassword !== expectedPw) throw new Error("Current password is incorrect.");
      writeStorage(LOCAL_PASS_KEY, newPassword);
    },
    [mode, apiFetch],
  );

  // --- Global SEO CRUD ---
  const createSeo = useCallback(
    async (input: SeoInput): Promise<SeoEntry> => {
      const url = normalizeSeoUrl(input.url);
      if (mode === "api") {
        const created = await apiFetch<SeoEntry>("/api/seo", {
          method: "POST",
          body: JSON.stringify({ ...input, url }),
        });
        setApiSeo((cur) => [created, ...(cur || [])]);
        return created;
      }
      if (seo.some((e) => normalizeSeoUrl(e.url) === url)) {
        throw new Error(`SEO entry for "${url}" already exists. Edit the existing entry instead.`);
      }
      const entry: SeoEntry = {
        id: `seo-custom-${Date.now()}`,
        url,
        pageType: input.pageType || "custom",
        label: (input.label || url).trim(),
        metaTitle: input.metaTitle.trim(),
        metaDescription: input.metaDescription.trim(),
        canonical: (input.canonical || `${SITE_URL}${url}`).trim(),
        metaKeywords: input.metaKeywords.trim(),
        liveTags: [],
        robots: (input.robots || "index, follow").trim(),
        ogTitle: (input.ogTitle || "").trim(),
        ogDescription: (input.ogDescription || "").trim(),
        ogImage: (input.ogImage || "").trim(),
        scrapedFromLive: false,
        edited: true,
        updatedAt: new Date().toISOString(),
      };
      saveSeoDelta({
        upserts: { ...seoDelta.upserts, [entry.id]: entry },
        deleted: seoDelta.deleted.filter((d) => d !== entry.id),
      });
      return entry;
    },
    [mode, apiFetch, seo, seoDelta],
  );

  const updateSeo = useCallback(
    async (id: string, input: Partial<SeoInput>): Promise<SeoEntry> => {
      if (mode === "api") {
        const updated = await apiFetch<SeoEntry>(`/api/seo/${encodeURIComponent(id)}`, {
          method: "PUT",
          body: JSON.stringify(input),
        });
        setApiSeo((cur) => (cur || []).map((e) => (e.id === id ? updated : e)));
        return updated;
      }
      const existing = seo.find((e) => e.id === id);
      if (!existing) throw new Error("SEO record not found.");
      const nextUrl = input.url !== undefined ? normalizeSeoUrl(input.url) : existing.url;
      if (nextUrl !== existing.url && seo.some((e) => e.id !== id && normalizeSeoUrl(e.url) === nextUrl)) {
        throw new Error(`SEO entry for "${nextUrl}" already exists.`);
      }
      const updated: SeoEntry = {
        ...existing,
        ...input,
        url: nextUrl,
        label: (input.label ?? existing.label).trim(),
        metaTitle: (input.metaTitle ?? existing.metaTitle).trim(),
        metaDescription: (input.metaDescription ?? existing.metaDescription).trim(),
        canonical: (input.canonical ?? existing.canonical).trim(),
        metaKeywords: (input.metaKeywords ?? existing.metaKeywords).trim(),
        robots: (input.robots ?? existing.robots).trim() || "index, follow",
        ogTitle: (input.ogTitle ?? existing.ogTitle).trim(),
        ogDescription: (input.ogDescription ?? existing.ogDescription).trim(),
        ogImage: (input.ogImage ?? existing.ogImage).trim(),
        edited: true,
        updatedAt: new Date().toISOString(),
      };
      saveSeoDelta({
        upserts: { ...seoDelta.upserts, [id]: updated },
        deleted: seoDelta.deleted,
      });
      return updated;
    },
    [mode, apiFetch, seo, seoDelta],
  );

  const upsertSeo = useCallback(
    async (input: SeoInput): Promise<SeoEntry> => {
      const url = normalizeSeoUrl(input.url);
      if (mode === "api") {
        const doc = await apiFetch<SeoEntry>("/api/seo?upsert=true", {
          method: "POST",
          body: JSON.stringify({ ...input, url }),
        });
        setApiSeo((cur) => {
          const list = cur || [];
          return list.some((e) => e.id === doc.id)
            ? list.map((e) => (e.id === doc.id ? doc : e))
            : [doc, ...list];
        });
        return doc;
      }
      const existing = seo.find((e) => normalizeSeoUrl(e.url) === url);
      return existing ? updateSeo(existing.id, { ...input, url }) : createSeo({ ...input, url });
    },
    [mode, apiFetch, seo, createSeo, updateSeo],
  );

  const deleteSeo = useCallback(
    async (id: string) => {
      if (mode === "api") {
        await apiFetch(`/api/seo/${encodeURIComponent(id)}`, { method: "DELETE" });
        setApiSeo((cur) => (cur || []).filter((e) => e.id !== id));
        return;
      }
      const nextUpserts = { ...seoDelta.upserts };
      delete nextUpserts[id];
      const isSeed = initialSeo.some((e) => e.id === id);
      saveSeoDelta({
        upserts: nextUpserts,
        deleted: isSeed ? Array.from(new Set([...seoDelta.deleted, id])) : seoDelta.deleted,
      });
    },
    [mode, apiFetch, seoDelta],
  );

  const bulkFillKeywordsFromTags = useCallback(async (): Promise<number> => {
    if (mode === "api") {
      const res = await apiFetch<{ updated: number; items: SeoEntry[] }>("/api/seo/bulk-fill-tags", {
        method: "POST",
      });
      setApiSeo(res.items);
      return res.updated;
    }
    const nextUpserts = { ...seoDelta.upserts };
    let updated = 0;
    const now = new Date().toISOString();
    for (const entry of seo) {
      if (!entry.metaKeywords.trim() && entry.liveTags?.length) {
        nextUpserts[entry.id] = {
          ...entry,
          metaKeywords: entry.liveTags.join(", "),
          edited: true,
          updatedAt: now,
        };
        updated++;
      }
    }
    if (updated) saveSeoDelta({ upserts: nextUpserts, deleted: seoDelta.deleted });
    return updated;
  }, [mode, apiFetch, seo, seoDelta]);

  // --- Blog CRUD ---
  const createBlog = useCallback(
    async (input: BlogInput): Promise<BlogPost> => {
      const title = input.title.trim();
      const slug = slugify(input.slug || title);
      if (!title || !slug) throw new Error("Title and URL slug are required.");
      if (RESERVED_SLUGS.has(slug)) throw new Error(`Slug "${slug}" is reserved.`);
      if (mode === "api") {
        const created = await apiFetch<BlogPost>("/api/blogs", {
          method: "POST",
          body: JSON.stringify({ ...input, title, slug }),
        });
        setApiPosts((cur) => [created, ...(cur || [])]);
        const refreshedSeo = await apiFetch<SeoEntry[]>("/api/seo");
        setApiSeo(refreshedSeo);
        return created;
      }
      if (posts.some((p) => p.slug === slug)) {
        throw new Error(`A blog post with slug "${slug}" already exists.`);
      }
      const now = new Date();
      const chosenDate = input.publishDate?.trim() || todayDateInput(now);
      const displayDate = formatBlogDate(chosenDate);
      const isoDate = dateInputToIso(chosenDate);
      const path = `/${slug}/`;
      const doc: BlogPost = {
        id: `post-${Date.now()}`,
        slug,
        path,
        permalink: `${SITE_URL}${path}`,
        title,
        seoTitle: (input.seoTitle || `${title} - soundville`).trim(),
        seoDescription: (input.seoDescription || "").trim(),
        date: displayDate,
        publishedDate: displayDate,
        publishedAt: isoDate,
        isoDate,
        modifiedDate: now.toISOString(),
        author: input.author.trim() || "admin",
        status: input.status === "draft" ? "draft" : "published",
        categories: input.categories.length
          ? input.categories
          : [{ name: "blog", slug: "blog", path: "/category/blog/" }],
        tags: input.tags || [],
        image: input.image.trim(),
        imageAlt: (input.imageAlt || title).trim(),
        excerpt: input.excerpt.trim(),
        content: sanitizeRichHtml(input.content),
      };
      savePostDelta({
        upserts: { ...postDelta.upserts, [doc.id]: doc },
        deleted: postDelta.deleted,
      });
      await upsertSeo({
        url: path,
        pageType: "blog",
        label: title,
        metaTitle: doc.seoTitle,
        metaDescription: doc.seoDescription,
        canonical: `${SITE_URL}${path}`,
        metaKeywords: input.metaKeywords || "",
        ogTitle: doc.seoTitle,
        ogDescription: doc.seoDescription || doc.excerpt,
        ogImage: isDataImageUrl(doc.image) ? "" : doc.image,
      });
      return doc;
    },
    [mode, apiFetch, posts, postDelta, upsertSeo],
  );

  const updateBlog = useCallback(
    async (id: string, input: Partial<BlogInput>): Promise<BlogPost> => {
      if (mode === "api") {
        const updated = await apiFetch<BlogPost>(`/api/blogs/${encodeURIComponent(id)}`, {
          method: "PUT",
          body: JSON.stringify(input),
        });
        setApiPosts((cur) => (cur || []).map((p) => (p.id === id ? updated : p)));
        return updated;
      }
      const existing = posts.find((p) => p.id === id);
      if (!existing) throw new Error("Blog post not found.");
      const title = (input.title ?? existing.title).trim();
      const slug = slugify(input.slug ?? existing.slug);
      if (!title || !slug) throw new Error("Title and URL slug are required.");
      if (slug !== existing.slug && posts.some((p) => p.id !== id && p.slug === slug)) {
        throw new Error(`A blog post with slug "${slug}" already exists.`);
      }
      const now = new Date();
      const path = `/${slug}/`;
      const { publishDate, metaKeywords: _mk, ...rest } = input;
      const hasDateChange = Boolean(publishDate && publishDate.trim());
      const nextDisplay = hasDateChange ? formatBlogDate(publishDate) : existing.date;
      const nextIso = hasDateChange ? dateInputToIso(publishDate) : existing.isoDate;
      const updated: BlogPost = {
        ...existing,
        ...rest,
        title,
        slug,
        path,
        permalink: `${SITE_URL}${path}`,
        content: input.content !== undefined ? sanitizeRichHtml(input.content) : existing.content,
        date: nextDisplay,
        publishedDate: hasDateChange ? nextDisplay : existing.publishedDate,
        publishedAt: hasDateChange ? nextIso : existing.publishedAt,
        isoDate: nextIso,
        modifiedDate: now.toISOString(),
      };
      savePostDelta({
        upserts: { ...postDelta.upserts, [id]: updated },
        deleted: postDelta.deleted,
      });
      return updated;
    },
    [mode, apiFetch, posts, postDelta],
  );

  const deleteBlog = useCallback(
    async (id: string) => {
      if (mode === "api") {
        await apiFetch(`/api/blogs/${encodeURIComponent(id)}`, { method: "DELETE" });
        setApiPosts((cur) => (cur || []).filter((p) => p.id !== id));
        return;
      }
      const nextUpserts = { ...postDelta.upserts };
      delete nextUpserts[id];
      const isSeed = initialPosts.some((p) => p.id === id);
      savePostDelta({
        upserts: nextUpserts,
        deleted: isSeed ? Array.from(new Set([...postDelta.deleted, id])) : postDelta.deleted,
      });
    },
    [mode, apiFetch, postDelta],
  );

  // --- Product CRUD ---
  const createProduct = useCallback(
    async (input: ProductInput): Promise<Product> => {
      const name = input.name.trim();
      const brand = input.brand.trim();
      const slug = slugify(input.slug || name);
      if (!name || !brand || !slug) throw new Error("Product name, brand and slug are required.");
      if (mode === "api") {
        const created = await apiFetch<Product>("/api/products", {
          method: "POST",
          body: JSON.stringify({ ...input, name, brand, slug }),
        });
        setApiProducts((cur) => [created, ...(cur || [])]);
        const refreshedSeo = await apiFetch<SeoEntry[]>("/api/seo");
        setApiSeo(refreshedSeo);
        return created;
      }
      if (products.some((p) => p.slug === slug)) {
        throw new Error(`A product with slug "${slug}" already exists.`);
      }
      const path = `/product/${slug}/`;
      const doc: Product = {
        ...input,
        id: `prod-${Date.now()}`,
        name,
        brand,
        slug,
        permalink: `${SITE_URL}${path}`,
        shortDescription: sanitizeRichHtml(input.shortDescription),
        description: sanitizeRichHtml(input.description),
      };
      saveProductDelta({
        upserts: { ...productDelta.upserts, [doc.id]: doc },
        deleted: productDelta.deleted,
      });
      await upsertSeo({
        url: path,
        pageType: "product",
        label: name,
        metaTitle: `${name} - soundville`,
        metaDescription: "",
        canonical: `${SITE_URL}${path}`,
        metaKeywords: "",
        ogTitle: `${name} - soundville`,
        ogDescription: doc.shortDescription.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 200),
        ogImage: doc.images[0]?.src && !isDataImageUrl(doc.images[0].src) ? doc.images[0].src : "",
      });
      return doc;
    },
    [mode, apiFetch, products, productDelta, upsertSeo],
  );

  const updateProduct = useCallback(
    async (id: string, input: Partial<ProductInput>): Promise<Product> => {
      if (mode === "api") {
        const updated = await apiFetch<Product>(`/api/products/${encodeURIComponent(id)}`, {
          method: "PUT",
          body: JSON.stringify(input),
        });
        setApiProducts((cur) => (cur || []).map((p) => (p.id === id ? updated : p)));
        return updated;
      }
      const existing = products.find((p) => p.id === id);
      if (!existing) throw new Error("Product not found.");
      const name = (input.name ?? existing.name).trim();
      const brand = (input.brand ?? existing.brand).trim();
      const slug = slugify(input.slug ?? existing.slug);
      if (!name || !brand || !slug) throw new Error("Product name, brand and slug are required.");
      if (slug !== existing.slug && products.some((p) => p.id !== id && p.slug === slug)) {
        throw new Error(`A product with slug "${slug}" already exists.`);
      }
      const updated: Product = {
        ...existing,
        ...input,
        name,
        brand,
        slug,
        permalink: `${SITE_URL}/product/${slug}/`,
        shortDescription:
          input.shortDescription !== undefined
            ? sanitizeRichHtml(input.shortDescription)
            : existing.shortDescription,
        description:
          input.description !== undefined
            ? sanitizeRichHtml(input.description)
            : existing.description,
      };
      saveProductDelta({
        upserts: { ...productDelta.upserts, [id]: updated },
        deleted: productDelta.deleted,
      });
      return updated;
    },
    [mode, apiFetch, products, productDelta],
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      if (mode === "api") {
        await apiFetch(`/api/products/${encodeURIComponent(id)}`, { method: "DELETE" });
        setApiProducts((cur) => (cur || []).filter((p) => p.id !== id));
        return;
      }
      const nextUpserts = { ...productDelta.upserts };
      delete nextUpserts[id];
      const isSeed = initialProducts.some((p) => p.id === id);
      saveProductDelta({
        upserts: nextUpserts,
        deleted: isSeed ? Array.from(new Set([...productDelta.deleted, id])) : productDelta.deleted,
      });
    },
    [mode, apiFetch, productDelta],
  );

  // --- Service Pages CRUD ---
  const createService = useCallback(
    async (input: ServiceInput): Promise<ServicePageRecord> => {
      const nav = input.nav.trim();
      const title = (input.title || nav).trim();
      const slug = slugify(input.slug || nav);
      if (!nav || !title || !slug) throw new Error("Navigation label, H1 title and slug are required.");
      if (RESERVED_SLUGS.has(slug)) throw new Error(`Slug "${slug}" is reserved.`);
      if (mode === "api") {
        const created = await apiFetch<ServicePageRecord>("/api/services", {
          method: "POST",
          body: JSON.stringify({ ...input, nav, title, slug, customized: true }),
        });
        setApiServices((cur) => [...(cur || []), created]);
        const refreshedSeo = await apiFetch<SeoEntry[]>("/api/seo");
        setApiSeo(refreshedSeo);
        return created;
      }
      if (services.some((s) => s.slug === slug)) {
        throw new Error(`A service page with slug "${slug}" already exists.`);
      }
      const path = `/${slug}/`;
      const doc: ServicePageRecord = {
        ...input,
        id: `svc-${Date.now()}`,
        builtinKey: "",
        customized: true,
        nav,
        title,
        slug,
        path,
        contentHtml: sanitizeRichHtml(input.contentHtml || ""),
      };
      saveServiceDelta({
        upserts: { ...serviceDelta.upserts, [doc.id]: doc },
        deleted: serviceDelta.deleted,
      });
      await upsertSeo({
        url: path,
        pageType: "service",
        label: nav,
        metaTitle: `${title} | Soundville`,
        metaDescription: doc.summary.slice(0, 160),
        canonical: `${SITE_URL}${path}`,
        metaKeywords: "",
        ogTitle: `${title} | Soundville`,
        ogDescription: doc.summary.slice(0, 200),
        ogImage: doc.heroImage && !isDataImageUrl(doc.heroImage) ? doc.heroImage : "",
      });
      return doc;
    },
    [mode, apiFetch, services, serviceDelta, upsertSeo],
  );

  const updateService = useCallback(
    async (id: string, input: Partial<ServiceInput>): Promise<ServicePageRecord> => {
      if (mode === "api") {
        const updated = await apiFetch<ServicePageRecord>(`/api/services/${encodeURIComponent(id)}`, {
          method: "PUT",
          body: JSON.stringify(input),
        });
        setApiServices((cur) => (cur || []).map((s) => (s.id === id ? updated : s)));
        return updated;
      }
      const existing = services.find((s) => s.id === id);
      if (!existing) throw new Error("Service page not found.");
      const nav = (input.nav ?? existing.nav).trim();
      const title = (input.title ?? existing.title).trim();
      const slug = slugify(input.slug ?? existing.slug);
      if (!nav || !title || !slug) throw new Error("Navigation label, H1 title and slug are required.");
      if (RESERVED_SLUGS.has(slug)) throw new Error(`Slug "${slug}" is reserved.`);
      if (slug !== existing.slug && services.some((s) => s.id !== id && s.slug === slug)) {
        throw new Error(`A service page with slug "${slug}" already exists.`);
      }
      const updated: ServicePageRecord = {
        ...existing,
        ...input,
        nav,
        title,
        slug,
        path: `/${slug}/`,
        contentHtml:
          input.contentHtml !== undefined
            ? sanitizeRichHtml(input.contentHtml)
            : existing.contentHtml,
      };
      saveServiceDelta({
        upserts: { ...serviceDelta.upserts, [id]: updated },
        deleted: serviceDelta.deleted,
      });
      return updated;
    },
    [mode, apiFetch, services, serviceDelta],
  );

  const restoreService = useCallback(
    async (id: string): Promise<ServicePageRecord> => {
      const current = services.find((s) => s.id === id);
      const original = initialServices.find(
        (s) => s.id === id || (current?.builtinKey && s.builtinKey === current.builtinKey),
      );
      if (!original) throw new Error("No original template found for this service page.");
      if (mode === "api") {
        const { id: _ignore, path: _p, ...rest } = original;
        return updateService(id, { ...rest, customized: false });
      }
      const nextUpserts = { ...serviceDelta.upserts };
      delete nextUpserts[original.id];
      saveServiceDelta({
        upserts: nextUpserts,
        deleted: serviceDelta.deleted.filter((d) => d !== original.id),
      });
      return original;
    },
    [mode, services, serviceDelta, updateService],
  );

  const deleteService = useCallback(
    async (id: string) => {
      if (mode === "api") {
        await apiFetch(`/api/services/${encodeURIComponent(id)}`, { method: "DELETE" });
        setApiServices((cur) => (cur || []).filter((s) => s.id !== id));
        return;
      }
      const nextUpserts = { ...serviceDelta.upserts };
      delete nextUpserts[id];
      const isSeed = initialServices.some((s) => s.id === id);
      saveServiceDelta({
        upserts: nextUpserts,
        deleted: isSeed ? Array.from(new Set([...serviceDelta.deleted, id])) : serviceDelta.deleted,
      });
    },
    [mode, apiFetch, serviceDelta],
  );

  // --- Contact Us CRUD ---
  const createContact = useCallback(
    async (input: ContactInput): Promise<ContactEnquiry> => {
      const name = input.name.trim();
      const email = input.email.trim().toLowerCase();
      if (name.length < 2) throw new Error("Please share a valid name.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Please enter a valid email.");
      if (mode === "api") {
        const created = await apiFetch<ContactEnquiry>("/api/contacts", {
          method: "POST",
          body: JSON.stringify({ ...input, name, email }),
        });
        if (user) setApiContacts((cur) => [created, ...cur]);
        return created;
      }
      const now = new Date().toISOString();
      const doc: ContactEnquiry = {
        id: `cnt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name,
        email,
        phone: (input.phone || "").trim(),
        subject: (input.subject || "Home Theatre Solutions").trim(),
        city: (input.city || "Noida").trim(),
        message: (input.message || "").trim(),
        source: input.source || "website",
        status: input.status || "new",
        adminNotes: (input.adminNotes || "").trim(),
        createdAt: now,
        updatedAt: now,
      };
      const next = [doc, ...localContacts];
      setLocalContacts(next);
      writeStorage(CONTACTS_KEY, next);
      return doc;
    },
    [mode, apiFetch, user, localContacts],
  );

  const updateContact = useCallback(
    async (id: string, input: Partial<ContactInput>): Promise<ContactEnquiry> => {
      if (mode === "api") {
        const updated = await apiFetch<ContactEnquiry>(`/api/contacts/${encodeURIComponent(id)}`, {
          method: "PUT",
          body: JSON.stringify(input),
        });
        setApiContacts((cur) => cur.map((c) => (c.id === id ? updated : c)));
        return updated;
      }
      const existing = localContacts.find((c) => c.id === id);
      if (!existing) throw new Error("Enquiry not found.");
      const updated: ContactEnquiry = {
        ...existing,
        ...input,
        updatedAt: new Date().toISOString(),
      };
      const next = localContacts.map((c) => (c.id === id ? updated : c));
      setLocalContacts(next);
      writeStorage(CONTACTS_KEY, next);
      return updated;
    },
    [mode, apiFetch, localContacts],
  );

  const deleteContact = useCallback(
    async (id: string) => {
      if (mode === "api") {
        await apiFetch(`/api/contacts/${encodeURIComponent(id)}`, { method: "DELETE" });
        setApiContacts((cur) => cur.filter((c) => c.id !== id));
        return;
      }
      const next = localContacts.filter((c) => c.id !== id);
      setLocalContacts(next);
      writeStorage(CONTACTS_KEY, next);
    },
    [mode, apiFetch, localContacts],
  );

  const updateContactInfo = useCallback(
    async (input: ContactInfo): Promise<ContactInfo> => {
      if (mode === "api") {
        const updated = await apiFetch<ContactInfo>("/api/settings/contact", {
          method: "PUT",
          body: JSON.stringify(input),
        });
        const merged = { ...defaultContactInfo, ...updated };
        setApiSettings(merged);
        return merged;
      }
      setLocalSettings(input);
      writeStorage(SETTINGS_KEY, input);
      return input;
    },
    [mode, apiFetch],
  );

  const resetLocalChanges = useCallback(() => {
    savePostDelta(emptyDelta());
    saveProductDelta(emptyDelta());
    saveServiceDelta(emptyDelta());
    saveSeoDelta(emptyDelta());
    void idbDelete(`${DELTA_PREFIX}posts`);
    void idbDelete(`${DELTA_PREFIX}products`);
    void idbDelete(`${DELTA_PREFIX}services`);
    void idbDelete(`${DELTA_PREFIX}seo`);
    setLocalSettings(defaultContactInfo);
    writeStorage(SETTINGS_KEY, defaultContactInfo);
  }, []);

  const value = useMemo<CmsContextValue>(
    () => ({
      mode,
      dbName,
      recheckApi,
      user,
      authReady,
      login,
      loginTemporary,
      logout,
      changePassword,
      uploadImage,
      posts,
      publishedPosts,
      products,
      publishedProducts,
      services,
      publishedServices,
      navServices,
      contacts,
      contactInfo,
      seo,
      getSeoForUrl,
      createBlog,
      updateBlog,
      deleteBlog,
      createProduct,
      updateProduct,
      deleteProduct,
      createService,
      updateService,
      deleteService,
      restoreService,
      submitEnquiry: createContact,
      createContact,
      updateContact,
      deleteContact,
      updateContactInfo,
      createSeo,
      upsertSeo,
      updateSeo,
      deleteSeo,
      bulkFillKeywordsFromTags,
      resetLocalChanges,
    }),
    [
      mode,
      dbName,
      recheckApi,
      user,
      authReady,
      login,
      loginTemporary,
      logout,
      changePassword,
      uploadImage,
      posts,
      publishedPosts,
      products,
      publishedProducts,
      services,
      publishedServices,
      navServices,
      contacts,
      contactInfo,
      seo,
      getSeoForUrl,
      createBlog,
      updateBlog,
      deleteBlog,
      createProduct,
      updateProduct,
      deleteProduct,
      createService,
      updateService,
      deleteService,
      restoreService,
      createContact,
      updateContact,
      deleteContact,
      updateContactInfo,
      createSeo,
      upsertSeo,
      updateSeo,
      deleteSeo,
      bulkFillKeywordsFromTags,
      resetLocalChanges,
    ],
  );

  return <CmsContext.Provider value={value}>{children}</CmsContext.Provider>;
}
