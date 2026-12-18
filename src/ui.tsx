import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { categoryName } from "./catalog";
import { EqualizerBar } from "./components/Stage";
import { brands, img, ticker, toTelHref } from "./data";
import { assetUrl, go, hrefFor, scrollToHash, type Route } from "./router";
import { useCms } from "./store/cms";

export { go, hrefFor, useRoute } from "./router";
export type { Route } from "./router";

export function A({
  href,
  className,
  children,
  onClick,
  "aria-label": ariaLabel,
  title,
}: {
  href: string;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
  "aria-label"?: string;
  title?: string;
}) {
  const isExternal =
    /^(https?:|mailto:|tel:)/i.test(href) && !/^https?:\/\/(?:www\.)?soundville\.in/i.test(href);
  if (isExternal) {
    return (
      <a
        href={href}
        className={className}
        onClick={onClick}
        aria-label={ariaLabel}
        title={title}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel={href.startsWith("http") ? "noreferrer" : undefined}
      >
        {children}
      </a>
    );
  }
  return (
    <a
      href={hrefFor(href)}
      className={className}
      aria-label={ariaLabel}
      title={title}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        onClick?.();
        go(href);
      }}
    >
      {children}
    </a>
  );
}

export function SafeImg({
  src,
  fallback = img.hero,
  alt,
  className = "",
  loading = "lazy",
}: {
  src: string;
  fallback?: string;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
}) {
  const [current, setCurrent] = useState(() => assetUrl(src || fallback));
  useEffect(() => {
    setCurrent(assetUrl(src || fallback));
  }, [src, fallback]);
  return (
    <img
      src={current}
      alt={alt}
      loading={loading}
      className={className}
      onError={() => {
        const fb = assetUrl(fallback);
        if (current !== fb) setCurrent(fb);
      }}
    />
  );
}

