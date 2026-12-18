import { useEffect, useMemo, useState, type FormEvent } from "react";
import { categoryName, getProductBrands, groupLabels, type Product } from "../catalog";
import {
  SITE_URL,
  buildBlogCategories,
  toTelHref,
  toWhatsAppNumber,
  type BlogPost,
  type ContactEnquiry,
  type ContactInfo,
  type ContactStatus,
  type SeoEntry,
  type ServicePageRecord,
} from "../data";
import type { AdminSection } from "../router";
import {
  DEFAULT_ADMIN_EMAIL,
  DEFAULT_ADMIN_PASSWORD,
  useCms,
} from "../store/cms";
import { A, Arrow, BrandLogo, SafeImg, go } from "../ui";
import {
  BlogEditorModal,
  ConfirmDialog,
  ContactEditorModal,
  MongoSchemaModal,
  PasswordModal,
  ProductEditorModal,
  SeoEditorModal,
  ServiceEditorModal,
} from "./adminEditors";

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function csvCell(v: unknown) {
  const s = String(v ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    published: "bg-emerald-900/10 text-emerald-900 border-emerald-900/20",
    draft: "bg-amber-900/10 text-amber-900 border-amber-900/20",
    new: "bg-brass/15 text-brass border-brass/35",
    contacted: "bg-sky-900/10 text-sky-900 border-sky-900/20",
    scheduled: "bg-emerald-900/10 text-emerald-900 border-emerald-900/20",
    closed: "bg-ink/8 text-mist border-line",
  };
  return (
    <span
      className={`inline-block rounded-full border px-2.5 py-0.5 text-[0.66rem] font-medium uppercase tracking-[0.12em] ${
        styles[status] || "border-line text-ink-soft"
      }`}
    >
      {status}
    </span>
  );
}

/**
 * /admin/login/ — Dedicated Admin Login Page (strictly 1 H1).
 */
export function AdminLoginPage({ redirectTo = "/admin/" }: { redirectTo?: string }) {
  const { user, mode, dbName, login, loginTemporary } = useCms();
  const [email, setEmail] = useState(DEFAULT_ADMIN_EMAIL);
  const [password, setPassword] = useState(DEFAULT_ADMIN_PASSWORD);
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) go(redirectTo, { replace: true });
  }, [user, redirectTo]);

  async function doLogin() {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      go(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setBusy(false);
    }
  }

  async function doTempLogin() {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await loginTemporary();
      go(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Temporary sign in failed.");
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void doLogin();
  }

  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-12">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-ink p-12 text-paper lg:col-span-5 lg:flex">
        <SafeImg
          src="/images/hero-cinema.jpg"
          alt=""
          loading="eager"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink/80 via-ink/60 to-ink" />
        <div className="relative flex items-center gap-3">
          <BrandLogo variant="dark" className="h-9 w-auto" />
          <span className="ml-1 rounded-full border border-brass-soft/40 px-2.5 py-0.5 text-[0.62rem] uppercase tracking-[0.2em] text-brass-soft">
            CMS
          </span>
        </div>
        <div className="relative max-w-md">
          <p className="kicker text-brass-soft">Solution Studio Backend</p>
          <p className="mt-4 font-serif text-4xl leading-[1.08] tracking-tight">
            Manage every room story, product, enquiry and SEO tag in one place.
          </p>
          <ul className="mt-8 space-y-2.5 text-sm text-paper/70">
            <li>— Blogs, Products &amp; Service Pages CRUD</li>
            <li>— Contact Us Enquiries &amp; Showroom Details</li>
            <li>— Global URL-level SEO Manager (267 live URLs)</li>
            <li>— MongoDB / Mongoose schema + single-H1 enforcement</li>
          </ul>
        </div>
        <p className="relative text-xs uppercase tracking-[0.16em] text-paper/45">
          {mode === "api" ? `MongoDB Connected · ${dbName}` : "Local Preview Store · MongoDB Ready"}
        </p>
      </div>

      <main className="flex flex-col justify-between px-6 py-10 sm:px-12 lg:col-span-7">
        <div className="flex items-center justify-between">
          <A href="/" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-mist no-underline hover:text-ink">
            ← Back to website
          </A>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-[0.68rem] text-ink-soft">
            <span
              className={`h-2 w-2 rounded-full ${
                mode === "api" ? "bg-emerald-600" : "bg-brass"
              }`}
            />
            {mode === "api" ? "MongoDB API" : mode === "checking" ? "Checking API…" : "Preview Mode"}
          </span>
        </div>

        <div className="mx-auto my-12 w-full max-w-md">
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <BrandLogo className="h-7 w-auto" />
            <span className="rounded-full border border-line px-2 py-0.5 text-[0.62rem] uppercase tracking-[0.18em] text-ink-soft">
              CMS
            </span>
          </div>
          <p className="kicker">Administrator Access</p>
          <h1 className="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">Admin Sign In</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            Sign in with your Soundville administrator credentials to manage content and global SEO.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-4">
            <div>
              <label className="admin-label" htmlFor="admin-email">
                Email or Username
              </label>
              <input
                id="admin-email"
                type="text"
                inputMode="email"
                autoComplete="username"
                className="admin-input !py-3"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void doLogin();
                  }
                }}
                placeholder="admin@soundville.in or admin"
              />
            </div>
            <div>
              <label className="admin-label" htmlFor="admin-password">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  className="admin-input !py-3 !pr-16"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void doLogin();
                    }
                  }}
                  placeholder="Enter password"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-xs uppercase tracking-[0.12em] text-mist hover:text-ink"
                >
                  {showPw ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && (
              <p className="rounded border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={busy}
              onClick={() => void doLogin()}
              className="btn btn-dark mt-2 w-full !py-3.5"
            >
              {busy ? "Signing in…" : "Sign in to Admin Studio"} <Arrow />
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-1 border-t border-line" />
              <span className="px-3 text-[0.65rem] uppercase tracking-[0.18em] text-mist">or</span>
              <div className="flex-1 border-t border-line" />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => void doTempLogin()}
              className="btn btn-brass w-full !py-3.5"
            >
              {busy ? "Opening Studio…" : "Temporary Login — Enter Studio"} <Arrow />
            </button>
          </form>

          <div className="mt-6 rounded border border-brass/30 bg-cream/60 p-4 text-xs leading-relaxed text-ink-soft">
            <div className="flex items-center justify-between gap-2">
              <strong className="uppercase tracking-[0.14em] text-brass">
                Temporary Access Enabled
              </strong>
              <button
                type="button"
                className="cursor-pointer font-medium text-ink underline underline-offset-2 hover:text-brass"
                onClick={() => {
                  setEmail(DEFAULT_ADMIN_EMAIL);
                  setPassword(DEFAULT_ADMIN_PASSWORD);
                  setError("");
                }}
              >
                Reset fields
              </button>
            </div>
            <p className="mt-1.5 font-mono text-[0.74rem] text-ink">
              {DEFAULT_ADMIN_EMAIL} / {DEFAULT_ADMIN_PASSWORD}
            </p>
            <p className="mt-0.5 font-mono text-[0.7rem] text-ink-soft">
              Quick alias: admin / admin123 (or click Temporary Login above)
            </p>
            <p className="mt-1.5 text-mist">
              {mode === "api" ? (
                <>
                  Connected to MongoDB. Disable temporary access in production by setting{" "}
                  <code className="text-ink">ALLOW_TEMP_LOGIN=false</code> in{" "}
                  <code className="text-ink">.env</code>.
                </>
              ) : (
                <>
                  Running in browser preview mode — edits and uploaded images persist locally in
                  this browser. Run <code className="text-ink">node server/index.js</code> to
                  connect MongoDB.
                </>
              )}
            </p>
          </div>
        </div>

        <p className="text-xs text-mist">© Soundville · Protected Admin Area (noindex)</p>
      </main>
    </div>
  );
}