export function Arrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <path
        d="M3 8h10M9 4l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronDown({ open = false }: { open?: boolean }) {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden
      className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`}
    >
      <path
        d="M2.5 4.5 6 8l3.5-3.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Mark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="3" fill="#171410" />
      <path
        d="M5.5 16.5h3.1l1.5-5.2 2.3 10.2 2.2-8.2 1.7 3.2H26.5"
        fill="none"
        stroke="#c6a36a"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Brand wordmark using `/images/logo.png` with an ink backdrop on light surfaces. */
export function BrandLogo({
  variant = "light",
  className = "h-7 w-auto",
}: {
  variant?: "light" | "dark";
  className?: string;
}) {
  const image = (
    <img
      src={img.logo}
      alt="SoundVille Studio"
      className={`${className} block select-none object-contain`}
      loading="eager"
      decoding="async"
    />
  );

  if (variant === "dark") {
    return image;
  }

  return (
    <span className="inline-flex items-center rounded-md bg-ink px-2.5 py-1.5 shadow-[0_2px_10px_rgba(23,20,16,0.12)]">
      {image}
    </span>
  );
}

export function useReveal(dep?: unknown) {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(".reveal:not(.on)"));
    if (!nodes.length) return;
    if (typeof IntersectionObserver === "undefined") {
      nodes.forEach((n) => n.classList.add("on"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("on");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -2% 0px" },
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [dep]);
}

export function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <div className={`reveal ${className}`} style={{ animationDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

let consultListeners: Array<(open: boolean, topic?: string, source?: string) => void> = [];
export function openConsult(topic?: string, source = "consultation-drawer") {
  consultListeners.forEach((fn) => fn(true, topic, source));
}

export function useConsultBus() {
  const [open, setOpen] = useState(false);
  const [topic, setTopic] = useState<string | undefined>();
  const [source, setSource] = useState("consultation-drawer");
  useEffect(() => {
    const fn = (v: boolean, t?: string, s?: string) => {
      setOpen(v);
      if (t !== undefined) setTopic(t);
      if (s) setSource(s);
    };
    consultListeners.push(fn);
    return () => {
      consultListeners = consultListeners.filter((x) => x !== fn);
    };
  }, []);
  return { open, setOpen, topic, source };
}

export function ConsultForm({
  topic,
  compact = false,
  id = "consult",
  submitLabel = "Book a consultation",
  source = "website",
}: {
  topic?: string;
  compact?: boolean;
  id?: string;
  submitLabel?: string;
  source?: string;
}) {
  const { publishedServices, contactInfo, submitEnquiry } = useCms();
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const interests = [
    ...publishedServices.map((m) => m.nav),
    "Our Services",
    "Product Enquiry",
    "Experience centre demo",
    "Site assessment",
  ];
  if (topic && !interests.includes(topic)) interests.unshift(topic);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") || "").trim();
    const phoneRaw = String(data.get("phone") || "").trim();
    const phoneClean = phoneRaw.replace(/[\s-]/g, "");
    const email = String(data.get("email") || "").trim();
    const subject = String(data.get("interest") || topic || "Home Theatre Solutions").trim();
    const city = String(data.get("city") || "Noida").trim();
    const message = String(data.get("note") || "").trim();

    if (name.length < 2) return setError("Please share your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return setError("Enter a valid email so we can reply.");
    }
    if (phoneClean && !/^[6-9]\d{9}$/.test(phoneClean.replace(/^\+91/, ""))) {
      return setError("Enter a valid 10-digit Indian mobile number.");
    }
    setError("");
    setSubmitting(true);
    try {
      await submitEnquiry({ name, email, phone: phoneRaw, subject, city, message, source });
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div className="chat-pop border border-line bg-white/70 p-8">
        <p className="kicker">Enquiry Received</p>
        <h3 className="mt-4 font-serif text-3xl tracking-tight">
          The first conversation is always on us.
        </h3>
        <p className="mt-3 leading-relaxed text-ink-soft">
          Thank you. Your enquiry has been recorded and a Soundville consultant will reply shortly
          to arrange an unhurried demo at our Sector 8 experience centre, or a visit to your space.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a className="btn btn-line" href={toTelHref(contactInfo.phone)}>
            Call {contactInfo.phone}
          </a>
          <button type="button" className="btn btn-dark" onClick={() => setSent(false)}>
            Send another
          </button>
        </div>
      </div>
    );
  }

  return (
    <form id={id} onSubmit={submit} className="space-y-1">
      <label
        className="block text-[0.68rem] uppercase tracking-[0.18em] text-mist"
        htmlFor={`${id}-name`}
      >
        Name *
      </label>
      <input
        id={`${id}-name`}
        name="name"
        className="field"
        placeholder="Your name"
        autoComplete="name"
        required
      />
      <div className={compact ? "" : "grid gap-4 sm:grid-cols-2"}>
        <div>
          <label
            className="mt-4 block text-[0.68rem] uppercase tracking-[0.18em] text-mist"
            htmlFor={`${id}-email`}
          >
            Your Email *
          </label>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            className="field"
            placeholder="you@email.com"
            autoComplete="email"
            required
          />
        </div>
        <div>
          <label
            className="mt-4 block text-[0.68rem] uppercase tracking-[0.18em] text-mist"
            htmlFor={`${id}-phone`}
          >
            Phone
          </label>
          <input
            id={`${id}-phone`}
            name="phone"
            className="field"
            placeholder="+91 98702 87980"
            inputMode="tel"
            autoComplete="tel"
          />
        </div>
      </div>
      <label
        className="mt-4 block text-[0.68rem] uppercase tracking-[0.18em] text-mist"
        htmlFor={`${id}-interest`}
      >
        Subject / Solution
      </label>
      <select
        key={topic || "default"}
        id={`${id}-interest`}
        name="interest"
        className="field"
        defaultValue={topic || "Home Theatre Solutions"}
      >
        {interests.map((interest) => (
          <option key={interest}>{interest}</option>
        ))}
      </select>
      {!compact && (
        <>
          <label
            className="mt-4 block text-[0.68rem] uppercase tracking-[0.18em] text-mist"
            htmlFor={`${id}-city`}
          >
            City
          </label>
          <select id={`${id}-city`} name="city" className="field" defaultValue="Noida">
            {[
              "Noida",
              "Delhi",
              "Gurugram",
              "Greater Noida",
              "Ghaziabad",
              "Faridabad",
              "Other Delhi NCR",
            ].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </>
      )}
      <label
        className="mt-4 block text-[0.68rem] uppercase tracking-[0.18em] text-mist"
        htmlFor={`${id}-note`}
      >
        Message
      </label>
      <textarea
        id={`${id}-note`}
        name="note"
        className="field min-h-24 resize-y"
        placeholder="Tell us about your room, project, or the equipment you’d like to audition."
      />
      {error && <p className="pt-3 text-sm text-red-700">{error}</p>}
      <button className="btn btn-dark mt-6" type="submit" disabled={submitting}>
        {submitting ? "Sending…" : submitLabel} <Arrow />
      </button>
      <p className="pt-3 text-xs leading-relaxed text-mist">
        We use these details only to reply. The first conversation is always on us.
      </p>
    </form>
  );
}

function SearchOverlay({ onClose }: { onClose: () => void }) {
  const { publishedServices, publishedProducts, publishedPosts, contactInfo } = useCms();
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();

  const pages = [
    { title: "Home", path: "/", hint: "Luxury Audio Atelier", kind: "Page" },
    { title: "About Us", path: "/about-us/", hint: "Siddharth Rajotia · Noida", kind: "Page" },
    {
      title: "Our Services",
      path: "/our-services/",
      hint: "Home Cinema, Stereo HiFi & Multi-Room Audio",
      kind: "Service",
    },
    ...publishedServices.map((m) => ({
      title: m.nav,
      path: m.path,
      hint: m.eyebrow,
      kind: "Service",
    })),
    {
      title: "Products",
      path: "/shop/",
      hint: `${publishedProducts.length} speakers, amplifiers, sources & accessories`,
      kind: "Catalogue",
    },
    ...brands.map((b) => ({
      title: `${b.nav} (${b.name})`,
      path: b.path,
      hint: b.role,
      kind: "Brand",
    })),
    {
      title: "Blogs",
      path: "/blog/",
      hint: `${publishedPosts.length} guides and articles`,
      kind: "Blog",
    },
    { title: "Contact Us", path: "/contact-us/", hint: contactInfo.addressNew, kind: "Page" },
    {
      title: "Admin / Studio",
      path: "/admin/",
      hint: "CMS dashboard — blogs, products, services, SEO",
      kind: "Admin",
    },
    ...publishedProducts.map((p) => ({
      title: p.name,
      path: `/product/${p.slug}/`,
      hint: `${p.brand} · ${categoryName(p)}`,
      kind: "Product",
    })),
    ...publishedPosts.map((post) => ({
      title: post.title,
      path: post.path,
      hint: post.categories.map((c) => c.name).join(", ") || "Blog",
      kind: "Blog",
    })),
  ];

  const results = query
    ? pages
        .filter((p) => `${p.title} ${p.hint} ${p.path}`.toLowerCase().includes(query))
        .sort((a, b) => {
          const score = (p: (typeof pages)[number]) =>
            p.title.toLowerCase() === query
              ? 0
              : p.title.toLowerCase().startsWith(query)
                ? 1
                : p.kind === "Service"
                  ? 2
                  : p.kind === "Product"
                    ? 3
                    : 4;
          return score(a) - score(b);
        })
        .slice(0, 10)
    : pages.slice(0, 7);

  return (
    <div className="overlay fixed inset-0 z-[80] bg-ink/50 backdrop-blur-sm" onClick={onClose}>
      <div
        className="mega mx-auto mt-[10vh] max-h-[80vh] w-[min(700px,calc(100%-2rem))] overflow-y-auto bg-paper p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <label className="kicker" htmlFor="site-search">
            Search Soundville
          </label>
          <button
            type="button"
            className="cursor-pointer text-xs uppercase tracking-[0.16em] text-mist hover:text-ink"
            onClick={onClose}
          >
            Esc ✕
          </button>
        </div>
        <input
          id="site-search"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search solutions, speakers, amplifiers or blogs…"
          className="field mt-3 text-lg"
        />
        <ul className="mt-4 divide-y divide-line">
          {results.map((r) => (
            <li key={r.path + r.title}>
              <A
                href={r.path}
                onClick={onClose}
                className="flex items-baseline justify-between gap-4 py-3 no-underline hover:text-brass"
              >
                <span className="min-w-0">
                  <span className="block truncate font-serif text-xl">{r.title}</span>
                  <span className="block truncate text-xs text-mist">{r.path}</span>
                </span>
                <span className="hidden shrink-0 text-[0.68rem] uppercase tracking-[0.14em] text-mist sm:block">
                  {r.kind} · {r.hint.slice(0, 34)}
                </span>
              </A>
            </li>
          ))}
          {results.length === 0 && (
            <li className="py-6 text-sm text-mist">
              No matching result. Try “F1-8S”, “Denon”, “Home Cinema”, or “Commercial”.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}

export function Chrome({ route, children }: { route: Route; children: ReactNode }) {
  const { navServices, publishedProducts, contactInfo } = useCms();
  const { open, setOpen, topic, source } = useConsultBus();
  const [menu, setMenu] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [brandsOpen, setBrandsOpen] = useState(false);
  const [mobileServices, setMobileServices] = useState(true);
  const [mobileBrands, setMobileBrands] = useState(false);
  const [search, setSearch] = useState(false);
  const [notice, setNotice] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [chat, setChat] = useState(false);
  const [progress, setProgress] = useState(0);

  useReveal(route);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(h > 0 ? window.scrollY / h : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenu(false);
    setServicesOpen(false);
    setBrandsOpen(false);
    setSearch(false);
    setChat(false);
  }, [route]);

  useEffect(() => {
    document.body.style.overflow = menu || open || search ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menu, open, search]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch(true);
      }
      if (e.key === "Escape") {
        setSearch(false);
        setMenu(false);
        setOpen(false);
        setServicesOpen(false);
        setBrandsOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  const isBrandFiltered =
    route.name === "shop" && new URLSearchParams(route.query).has("filter_brand");

  return (
    <>
      <div className="grain" aria-hidden />
      <div
        className="progress fixed left-0 top-0 z-[60] w-full"
        style={{ transform: `scaleX(${progress})` }}
      />
      {notice && contactInfo.announcement && (
        <div className="relative z-40 bg-ink text-paper">
          <div className="mx-auto flex max-w-[1400px] items-start gap-4 px-5 py-2.5 text-[0.78rem] leading-relaxed sm:items-center sm:px-8">
            <p className="flex-1">
              <span className="mr-2 uppercase tracking-[0.16em] text-brass-soft">
                Showroom Update
              </span>
              {contactInfo.announcement}
            </p>
            <a
              href={contactInfo.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden shrink-0 text-brass-soft underline-offset-4 hover:underline md:inline"
            >
              Open in Google Maps
            </a>
            <button
              type="button"
              aria-label="Dismiss address notice"
              className="shrink-0 cursor-pointer text-paper/70 hover:text-paper"
              onClick={() => setNotice(false)}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <header
        className={`sticky top-0 z-50 border-b transition-all duration-500 ${
          scrolled
            ? "border-line bg-paper/94 shadow-[0_10px_40px_rgba(23,20,16,0.06)] backdrop-blur-md"
            : "border-transparent bg-paper"
        }`}
      >
        <div className="mx-auto flex h-[72px] max-w-[1400px] items-center gap-4 px-5 sm:px-8">
          <A
            href="/"
            className="flex shrink-0 items-center no-underline"
            aria-label="Soundville home"
          >
            <BrandLogo className="h-7 w-auto sm:h-8" />
          </A>

          <nav className="ml-6 hidden items-center gap-6 xl:flex" aria-label="Primary">
            <A
              href="/"
              className={`nav-link whitespace-nowrap ${route.name === "home" ? "active" : ""}`}
            >
              Home
            </A>
            <A
              href="/about-us/"
              className={`nav-link whitespace-nowrap ${route.name === "about" ? "active" : ""}`}
            >
              About Us
            </A>

            <div
              className="relative"
              onMouseEnter={() => {
                setServicesOpen(true);
                setBrandsOpen(false);
              }}
              onMouseLeave={() => setServicesOpen(false)}
            >
              <div className="inline-flex items-center gap-1">
                <A
                  href="/our-services/"
                  className={`nav-link whitespace-nowrap ${
                    route.name === "service" || route.name === "services" ? "active" : ""
                  }`}
                >
                  Our Services
                </A>
                <button
                  type="button"
                  aria-label="Toggle Our Services menu"
                  aria-expanded={servicesOpen}
                  className="cursor-pointer p-1 text-ink-soft hover:text-ink"
                  onClick={() => setServicesOpen((v) => !v)}
                >
                  <ChevronDown open={servicesOpen} />
                </button>
              </div>
              {servicesOpen && (
                <div className="mega absolute left-1/2 top-full w-[760px] -translate-x-1/3 pt-5">
                  <div className="border border-line bg-paper shadow-[0_30px_80px_rgba(23,20,16,0.14)]">
                    <div className="flex items-center justify-between border-b border-line bg-cream/60 px-6 py-3.5">
                      <span className="text-[0.68rem] font-medium uppercase tracking-[0.2em] text-mist">
                        Our Services · Home Cinema, Stereo HiFi &amp; Multi-Room Audio
                      </span>
                      <A
                        href="/our-services/"
                        onClick={() => setServicesOpen(false)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.14em] text-brass no-underline hover:text-ink"
                      >
                        View Our Services <Arrow />
                      </A>
                    </div>
                    <div className="grid max-h-[65vh] grid-cols-2 gap-px overflow-y-auto bg-line/60 p-1">
                      {navServices.map((m, idx) => {
                        const active = route.name === "service" && route.slug === m.slug;
                        return (
                          <A
                            key={m.id}
                            href={m.path}
                            onClick={() => setServicesOpen(false)}
                            className={`group flex gap-3.5 p-4 no-underline transition-colors ${
                              active ? "bg-cream" : "bg-paper hover:bg-cream/80"
                            }`}
                          >
                            <span className="font-serif text-sm text-brass">
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <span className="min-w-0">
                              <span className="block font-medium text-ink transition-colors group-hover:text-brass">
                                {m.nav}
                              </span>
                              <span className="mt-0.5 block truncate text-[0.72rem] text-mist">
                                {m.eyebrow}
                              </span>
                            </span>
                          </A>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <A
              href="/shop/"
              className={`nav-link whitespace-nowrap ${
                (route.name === "shop" && !isBrandFiltered) || route.name === "product"
                  ? "active"
                  : ""
              }`}
            >
              Products
            </A>

            <div
              className="relative"
              onMouseEnter={() => {
                setBrandsOpen(true);
                setServicesOpen(false);
              }}
              onMouseLeave={() => setBrandsOpen(false)}
            >
              <button
                type="button"
                className={`nav-link inline-flex cursor-pointer items-center gap-1 whitespace-nowrap ${
                  isBrandFiltered ? "active" : ""
                }`}
                aria-expanded={brandsOpen}
                onClick={() => setBrandsOpen((v) => !v)}
              >
                Brands <ChevronDown open={brandsOpen} />
              </button>
              {brandsOpen && (
                <div className="mega absolute left-1/2 top-full w-[520px] -translate-x-1/2 pt-5">
                  <div className="border border-line bg-paper shadow-[0_30px_80px_rgba(23,20,16,0.14)]">
                    <div className="flex items-center justify-between border-b border-line bg-cream/60 px-5 py-3">
                      <span className="text-[0.68rem] font-medium uppercase tracking-[0.2em] text-mist">
                        Elite Audio Brands
                      </span>
                      <A
                        href="/shop/#brands"
                        onClick={() => setBrandsOpen(false)}
                        className="text-xs uppercase tracking-[0.14em] text-brass no-underline hover:text-ink"
                      >
                        All brands →
                      </A>
                    </div>
                    <div className="grid grid-cols-2 gap-px bg-line/60 p-1">
                      {brands.map((b) => {
                        const count = publishedProducts.filter(
                          (p) => p.brand === b.shopBrand,
                        ).length;
                        return (
                          <A
                            key={b.filterSlug}
                            href={b.path}
                            onClick={() => setBrandsOpen(false)}
                            className="group flex items-baseline justify-between gap-3 bg-paper px-4 py-3.5 no-underline transition-colors hover:bg-cream/80"
                          >
                            <span>
                              <span className="block font-medium tracking-[0.04em] text-ink group-hover:text-brass">
                                {b.nav}
                              </span>
                              <span className="mt-0.5 block text-[0.7rem] text-mist">
                                {b.origin}
                              </span>
                            </span>
                            <span className="font-serif text-sm text-brass">{count}</span>
                          </A>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <A
              href="/blog/"
              className={`nav-link whitespace-nowrap ${
                route.name === "blog" || route.name === "article" ? "active" : ""
              }`}
            >
              Blogs
            </A>
            <A
              href="/contact-us/"
              className={`nav-link whitespace-nowrap ${route.name === "contact" ? "active" : ""}`}
            >
              Contact Us
            </A>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <button
              type="button"
              className="btn btn-line hidden !px-3.5 !py-2 sm:inline-flex"
              onClick={() => setSearch(true)}
              aria-label="Search"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                aria-hidden
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" strokeLinecap="round" />
              </svg>
              <span className="hidden 2xl:inline">Search</span>
            </button>
            <a
              className="btn btn-line !px-3 !py-2 md:hidden"
              href={toTelHref(contactInfo.phone)}
            >
              Call
            </a>
            <button
              type="button"
              className="btn btn-dark hidden !px-4 !py-2.5 md:inline-flex"
              onClick={() => openConsult(undefined, "header-cta")}
            >
              Book consultation <Arrow />
            </button>
            <button
              type="button"
              className="btn btn-line !px-3 !py-2 xl:hidden"
              aria-label="Open menu"
              onClick={() => setMenu(true)}
            >
              Menu
            </button>
          </div>
        </div>
      </header>

      {menu && (
        <div className="overlay fixed inset-0 z-[70] bg-paper xl:hidden">
          <div className="flex h-[72px] items-center justify-between border-b border-line px-5">
            <A href="/" className="flex items-center no-underline" aria-label="Soundville home">
              <BrandLogo className="h-7 w-auto" />
            </A>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn btn-line !px-3 !py-2"
                onClick={() => {
                  setMenu(false);
                  setSearch(true);
                }}
              >
                Search
              </button>
              <button
                type="button"
                className="btn btn-line !px-3 !py-2"
                onClick={() => setMenu(false)}
              >
                Close
              </button>
            </div>
          </div>
          <div className="h-[calc(100%-72px)] overflow-y-auto px-6 py-6 pb-20">
            <div className="flex flex-col divide-y divide-line">
              <A href="/" className="py-3.5 font-serif text-2xl no-underline">
                Home
              </A>
              <A href="/about-us/" className="py-3.5 font-serif text-2xl no-underline">
                About Us
              </A>
              <div className="py-3.5">
                <div className="flex items-center justify-between">
                  <A href="/our-services/" className="font-serif text-2xl no-underline">
                    Our Services
                  </A>
                  <button
                    type="button"
                    className="p-2 text-brass"
                    aria-expanded={mobileServices}
                    aria-label="Toggle Our Services"
                    onClick={() => setMobileServices((v) => !v)}
                  >
                    <ChevronDown open={mobileServices} />
                  </button>
                </div>
                {mobileServices && (
                  <ul className="mt-3 space-y-1 border-l border-brass/40 pl-4">
                    <li>
                      <A
                        href="/our-services/"
                        className="block py-1.5 text-sm font-medium text-brass no-underline"
                      >
                        Our Services Overview →
                      </A>
                    </li>
                    {navServices.map((m, idx) => (
                      <li key={m.id}>
                        <A href={m.path} className="flex items-baseline gap-2.5 py-1.5 no-underline">
                          <span className="text-xs text-brass">
                            {String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="text-base text-ink-soft hover:text-ink">{m.nav}</span>
                        </A>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <A href="/shop/" className="py-3.5 font-serif text-2xl no-underline">
                Products
              </A>
              <div className="py-3.5">
                <button
                  type="button"
                  className="flex w-full items-center justify-between font-serif text-2xl"
                  aria-expanded={mobileBrands}
                  onClick={() => setMobileBrands((v) => !v)}
                >
                  <span>Brands</span>
                  <span className="p-2 text-brass">
                    <ChevronDown open={mobileBrands} />
                  </span>
                </button>
                {mobileBrands && (
                  <ul className="mt-3 grid grid-cols-2 gap-2 border-l border-brass/40 pl-4">
                    {brands.map((b) => (
                      <li key={b.filterSlug}>
                        <A href={b.path} className="block py-1.5 text-sm text-ink-soft no-underline">
                          {b.nav}
                        </A>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <A href="/blog/" className="py-3.5 font-serif text-2xl no-underline">
                Blogs
              </A>
              <A href="/contact-us/" className="py-3.5 font-serif text-2xl no-underline">
                Contact Us
              </A>
              <A href="/admin/" className="py-3.5 text-sm uppercase tracking-[0.16em] text-brass no-underline">
                Admin / Studio →
              </A>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                className="btn btn-dark flex-1"
                onClick={() => {
                  setMenu(false);
                  openConsult(undefined, "mobile-menu");
                }}
              >
                Book consultation <Arrow />
              </button>
              <a className="btn btn-line" href={toTelHref(contactInfo.phone)}>
                Call
              </a>
            </div>
          </div>
        </div>
      )}

      {search && <SearchOverlay onClose={() => setSearch(false)} />}

      {open && (
        <div className="overlay fixed inset-0 z-[75] bg-ink/40" onClick={() => setOpen(false)}>
          <aside
            className="drawer ml-auto flex h-full w-full max-w-md flex-col bg-paper shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Book a consultation"
          >
            <div className="flex items-center justify-between border-b border-line px-6 py-5">
              <div>
                <p className="kicker">Soundville</p>
                <h2 className="mt-2 font-serif text-2xl">Book a consultation</h2>
              </div>
              <button
                type="button"
                className="btn btn-line !px-3 !py-2"
                onClick={() => setOpen(false)}
                aria-label="Close"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-6">
              <p className="mb-6 text-sm leading-relaxed text-ink-soft">
                Come for an unhurried demo. No pressure, no jargon — just music, films, and an
                honest conversation about what’s right for your room.
              </p>
              <ConsultForm topic={topic} source={source} id="drawer-consult" />
            </div>
          </aside>
        </div>
      )}

      <EqualizerBar />
      <main>{children}</main>

      <footer className="border-t border-line bg-[#f3ece2]">
        <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-16 sm:px-8 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <A href="/" className="inline-flex items-center no-underline" aria-label="Soundville home">
              <BrandLogo className="h-9 w-auto" />
            </A>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-ink-soft">
              At SoundVille, our expertise lies in delivering premium hi-fi speakers, music systems,
              home entertainment setups, and specialized audio/video equipment.
            </p>
            <div className="mt-6 flex items-center gap-3">
              {contactInfo.facebookUrl && (
                <a
                  href={contactInfo.facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-line !px-3.5 !py-2 !text-[0.7rem]"
                >
                  Facebook
                </a>
              )}
              {contactInfo.instagramUrl && (
                <a
                  href={contactInfo.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-line !px-3.5 !py-2 !text-[0.7rem]"
                >
                  Instagram
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-3">
            <p className="kicker">Our Services</p>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <A
                  href="/our-services/"
                  className="font-medium text-ink no-underline hover:text-brass"
                >
                  All Services
                </A>
              </li>
              {navServices.map((m) => (
                <li key={m.id}>
                  <A href={m.path} className="text-ink-soft no-underline hover:text-brass">
                    {m.nav}
                  </A>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <p className="kicker">Company</p>
            <ul className="mt-4 space-y-2 text-sm">
              <li>
                <A href="/about-us/" className="text-ink-soft no-underline hover:text-brass">
                  About Us
                </A>
              </li>
              <li>
                <A href="/our-services/" className="text-ink-soft no-underline hover:text-brass">
                  Our Services
                </A>
              </li>
              <li>
                <A href="/shop/" className="text-ink-soft no-underline hover:text-brass">
                  Products
                </A>
              </li>
              <li>
                <A href="/blog/" className="text-ink-soft no-underline hover:text-brass">
                  Blogs
                </A>
              </li>
              <li>
                <A href="/contact-us/" className="text-ink-soft no-underline hover:text-brass">
                  Contact Us
                </A>
              </li>
              <li>
                <A href="/privacy-policy/" className="text-ink-soft no-underline hover:text-brass">
                  Privacy Policy
                </A>
              </li>
              <li>
                <A href="/admin/" className="text-ink-soft no-underline hover:text-brass">
                  Admin / Studio
                </A>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <p className="kicker">Contact Us</p>
            <p className="mt-4 text-sm leading-relaxed">
              <span className="font-medium text-ink">Address:</span> {contactInfo.addressNew}
            </p>
            {contactInfo.addressOld && (
              <p className="mt-2 text-xs leading-relaxed text-mist">
                Previously: {contactInfo.addressOld}
                {contactInfo.oldLandmark ? ` (${contactInfo.oldLandmark})` : ""}
              </p>
            )}
            <div className="mt-4 space-y-1 text-sm text-ink-soft">
              <a className="block hover:text-brass" href={`mailto:${contactInfo.email}`}>
                Email: {contactInfo.email}
              </a>
              {contactInfo.emailAlt && (
                <a className="block hover:text-brass" href={`mailto:${contactInfo.emailAlt}`}>
                  Email: {contactInfo.emailAlt}
                </a>
              )}
              <a className="mt-2 block hover:text-brass" href={toTelHref(contactInfo.phone)}>
                Phone: {contactInfo.phone}
              </a>
              {contactInfo.phoneAlt && (
                <a className="block hover:text-brass" href={toTelHref(contactInfo.phoneAlt)}>
                  Phone: {contactInfo.phoneAlt}
                </a>
              )}
            </div>
            <a
              className="btn btn-line mt-5"
              href={contactInfo.mapsUrl}
              target="_blank"
              rel="noreferrer"
            >
              Open in Google Maps <Arrow />
            </a>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-[1400px] flex-col gap-2 px-5 py-5 text-xs text-mist sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p>© All Rights Reserved by Soundville</p>
            <div className="flex flex-wrap items-center gap-4">
              <span>Premium Home Theatre · Smart Audio · Home Cinema</span>
              <span aria-hidden>·</span>
              <A href="/admin/" className="text-ink-soft no-underline hover:text-brass">
                Admin / Studio
              </A>
            </div>
          </div>
        </div>
      </footer>

      <div className="fixed bottom-20 left-5 z-40 flex flex-col items-start gap-3 lg:bottom-6">
        {chat && (
          <div className="chat-pop w-[min(320px,calc(100vw-2.5rem))] border border-line bg-paper p-4 shadow-[0_20px_60px_rgba(23,20,16,0.15)]">
            <p className="text-sm">
              Hi Hello, welcome to <strong>Soundville</strong>
            </p>
            <p className="mt-1 text-xs text-mist">Need help? {contactInfo.phone}</p>
            <button
              type="button"
              className="btn btn-dark mt-4 w-full"
              onClick={() => {
                setChat(false);
                openConsult(undefined, "chat-widget");
              }}
            >
              Book Consultation From Us
            </button>
          </div>
        )}
        <button
          type="button"
          className="btn btn-dark !px-4 !py-2.5 shadow-lg"
          onClick={() => setChat((v) => !v)}
          aria-expanded={chat}
        >
          {chat ? "Close" : "Open Chat"}
        </button>
      </div>
    </>
  );
}

export function Marquee() {
  const items = [...ticker, ...ticker];
  return (
    <div className="marquee" aria-hidden>
      <div className="marquee-track py-3">
        {items.map((t, i) => (
          <span
            key={i}
            className="flex items-center gap-6 px-4 text-[0.72rem] uppercase tracking-[0.22em] text-ink-soft"
          >
            {t}
            <span className="text-brass">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function SectionNav({
  links,
  ctaLabel,
  topic,
}: {
  links: { id: string; label: string }[];
  ctaLabel: string;
  topic: string;
}) {
  return (
    <div className="sticky top-[72px] z-30 border-y border-line bg-paper/92 text-ink backdrop-blur-md">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 py-2.5 sm:px-8">
        <div className="no-scrollbar flex items-center gap-5 overflow-x-auto text-xs uppercase tracking-[0.16em]">
          {links.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => scrollToHash(`#${link.id}`)}
              className="shrink-0 cursor-pointer py-1 text-ink-soft transition-colors hover:text-brass"
            >
              {link.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn-dark hidden shrink-0 !px-3.5 !py-2 !text-[0.7rem] sm:inline-flex"
          onClick={() => openConsult(topic, "service-nav")}
        >
          {ctaLabel}
        </button>
      </div>
    </div>
  );
}