/**
 * /admin/* — Main Admin CMS Panel (strictly 1 H1 per section).
 */
export function AdminPage({ section }: { section: AdminSection }) {
  const cms = useCms();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showSchema, setShowSchema] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [seoShortcut, setSeoShortcut] = useState<{ entry: SeoEntry | null; url: string } | null>(
    null,
  );

  const notify = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [section]);

  if (!cms.user) {
    const target = section === "dashboard" ? "/admin/" : `/admin/${section}/`;
    return <AdminLoginPage redirectTo={target} />;
  }

  const newContactsCount = cms.contacts.filter((c) => c.status === "new").length;
  const navItems: { id: AdminSection; label: string; href: string; badge?: number }[] = [
    { id: "dashboard", label: "Overview", href: "/admin/" },
    { id: "blogs", label: "Blogs", href: "/admin/blogs/", badge: cms.posts.length },
    { id: "products", label: "Products", href: "/admin/products/", badge: cms.products.length },
    { id: "services", label: "Service Pages", href: "/admin/services/", badge: cms.services.length },
    {
      id: "contacts",
      label: "Contact Us",
      href: "/admin/contacts/",
      badge: newContactsCount || cms.contacts.length || undefined,
    },
    { id: "seo", label: "Global SEO", href: "/admin/seo/", badge: cms.seo.length },
  ];

  const openSeoForUrl = (url: string) => {
    const existing = cms.getSeoForUrl(url) || null;
    setSeoShortcut({ entry: existing, url });
  };

  const titles: Record<AdminSection, { kicker: string; h1: string; sub: string }> = {
    dashboard: {
      kicker: "Soundville CMS",
      h1: "Dashboard Overview",
      sub: "Manage blogs, solution-showcase products, service pages, contact enquiries, and global SEO.",
    },
    blogs: {
      kicker: "Content · blogs collection",
      h1: "Blog Manager",
      sub: "Create, edit, publish, and delete articles at their root-level /<slug>/ URLs.",
    },
    products: {
      kicker: "Catalogue · products collection",
      h1: "Product Manager",
      sub: "Manage speakers, amplifiers, sources, and accessories (solution showcase — no pricing or cart).",
    },
    services: {
      kicker: "Solutions · service_pages collection",
      h1: "Service Pages",
      sub: "Create, reorder, edit, and delete pages inside the Our Services dropdown.",
    },
    contacts: {
      kicker: "Leads · contacts & site_settings",
      h1: "Contact Us Manager",
      sub: "Manage consultation enquiries and update live showroom contact details.",
    },
    seo: {
      kicker: "Search · seo_meta collection",
      h1: "Global SEO Manager",
      sub: "Add any page URL and update its meta title, meta description, canonical URL, and meta keywords.",
    },
  };

  const heading = titles[section];

  return (
    <div className="flex min-h-screen bg-[#f4eee4] text-ink">
      {/* Desktop & Mobile Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-ink text-paper transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[70px] items-center justify-between border-b border-white/10 px-5">
          <A href="/admin/" className="flex items-center gap-2.5 no-underline">
            <BrandLogo variant="dark" className="h-7 w-auto" />
            <span className="text-[0.6rem] uppercase tracking-[0.18em] text-brass-soft">CMS</span>
          </A>
          <button
            type="button"
            className="cursor-pointer text-paper/60 hover:text-paper lg:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            ✕
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Admin navigation">
          {navItems.map((item) => {
            const active = section === item.id;
            return (
              <A
                key={item.id}
                href={item.href}
                className={`flex items-center justify-between rounded-md px-3.5 py-2.5 text-sm no-underline transition ${
                  active
                    ? "bg-brass text-white font-medium"
                    : "text-paper/72 hover:bg-white/8 hover:text-paper"
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[0.68rem] ${
                      active ? "bg-black/20 text-white" : "bg-white/10 text-paper/70"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </A>
            );
          })}

          <div className="my-5 border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => setShowSchema(true)}
              className="flex w-full cursor-pointer items-center justify-between rounded-md px-3.5 py-2 text-left text-xs text-paper/70 hover:bg-white/8 hover:text-paper"
            >
              <span className="flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    cms.mode === "api" ? "bg-emerald-400" : "bg-brass-soft"
                  }`}
                />
                {cms.mode === "api" ? "MongoDB Connected" : "Local Preview Store"}
              </span>
              <span className="text-paper/40">↗</span>
            </button>
            <A
              href="/"
              className="mt-1 flex items-center justify-between rounded-md px-3.5 py-2 text-xs text-paper/70 no-underline hover:bg-white/8 hover:text-paper"
            >
              <span>View Live Website</span>
              <span className="text-paper/40">↗</span>
            </A>
            {cms.mode === "local" && (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="mt-1 flex w-full cursor-pointer items-center rounded-md px-3.5 py-2 text-left text-xs text-paper/55 hover:bg-white/8 hover:text-paper"
              >
                Reset local seed edits
              </button>
            )}
          </div>
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-medium text-paper">{cms.user.name}</p>
            {cms.user.isTemporary && (
              <span className="shrink-0 rounded-full border border-brass-soft/45 bg-brass/20 px-2 py-0.5 text-[0.58rem] uppercase tracking-[0.12em] text-brass-soft">
                Temp
              </span>
            )}
          </div>
          <p className="truncate text-xs text-paper/55">{cms.user.email}</p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setShowPassword(true)}
              className="flex-1 cursor-pointer rounded border border-white/15 px-2.5 py-1.5 text-[0.68rem] uppercase tracking-[0.1em] text-paper/80 hover:border-white/40"
            >
              Password
            </button>
            <button
              type="button"
              onClick={() => {
                cms.logout();
                go("/admin/login/", { replace: true });
              }}
              className="flex-1 cursor-pointer rounded border border-white/15 px-2.5 py-1.5 text-[0.68rem] uppercase tracking-[0.1em] text-brass-soft hover:border-brass-soft"
            >
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between gap-4 border-b border-line bg-paper/95 px-5 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="btn btn-line !px-3 !py-1.5 lg:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              Menu
            </button>
            <span className="hidden text-xs uppercase tracking-[0.18em] text-mist sm:inline">
              {heading.kicker}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSchema(true)}
              className="hidden cursor-pointer items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[0.7rem] text-ink-soft hover:border-brass sm:inline-flex"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  cms.mode === "api" ? "bg-emerald-600" : "bg-brass"
                }`}
              />
              {cms.mode === "api" ? `MongoDB: ${cms.dbName}` : "MongoDB Schema · Preview"}
            </button>
            <A href="/" className="btn btn-line !px-3.5 !py-1.5 !text-[0.7rem]">
              Website ↗
            </A>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-5 py-8 sm:px-8">
          <div className="mb-7">
            <h1 className="font-serif text-3xl tracking-tight sm:text-4xl">{heading.h1}</h1>
            <p className="mt-1.5 text-sm text-ink-soft">{heading.sub}</p>
          </div>

          {section === "dashboard" && <DashboardView onOpenSchema={() => setShowSchema(true)} />}
          {section === "blogs" && <BlogsView notify={notify} onEditSeo={openSeoForUrl} />}
          {section === "products" && <ProductsView notify={notify} onEditSeo={openSeoForUrl} />}
          {section === "services" && <ServicesView notify={notify} onEditSeo={openSeoForUrl} />}
          {section === "contacts" && <ContactsView notify={notify} />}
          {section === "seo" && <SeoView notify={notify} />}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className="chat-pop fixed bottom-5 right-5 z-[100] rounded-md bg-ink px-4 py-3 text-sm text-paper shadow-xl"
        >
          {toast}
        </div>
      )}

      {seoShortcut && (
        <SeoEditorModal
          initial={seoShortcut.entry}
          presetUrl={seoShortcut.url}
          onSave={async (data) => {
            await cms.upsertSeo(data);
            notify(`Saved SEO for ${data.url}`);
          }}
          onClose={() => setSeoShortcut(null)}
        />
      )}

      {showPassword && (
        <PasswordModal
          onSave={async (cur, next) => {
            await cms.changePassword(cur, next);
            notify("Admin password updated.");
          }}
          onClose={() => setShowPassword(false)}
        />
      )}

      {showSchema && (
        <MongoSchemaModal
          mode={cms.mode}
          dbName={cms.dbName}
          onRecheck={async () => {
            await cms.recheckApi();
            notify("Checked /api/health connection.");
          }}
          onClose={() => setShowSchema(false)}
        />
      )}

      {confirmReset && (
        <ConfirmDialog
          title="Reset Local Preview Edits?"
          message="This restores blogs, products, service pages, contact settings, and the 267 scraped SEO records back to their original seeded state in this browser."
          confirmLabel="Reset Data"
          onConfirm={() => {
            cms.resetLocalChanges();
            notify("Local preview edits reset to seed data.");
          }}
          onClose={() => setConfirmReset(false)}
        />
      )}
    </div>
  );
}

function DashboardView({ onOpenSchema }: { onOpenSchema: () => void }) {
  const { posts, products, services, contacts, seo } = useCms();
  const withTitle = seo.filter((s) => s.metaTitle.trim()).length;
  const withDesc = seo.filter((s) => s.metaDescription.trim()).length;
  const withCanon = seo.filter((s) => s.canonical.trim()).length;
  const withKw = seo.filter((s) => s.metaKeywords.trim()).length;
  const newLeads = contacts.filter((c) => c.status === "new").length;

  const cards = [
    { label: "Blog Posts", value: posts.length, sub: `${posts.filter((p) => p.status === "published").length} published`, href: "/admin/blogs/" },
    { label: "Products", value: products.length, sub: "No price / cart (solution mode)", href: "/admin/products/" },
    { label: "Service Pages", value: services.length, sub: `${services.filter((s) => s.showInNav).length} in dropdown`, href: "/admin/services/" },
    { label: "Contact Enquiries", value: contacts.length, sub: `${newLeads} new`, href: "/admin/contacts/" },
    { label: "Global SEO URLs", value: seo.length, sub: `${withDesc} with meta desc`, href: "/admin/seo/" },
  ];

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((c) => (
          <A
            key={c.label}
            href={c.href}
            className="group border border-line bg-white p-5 no-underline transition hover:border-brass"
          >
            <p className="text-[0.68rem] uppercase tracking-[0.16em] text-mist">{c.label}</p>
            <p className="mt-3 font-serif text-4xl tracking-tight text-ink group-hover:text-brass">
              {c.value}
            </p>
            <p className="mt-2 text-xs text-ink-soft">{c.sub}</p>
          </A>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="border border-line bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-serif text-2xl">SEO Metadata Coverage</h2>
            <A href="/admin/seo/" className="text-xs uppercase tracking-[0.14em] text-brass no-underline hover:underline">
              Open Global SEO →
            </A>
          </div>
          <p className="mt-1 text-xs text-mist">
            Scraped from live https://www.soundville.in/ across {seo.length} URLs. Single &lt;h1&gt; enforced on every page.
          </p>
          <div className="mt-6 space-y-4">
            {[
              ["Meta Title", withTitle],
              ["Canonical URL", withCanon],
              ["Meta Description", withDesc],
              ["Meta Keywords", withKw],
            ].map(([label, count]) => {
              const pct = seo.length ? Math.round((Number(count) / seo.length) * 100) : 0;
              return (
                <div key={label as string}>
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-ink">{label}</span>
                    <span className="text-mist">
                      {count} / {seo.length} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-cream">
                    <div className="h-full bg-brass transition-all duration-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="border border-line bg-white p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-serif text-2xl">Recent Enquiries</h2>
            <A href="/admin/contacts/" className="text-xs uppercase tracking-[0.14em] text-brass no-underline hover:underline">
              Manage →
            </A>
          </div>
          {contacts.length === 0 ? (
            <div className="mt-6 rounded border border-dashed border-line bg-paper/60 p-6 text-center text-sm text-mist">
              No enquiries yet. Submissions from <A href="/contact-us/" className="text-brass">/contact-us/</A> and consultation drawers appear here automatically.
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {contacts.slice(0, 5).map((c) => (
                <li key={c.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{c.name}</p>
                    <p className="truncate text-xs text-mist">
                      {c.subject} · {c.city}
                    </p>
                  </div>
                  <StatusPill status={c.status} />
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6 border-t border-line pt-4">
            <button
              type="button"
              onClick={onOpenSchema}
              className="btn btn-line w-full !py-2 !text-[0.72rem]"
            >
              Inspect MongoDB Collections &amp; Setup
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

function BlogsView({
  notify,
  onEditSeo,
}: {
  notify: (m: string) => void;
  onEditSeo: (url: string) => void;
}) {
  const { posts, createBlog, updateBlog, deleteBlog } = useCms();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest" | "title">("newest");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<BlogPost | "new" | null>(null);
  const [deleting, setDeleting] = useState<BlogPost | null>(null);

  const cats = useMemo(() => buildBlogCategories(posts), [posts]);
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const list = posts.filter(
      (p) =>
        (!status || p.status === status) &&
        (!cat || p.categories.some((c) => c.path === cat)) &&
        (!query || `${p.title} ${p.slug} ${p.excerpt} ${p.date}`.toLowerCase().includes(query)),
    );
    return [...list].sort((a, b) => {
      if (sort === "oldest") return (a.isoDate || "").localeCompare(b.isoDate || "");
      if (sort === "title") return a.title.localeCompare(b.title);
      return (b.isoDate || "").localeCompare(a.isoDate || "");
    });
  }, [posts, q, cat, status, sort]);

  const perPage = 15;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 border border-line bg-white p-4">
        <input
          className="admin-input min-w-[200px] flex-1"
          placeholder="Search blog title or slug…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <select
          className="admin-input !w-auto"
          value={cat}
          onChange={(e) => {
            setCat(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All categories</option>
          {cats.map((c) => (
            <option key={c.path} value={c.path}>
              {c.name} ({c.count})
            </option>
          ))}
        </select>
        <select
          className="admin-input !w-auto"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <select
          className="admin-input !w-auto"
          aria-label="Sort blogs"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as "newest" | "oldest" | "title");
            setPage(1);
          }}
        >
          <option value="newest">Date: Newest</option>
          <option value="oldest">Date: Oldest</option>
          <option value="title">Title: A–Z</option>
        </select>
        <button type="button" className="btn btn-dark !px-4 !py-2.5" onClick={() => setEditing("new")}>
          + New Blog
        </button>
      </div>

      <div className="overflow-x-auto border border-line bg-white">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-line bg-cream/55 text-[0.68rem] uppercase tracking-[0.14em] text-mist">
            <tr>
              <th className="px-4 py-3">Title &amp; URL</th>
              <th className="px-4 py-3">Categories</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((post) => (
              <tr key={post.id} className="hover:bg-paper/60">
                <td className="max-w-md px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-14 shrink-0 overflow-hidden rounded-xs bg-[#eee7dc]">
                      {post.image ? (
                        <SafeImg
                          src={post.image}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="grid h-full w-full place-items-center text-[0.58rem] uppercase text-mist">
                          No img
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{post.title}</p>
                      <p className="truncate font-mono text-[0.7rem] text-mist">{post.path}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-ink-soft">
                  {post.categories.map((c) => c.name).join(", ") || "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs text-ink-soft">
                  <time dateTime={post.isoDate}>{post.date}</time>
                  {post.publishedDate && post.publishedDate !== post.date && (
                    <span className="block text-[0.65rem] text-mist">
                      Pub: {post.publishedDate}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <StatusPill status={post.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right text-xs">
                  <div className="inline-flex items-center gap-3">
                    {post.status === "published" && (
                      <A href={post.path} className="text-mist no-underline hover:text-ink">
                        View
                      </A>
                    )}
                    <button
                      type="button"
                      className="cursor-pointer text-brass hover:underline"
                      onClick={() => onEditSeo(post.path)}
                    >
                      SEO
                    </button>
                    <button
                      type="button"
                      className="cursor-pointer font-medium text-ink hover:text-brass"
                      onClick={() => setEditing(post)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="cursor-pointer text-red-700 hover:underline"
                      onClick={() => setDeleting(post)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-sm text-mist">
                  No blog posts match your filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={safePage} totalPages={totalPages} total={filtered.length} onChange={setPage} />

      {editing && (
        <BlogEditorModal
          initial={editing === "new" ? null : editing}
          onSave={async (data) => {
            if (editing === "new") {
              await createBlog(data);
              notify("Blog post created.");
            } else {
              await updateBlog(editing.id, data);
              notify("Blog post updated.");
            }
          }}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete Blog Post"
          message={`Delete "${deleting.title}" (${deleting.path})? This cannot be undone.`}
          onConfirm={async () => {
            await deleteBlog(deleting.id);
            notify("Blog post deleted.");
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

function ProductsView({
  notify,
  onEditSeo,
}: {
  notify: (m: string) => void;
  onEditSeo: (url: string) => void;
}) {
  const { products, createProduct, updateProduct, deleteProduct } = useCms();
  const [q, setQ] = useState("");
  const [brand, setBrand] = useState("");
  const [group, setGroup] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const brandList = useMemo(() => getProductBrands(products), [products]);
  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return products.filter(
      (p) =>
        (!brand || p.brand === brand) &&
        (!group || p.group === group) &&
        (!query ||
          `${p.name} ${p.brand} ${p.slug} ${categoryName(p)}`.toLowerCase().includes(query)),
    );
  }, [products, q, brand, group]);

  const perPage = 16;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 border border-line bg-white p-4">
        <input
          className="admin-input min-w-[200px] flex-1"
          placeholder="Search product name, brand, or series…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <select
          className="admin-input !w-auto"
          value={brand}
          onChange={(e) => {
            setBrand(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All brands</option>
          {brandList.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <select
          className="admin-input !w-auto"
          value={group}
          onChange={(e) => {
            setGroup(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All groups</option>
          {Object.entries(groupLabels).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn-dark !px-4 !py-2.5" onClick={() => setEditing("new")}>
          + New Product
        </button>
      </div>

      <div className="overflow-x-auto border border-line bg-white">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-line bg-cream/55 text-[0.68rem] uppercase tracking-[0.14em] text-mist">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Brand</th>
              <th className="px-4 py-3">Series / Group</th>
              <th className="px-4 py-3">Finishes</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((product) => {
              const path = `/product/${product.slug}/`;
              return (
                <tr key={product.id} className="hover:bg-paper/60">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 shrink-0 bg-[#eee7dc] p-1">
                        {product.images[0] && (
                          <SafeImg
                            src={product.images[0].thumbnail || product.images[0].src}
                            alt=""
                            className="h-full w-full object-contain"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-ink">
                          {product.name}
                          {product.featured && (
                            <span className="ml-2 text-[0.62rem] uppercase tracking-[0.12em] text-brass">
                              Featured
                            </span>
                          )}
                        </p>
                        <p className="truncate font-mono text-[0.68rem] text-mist">
                          {path} · {product.images.length} img
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-brass">{product.brand}</td>
                  <td className="px-4 py-3 text-xs text-ink-soft">
                    {categoryName(product)}
                    <span className="block text-mist">{groupLabels[product.group]}</span>
                  </td>
                  <td className="max-w-[180px] truncate px-4 py-3 text-xs text-mist">
                    {product.colors.join(", ") || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill status={product.status} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-xs">
                    <div className="inline-flex items-center gap-3">
                      {product.status === "published" && (
                        <A href={path} className="text-mist no-underline hover:text-ink">
                          View
                        </A>
                      )}
                      <button
                        type="button"
                        className="cursor-pointer text-brass hover:underline"
                        onClick={() => onEditSeo(path)}
                      >
                        SEO
                      </button>
                      <button
                        type="button"
                        className="cursor-pointer font-medium text-ink hover:text-brass"
                        onClick={() => setEditing(product)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="cursor-pointer text-red-700 hover:underline"
                        onClick={() => setDeleting(product)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Pagination page={safePage} totalPages={totalPages} total={filtered.length} onChange={setPage} />

      {editing && (
        <ProductEditorModal
          initial={editing === "new" ? null : editing}
          brands={brandList}
          onSave={async (data) => {
            if (editing === "new") {
              await createProduct(data);
              notify("Product created.");
            } else {
              await updateProduct(editing.id, data);
              notify("Product updated.");
            }
          }}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete Product"
          message={`Remove "${deleting.name}" from the product showcase?`}
          onConfirm={async () => {
            await deleteProduct(deleting.id);
            notify("Product deleted.");
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

function ServicesView({
  notify,
  onEditSeo,
}: {
  notify: (m: string) => void;
  onEditSeo: (url: string) => void;
}) {
  const { services, createService, updateService, deleteService, restoreService } = useCms();
  const [editing, setEditing] = useState<ServicePageRecord | "new" | null>(null);
  const [deleting, setDeleting] = useState<ServicePageRecord | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-line bg-white p-4">
        <p className="text-sm text-ink-soft">
          <strong>{services.length}</strong> service pages ·{" "}
          <A href="/our-services/" className="text-brass hover:underline">
            /our-services/
          </A>{" "}
          overview links to all published pages.
        </p>
        <button type="button" className="btn btn-dark !px-4 !py-2.5" onClick={() => setEditing("new")}>
          + New Service Page
        </button>
      </div>

      <div className="overflow-x-auto border border-line bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-line bg-cream/55 text-[0.68rem] uppercase tracking-[0.14em] text-mist">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Service &amp; URL</th>
              <th className="px-4 py-3">H1 Heading</th>
              <th className="px-4 py-3">Layout</th>
              <th className="px-4 py-3">In Menu</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {services.map((svc) => (
              <tr key={svc.id} className="hover:bg-paper/60">
                <td className="px-4 py-3 font-serif text-brass">
                  {String(svc.order).padStart(2, "0")}
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-ink">{svc.nav}</p>
                  <p className="font-mono text-[0.7rem] text-mist">{svc.path}</p>
                </td>
                <td className="max-w-xs truncate px-4 py-3 text-xs text-ink-soft">{svc.title}</td>
                <td className="px-4 py-3 text-xs text-mist">
                  {!svc.builtinKey ? "Custom" : svc.customized ? "Edited CMS" : "Original"}
                  <span className="block text-[0.66rem]">
                    {svc.sections.length} sec · {svc.faqs.length} FAQ
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[0.66rem] uppercase tracking-[0.1em] ${
                      svc.showInNav
                        ? "border-brass/40 bg-brass/10 text-brass"
                        : "border-line text-mist"
                    }`}
                    onClick={async () => {
                      await updateService(svc.id, { showInNav: !svc.showInNav });
                      notify(svc.showInNav ? "Hidden from dropdown." : "Shown in dropdown.");
                    }}
                  >
                    {svc.showInNav ? "Visible" : "Hidden"}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <StatusPill status={svc.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right text-xs">
                  <div className="inline-flex items-center gap-3">
                    {svc.status === "published" && (
                      <A href={svc.path} className="text-mist no-underline hover:text-ink">
                        View
                      </A>
                    )}
                    <button
                      type="button"
                      className="cursor-pointer text-brass hover:underline"
                      onClick={() => onEditSeo(svc.path)}
                    >
                      SEO
                    </button>
                    {svc.builtinKey && svc.customized && (
                      <button
                        type="button"
                        className="cursor-pointer text-ink-soft hover:underline"
                        onClick={async () => {
                          await restoreService(svc.id);
                          notify(`Restored original layout for ${svc.nav}.`);
                        }}
                      >
                        Restore
                      </button>
                    )}
                    <button
                      type="button"
                      className="cursor-pointer font-medium text-ink hover:text-brass"
                      onClick={() => setEditing(svc)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="cursor-pointer text-red-700 hover:underline"
                      onClick={() => setDeleting(svc)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <ServiceEditorModal
          initial={editing === "new" ? null : editing}
          nextOrder={services.length + 1}
          onSave={async (data) => {
            if (editing === "new") {
              await createService(data);
              notify("Service page created and added to Global SEO.");
            } else {
              await updateService(editing.id, data);
              notify("Service page updated.");
            }
          }}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete Service Page"
          message={`Delete "${deleting.nav}" (${deleting.path})? It will be removed from the Our Services dropdown and its route will return 404.`}
          onConfirm={async () => {
            await deleteService(deleting.id);
            notify("Service page deleted.");
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

function ContactsView({ notify }: { notify: (m: string) => void }) {
  const {
    contacts,
    contactInfo,
    createContact,
    updateContact,
    deleteContact,
    updateContactInfo,
  } = useCms();
  const [tab, setTab] = useState<"enquiries" | "details">("enquiries");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState<ContactEnquiry | "new" | null>(null);
  const [deleting, setDeleting] = useState<ContactEnquiry | null>(null);
  const [info, setInfo] = useState<ContactInfo>(contactInfo);
  const [savingInfo, setSavingInfo] = useState(false);

  useEffect(() => {
    setInfo(contactInfo);
  }, [contactInfo]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return contacts.filter(
      (c) =>
        (!status || c.status === status) &&
        (!query ||
          `${c.name} ${c.email} ${c.phone} ${c.subject} ${c.city} ${c.message}`
            .toLowerCase()
            .includes(query)),
    );
  }, [contacts, q, status]);

  const exportCsv = () => {
    const header = ["Name", "Email", "Phone", "Subject", "City", "Status", "Source", "Message", "Admin Notes", "Created At"];
    const lines = [
      header.map(csvCell).join(","),
      ...filtered.map((c) =>
        [c.name, c.email, c.phone, c.subject, c.city, c.status, c.source, c.message, c.adminNotes, c.createdAt]
          .map(csvCell)
          .join(","),
      ),
    ];
    downloadFile("soundville-enquiries.csv", lines.join("\n"), "text/csv;charset=utf-8");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("enquiries")}
          className={`btn !px-4 !py-2 ${tab === "enquiries" ? "btn-dark" : "btn-line"}`}
        >
          Enquiries ({contacts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("details")}
          className={`btn !px-4 !py-2 ${tab === "details" ? "btn-dark" : "btn-line"}`}
        >
          Contact Page Details
        </button>
      </div>

      {tab === "enquiries" ? (
        <>
          <div className="flex flex-wrap items-center gap-3 border border-line bg-white p-4">
            <input
              className="admin-input min-w-[200px] flex-1"
              placeholder="Search name, email, phone, subject, city…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select
              className="admin-input !w-auto"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="scheduled">Demo Scheduled</option>
              <option value="closed">Closed</option>
            </select>
            {filtered.length > 0 && (
              <button type="button" className="btn btn-line !px-3.5 !py-2.5" onClick={exportCsv}>
                Export CSV
              </button>
            )}
            <button
              type="button"
              className="btn btn-dark !px-4 !py-2.5"
              onClick={() => setEditing("new")}
            >
              + Add Enquiry
            </button>
          </div>

          <div className="overflow-x-auto border border-line bg-white">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-line bg-cream/55 text-[0.68rem] uppercase tracking-[0.14em] text-mist">
                <tr>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Subject &amp; Message</th>
                  <th className="px-4 py-3">City / Source</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-paper/60">
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{c.name}</p>
                      <a href={`mailto:${c.email}`} className="block text-xs text-brass hover:underline">
                        {c.email}
                      </a>
                      {c.phone && (
                        <div className="mt-0.5 flex gap-2 text-xs text-mist">
                          <a href={toTelHref(c.phone)} className="hover:text-ink">
                            {c.phone}
                          </a>
                          <a
                            href={`https://wa.me/${toWhatsAppNumber(c.phone)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-800 hover:underline"
                          >
                            WA
                          </a>
                        </div>
                      )}
                    </td>
                    <td className="max-w-sm px-4 py-3">
                      <p className="truncate text-xs font-medium text-ink">{c.subject}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-ink-soft">
                        {c.message || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-mist">
                      {c.city}
                      <span className="block text-[0.66rem]">{c.source}</span>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Status for ${c.name}`}
                        className="admin-input !w-auto !py-1 !text-xs"
                        value={c.status}
                        onChange={async (e) => {
                          await updateContact(c.id, { status: e.target.value as ContactStatus });
                          notify("Enquiry status updated.");
                        }}
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="scheduled">Demo Scheduled</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-mist">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-xs">
                      <div className="inline-flex gap-3">
                        <button
                          type="button"
                          className="cursor-pointer font-medium text-ink hover:text-brass"
                          onClick={() => setEditing(c)}
                        >
                          View / Edit
                        </button>
                        <button
                          type="button"
                          className="cursor-pointer text-red-700 hover:underline"
                          onClick={() => setDeleting(c)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-14 text-center text-sm text-mist">
                      No contact enquiries found. Public submissions from /contact-us/ and the
                      consultation drawer appear here, or click &ldquo;+ Add Enquiry&rdquo;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <form
          className="space-y-4 border border-line bg-white p-6"
          onSubmit={async (e) => {
            e.preventDefault();
            setSavingInfo(true);
            try {
              await updateContactInfo(info);
              notify("Contact page & showroom details saved.");
            } finally {
              setSavingInfo(false);
            }
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {(
              [
                ["phone", "Primary Phone"],
                ["phoneAlt", "Secondary Phone"],
                ["email", "Primary Email"],
                ["emailAlt", "Secondary Email"],
                ["addressNew", "Current Showroom Address"],
                ["addressOld", "Previous Address"],
                ["oldLandmark", "Previous Address Landmark"],
                ["mapsUrl", "Google Maps Link"],
                ["facebookUrl", "Facebook URL"],
                ["instagramUrl", "Instagram URL"],
              ] as [keyof ContactInfo, string][]
            ).map(([key, label]) => (
              <div key={key}>
                <label className="admin-label">{label}</label>
                <input
                  className="admin-input"
                  value={info[key]}
                  onChange={(e) => setInfo({ ...info, [key]: e.target.value })}
                />
              </div>
            ))}
            <div className="sm:col-span-2">
              <label className="admin-label">Google Maps Embed URL</label>
              <input
                className="admin-input font-mono text-xs"
                value={info.mapEmbedUrl}
                onChange={(e) => setInfo({ ...info, mapEmbedUrl: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="admin-label">Top Showroom Announcement Banner</label>
              <textarea
                className="admin-input min-h-16"
                value={info.announcement}
                onChange={(e) => setInfo({ ...info, announcement: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={savingInfo}
              className="btn btn-dark !px-5 !py-2.5"
              onClick={async () => {
                setSavingInfo(true);
                try {
                  await updateContactInfo(info);
                  notify("Contact page & showroom details saved.");
                } finally {
                  setSavingInfo(false);
                }
              }}
            >
              {savingInfo ? "Saving…" : "Save Contact Details"}
            </button>
          </div>
        </form>
      )}

      {editing && (
        <ContactEditorModal
          initial={editing === "new" ? null : editing}
          onSave={async (data) => {
            if (editing === "new") {
              await createContact(data);
              notify("Enquiry created.");
            } else {
              await updateContact(editing.id, data);
              notify("Enquiry updated.");
            }
          }}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete Enquiry"
          message={`Delete enquiry from "${deleting.name}" (${deleting.email})?`}
          onConfirm={async () => {
            await deleteContact(deleting.id);
            notify("Enquiry deleted.");
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

function SeoView({ notify }: { notify: (m: string) => void }) {
  const { seo, createSeo, updateSeo, deleteSeo, bulkFillKeywordsFromTags } = useCms();
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [audit, setAudit] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<SeoEntry | "new" | null>(null);
  const [deleting, setDeleting] = useState<SeoEntry | null>(null);
  const [confirmBulk, setConfirmBulk] = useState(false);

  const fillableTagsCount = useMemo(
    () => seo.filter((e) => !e.metaKeywords.trim() && e.liveTags?.length).length,
    [seo],
  );

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return seo.filter((e) => {
      if (type && e.pageType !== type) return false;
      if (audit === "has-kw" && !e.metaKeywords.trim()) return false;
      if (audit === "missing-kw" && e.metaKeywords.trim()) return false;
      if (audit === "missing-desc" && e.metaDescription.trim()) return false;
      if (audit === "has-desc" && !e.metaDescription.trim()) return false;
      if (audit === "has-tags" && !e.liveTags?.length) return false;
      if (audit === "canon-diff" && e.canonical === `${SITE_URL}${e.url}`) return false;
      if (audit === "edited" && !e.edited) return false;
      if (
        query &&
        !`${e.url} ${e.label} ${e.metaTitle} ${e.metaDescription} ${e.metaKeywords} ${e.canonical}`
          .toLowerCase()
          .includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [seo, q, type, audit]);

  const perPage = 20;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  const exportCsv = () => {
    const header = ["URL", "Page Type", "Meta Title", "Meta Description", "Canonical", "Meta Keywords", "Live WP Tags", "Robots"];
    const lines = [
      header.map(csvCell).join(","),
      ...filtered.map((e) =>
        [e.url, e.pageType, e.metaTitle, e.metaDescription, e.canonical, e.metaKeywords, (e.liveTags || []).join(", "), e.robots]
          .map(csvCell)
          .join(","),
      ),
    ];
    downloadFile("soundville-seo.csv", lines.join("\n"), "text/csv;charset=utf-8");
  };

  const exportJson = () => {
    downloadFile("soundville-seo.json", JSON.stringify(seo, null, 2), "application/json");
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          ["Total URLs", seo.length],
          ["With Meta Description", seo.filter((e) => e.metaDescription.trim()).length],
          ["With Meta Keywords", seo.filter((e) => e.metaKeywords.trim()).length],
          ["Canonical Diff", seo.filter((e) => e.canonical !== `${SITE_URL}${e.url}`).length],
        ].map(([label, val]) => (
          <div key={label as string} className="border border-line bg-white px-4 py-3">
            <p className="text-[0.65rem] uppercase tracking-[0.14em] text-mist">{label}</p>
            <p className="mt-1 font-serif text-2xl">{val}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 border border-line bg-white p-4">
        <input
          className="admin-input min-w-[220px] flex-1"
          placeholder="Search URL, meta title, description, or keyword…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <select
          className="admin-input !w-auto"
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All types</option>
          {[
            "page",
            "service",
            "blog",
            "product",
            "product-category",
            "blog-category",
            "tag",
            "archive",
            "custom",
          ].map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          className="admin-input !w-auto"
          value={audit}
          onChange={(e) => {
            setAudit(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All SEO states</option>
          <option value="has-desc">Has meta description</option>
          <option value="missing-desc">Missing meta description</option>
          <option value="has-kw">Has meta keywords</option>
          <option value="missing-kw">Missing meta keywords</option>
          <option value="has-tags">Has live WP tags</option>
          <option value="canon-diff">Canonical mismatch</option>
          <option value="edited">Custom / edited</option>
        </select>
        <button type="button" className="btn btn-dark !px-4 !py-2.5" onClick={() => setEditing("new")}>
          + Add Page URL
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-mist">
          Showing {filtered.length} of {seo.length} SEO records (updates apply live to &lt;head&gt;).
        </span>
        <div className="flex flex-wrap gap-2">
          {fillableTagsCount > 0 && (
            <button
              type="button"
              onClick={() => setConfirmBulk(true)}
              className="cursor-pointer rounded border border-brass/40 bg-cream/60 px-3 py-1.5 font-medium text-brass hover:bg-cream"
            >
              Fill {fillableTagsCount} empty keywords from live WP tags
            </button>
          )}
          <button
            type="button"
            onClick={exportCsv}
            className="cursor-pointer rounded border border-line bg-white px-3 py-1.5 hover:border-ink"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={exportJson}
            className="cursor-pointer rounded border border-line bg-white px-3 py-1.5 hover:border-ink"
          >
            Export JSON
          </button>
        </div>
      </div>

      <div className="overflow-x-auto border border-line bg-white">
        <table className="w-full min-w-[920px] text-left text-xs">
          <thead className="border-b border-line bg-cream/55 text-[0.66rem] uppercase tracking-[0.14em] text-mist">
            <tr>
              <th className="px-4 py-3">Page URL</th>
              <th className="px-4 py-3">Meta Title</th>
              <th className="px-4 py-3">Meta Description</th>
              <th className="px-4 py-3">Canonical</th>
              <th className="px-4 py-3">Meta Keywords</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((entry) => {
              const canonDiff = entry.canonical !== `${SITE_URL}${entry.url}`;
              return (
                <tr key={entry.id} className="align-top hover:bg-paper/60">
                  <td className="max-w-[210px] px-4 py-3">
                    <p className="break-all font-mono font-medium text-ink">{entry.url}</p>
                    <span className="mt-1 inline-block rounded bg-cream px-1.5 py-0.5 text-[0.62rem] uppercase tracking-[0.1em] text-ink-soft">
                      {entry.pageType}
                    </span>
                    {entry.edited && (
                      <span className="ml-1 inline-block rounded bg-brass/15 px-1.5 py-0.5 text-[0.62rem] uppercase text-brass">
                        Edited
                      </span>
                    )}
                  </td>
                  <td className="max-w-[210px] px-4 py-3 text-ink">
                    {entry.metaTitle || <span className="italic text-mist">Empty</span>}
                  </td>
                  <td className="max-w-[240px] px-4 py-3 text-ink-soft">
                    {entry.metaDescription ? (
                      <span className="line-clamp-3">{entry.metaDescription}</span>
                    ) : (
                      <span className="italic text-amber-800/75">Missing on live</span>
                    )}
                  </td>
                  <td className="max-w-[190px] break-all px-4 py-3 font-mono text-[0.68rem]">
                    <span className={canonDiff ? "text-amber-800" : "text-mist"}>
                      {entry.canonical || "—"}
                    </span>
                  </td>
                  <td className="max-w-[190px] px-4 py-3 text-ink-soft">
                    {entry.metaKeywords ? (
                      <span className="line-clamp-3">{entry.metaKeywords}</span>
                    ) : entry.liveTags?.length ? (
                      <span className="italic text-mist">
                        Empty ({entry.liveTags.length} WP tags)
                      </span>
                    ) : (
                      <span className="italic text-mist">Empty</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex gap-3">
                      <A href={entry.url} className="text-mist no-underline hover:text-ink">
                        Open
                      </A>
                      <button
                        type="button"
                        className="cursor-pointer font-medium text-brass hover:underline"
                        onClick={() => setEditing(entry)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="cursor-pointer text-red-700 hover:underline"
                        onClick={() => setDeleting(entry)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-sm text-mist">
                  No SEO records match your filter. Click &ldquo;+ Add Page URL&rdquo; to register a new page.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={safePage} totalPages={totalPages} total={filtered.length} onChange={setPage} />

      {editing && (
        <SeoEditorModal
          initial={editing === "new" ? null : editing}
          onSave={async (data) => {
            if (editing === "new") {
              await createSeo(data);
              notify(`Added SEO record for ${data.url}`);
            } else {
              await updateSeo(editing.id, data);
              notify(`Updated SEO record for ${data.url}`);
            }
          }}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete SEO Record"
          message={`Remove the Global SEO entry for "${deleting.url}"?`}
          onConfirm={async () => {
            await deleteSeo(deleting.id);
            notify(`Deleted SEO record for ${deleting.url}`);
          }}
          onClose={() => setDeleting(null)}
        />
      )}
      {confirmBulk && (
        <ConfirmDialog
          title="Populate Meta Keywords from Live WP Tags?"
          message={`This fills metaKeywords for ${fillableTagsCount} records that currently have no <meta name="keywords"> tag using their scraped live WordPress tags. Existing meta keywords are preserved.`}
          confirmLabel={`Fill ${fillableTagsCount} records`}
          danger={false}
          onConfirm={async () => {
            const count = await bulkFillKeywordsFromTags();
            notify(`Populated meta keywords on ${count} records.`);
          }}
          onClose={() => setConfirmBulk(false)}
        />
      )}
    </div>
  );
}

function Pagination({
  page,
  totalPages,
  total,
  onChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onChange: (p: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-mist">
      <span>
        Page {page} of {totalPages} · {total} total
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="cursor-pointer rounded border border-line bg-white px-3 py-1.5 text-ink disabled:opacity-40"
        >
          ← Prev
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className="cursor-pointer rounded border border-line bg-white px-3 py-1.5 text-ink disabled:opacity-40"
        >
          Next →
        </button>
      </div>
    </div>
  );
}