export function ServiceBreadcrumb({
  current,
  dark = false,
}: {
  current: string;
  dark?: boolean;
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex flex-wrap items-center gap-2 text-[0.7rem] uppercase tracking-[0.16em] ${
        dark ? "text-paper/55" : "text-mist"
      }`}
    >
      <A href="/" className="no-underline hover:text-brass">
        Home
      </A>
      <span>/</span>
      <A href="/our-services/" className="no-underline hover:text-brass">
        Our Services
      </A>
      <span>/</span>
      <span className={dark ? "text-brass-soft" : "text-ink"}>{current}</span>
    </nav>
  );
}

export function RelatedServices({ currentId }: { currentId: string }) {
  const { publishedServices } = useCms();
  const others = publishedServices.filter(
    (m) => m.id !== currentId && m.builtinKey !== currentId && m.slug !== currentId,
  );
  if (!others.length) return null;
  return (
    <section className="border-t border-line bg-[#f3ece2] text-ink">
      <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="kicker">Our Services</p>
            <h2 className="mt-3 font-serif text-3xl tracking-tight sm:text-4xl">
              Explore more Soundville services
            </h2>
          </div>
          <A href="/our-services/" className="btn btn-line">
            All Services <Arrow />
          </A>
        </div>
        <div className="mt-8 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
          {others.slice(0, 4).map((m, idx) => (
            <A
              key={m.id}
              href={m.path}
              className="group flex flex-col justify-between bg-paper p-6 no-underline transition-colors duration-300 hover:bg-cream"
            >
              <div>
                <p className="font-serif text-sm text-brass">{String(idx + 1).padStart(2, "0")}</p>
                <h3 className="mt-3 font-serif text-2xl leading-snug text-ink transition-colors group-hover:text-brass">
                  {m.nav}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-mist">{m.eyebrow}</p>
              </div>
              <span className="mt-6 inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-brass">
                Read more <Arrow />
              </span>
            </A>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Faq({
  items,
  dark = false,
}: {
  items: { q: string; a: string }[];
  dark?: boolean;
}) {
  const [open, setOpen] = useState(0);
  return (
    <div
      className={`divide-y border-y ${
        dark ? "divide-white/12 border-white/12" : "divide-line border-line"
      }`}
    >
      {items.map((item, i) => (
        <div key={item.q}>
          <button
            type="button"
            className="flex w-full cursor-pointer items-start justify-between gap-6 py-5 text-left"
            aria-expanded={open === i}
            onClick={() => setOpen(open === i ? -1 : i)}
          >
            <h3 className="font-serif text-xl sm:text-2xl">{item.q}</h3>
            <span
              className={`mt-1 shrink-0 text-xl transition-transform duration-500 ${
                dark ? "text-brass-soft" : "text-brass"
              } ${open === i ? "rotate-45" : ""}`}
            >
              +
            </span>
          </button>
          <div className={`accordion-body ${open === i ? "open" : ""}`}>
            <div>
              <p
                className={`max-w-3xl pb-6 leading-relaxed ${
                  dark ? "text-paper/75" : "text-ink-soft"
                }`}
              >
                {item.a}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Closing({
  id = "contact",
  kicker = "Begin",
  title,
  copy,
  action = "Book a Consultation",
  topic,
  footnote,
}: {
  id?: string;
  kicker?: string;
  title: string;
  copy: string;
  action?: string;
  topic?: string;
  footnote?: string;
}) {
  const { contactInfo } = useCms();
  return (
    <section id={id} className="scroll-mt-24 bg-ink text-paper">
      <div className="mx-auto grid max-w-[1400px] items-end gap-10 px-5 py-20 sm:px-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <p className="kicker text-brass-soft">{kicker}</p>
          <h2 className="mt-4 max-w-3xl font-serif text-4xl leading-[1.05] tracking-tight sm:text-5xl">
            {title}
          </h2>
          <p className="mt-5 max-w-2xl leading-relaxed text-paper/75">{copy}</p>
          {footnote && (
            <p className="mt-6 text-xs uppercase tracking-[0.16em] text-brass-soft/80">
              {footnote}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
          <button
            type="button"
            className="btn btn-light"
            onClick={() => openConsult(topic, "closing-cta")}
          >
            {action} <Arrow />
          </button>
          <a className="btn btn-ghost-light" href={toTelHref(contactInfo.phone)}>
            {contactInfo.phone}
          </a>
        </div>
      </div>
    </section>
  );
}

export function StickyBar({
  label,
  topic,
  action = "Book a Consultation",
}: {
  label: string;
  topic: string;
  action?: string;
}) {
  const { contactInfo } = useCms();
  return (
    <div className="sticky bottom-0 z-30 border-t border-line bg-paper/95 text-ink backdrop-blur">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 py-3 sm:px-8 lg:pl-40">
        <p className="hidden text-sm text-ink-soft sm:block">{label}</p>
        <div className="flex w-full gap-2 sm:w-auto">
          <button
            type="button"
            className="btn btn-dark flex-1 sm:flex-none"
            onClick={() => openConsult(topic, "sticky-bar")}
          >
            {action} <Arrow />
          </button>
          <a className="btn btn-line" href={toTelHref(contactInfo.phone)}>
            Call
          </a>
        </div>
      </div>
    </div>
  );
}
