import { useEffect, useMemo, useState } from "react";
import {
  brandPath,
  buildProductCategoryMap,
  categoryName,
  categoryPath,
  colorToSlug,
  getBrandSlug,
  getProductBrands,
  getProductColors,
  groupLabels,
  parentCategoryMeta,
  resolveBrandName,
  resolveColorName,
  stripHtml,
  type Product,
} from "../catalog";
import { SoundStageShowcase, type StageMode } from "../components/Stage";
import { brands, img, toTelHref, toWhatsAppNumber } from "../data";
import { useCms } from "../store/cms";
import { A, Arrow, Closing, SafeImg, go, openConsult } from "../ui";
import { sanitizeRichHtml } from "../utils/html";

const featuredOrder = [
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
];

function stageModeForFilter(slug?: string, brand?: string): StageMode {
  if (slug) {
    if (
      slug === "amplifiers" ||
      slug === "x-series-av-receivers" ||
      slug === "s-series-av-receivers" ||
      slug === "av-receivers" ||
      slug === "integrated-amplifiers" ||
      slug === "heos-components" ||
      slug === "cd-sacd-players" ||
      slug === "mini-systems"
    ) {
      return "amplifier";
    }
    if (slug === "accessories" || slug === "cables" || slug.endsWith("-cables")) {
      return "accessories";
    }
    if (
      slug === "speakers" ||
      slug === "mini-theatre" ||
      slug.includes("series") ||
      slug.includes("speaker") ||
      slug.includes("woofer")
    ) {
      return "speaker";
    }
  }
  if (brand === "DENON") return "amplifier";
  if (brand === "SVS") return "accessories";
  if (brand === "B&W" || brand === "FYNE AUDIO" || brand === "MARTIN LOGAN" || brand === "TOTEM") {
    return "speaker";
  }
  return "ensemble";
}

function buildCatalogUrl({
  categorySlug,
  brand,
  color,
  search,
  sort,
}: {
  categorySlug?: string;
  brand?: string;
  color?: string;
  search?: string;
  sort?: string;
}) {
  const base = categorySlug ? `/product-category/${categorySlug}/` : "/shop/";
  const params = new URLSearchParams();
  if (brand) params.set("filter_brand", getBrandSlug(brand));
  if (color) params.set("filter_color", colorToSlug(color));
  if (search?.trim()) params.set("s", search.trim());
  if (sort && sort !== "menu_order") params.set("orderby", sort);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

export function ProductCard({
  product,
  index = 0,
  onQuickView,
}: {
  product: Product;
  index?: number;
  onQuickView?: (product: Product) => void;
}) {
  const [first, second] = product.images;
  const detailHref = `/product/${product.slug}/`;

  return (
    <article
      className="product-card group flex h-full flex-col bg-paper"
      style={{ animationDelay: `${Math.min(index, 11) * 45}ms` }}
    >
      <div className="relative overflow-hidden bg-[#eee7dc]">
        <A href={detailHref} className="block aspect-square no-underline">
          <SafeImg
            src={first?.thumbnail || first?.src || img.showroom}
            fallback={img.showroom}
            alt={product.name}
            className={`h-full w-full object-contain p-5 transition duration-700 ease-out group-hover:scale-[1.045] ${
              second ? "group-hover:opacity-0" : ""
            }`}
          />
          {second && (
            <img
              src={second.thumbnail || second.src}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full scale-[1.02] object-contain p-5 opacity-0 transition duration-700 ease-out group-hover:scale-[1.065] group-hover:opacity-100"
            />
          )}
        </A>
        {onQuickView && (
          <button
            type="button"
            className="absolute bottom-3 left-3 right-3 translate-y-2 cursor-pointer bg-ink/92 px-4 py-3 text-[0.68rem] uppercase tracking-[0.18em] text-paper opacity-0 backdrop-blur transition duration-500 hover:bg-brass group-hover:translate-y-0 group-hover:opacity-100 focus:translate-y-0 focus:opacity-100"
            onClick={() => onQuickView(product)}
          >
            Quick overview
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-3 text-[0.65rem] uppercase tracking-[0.16em]">
          <A href={brandPath(product.brand)} className="text-brass no-underline hover:underline">
            {product.brand}
          </A>
          <A
            href={categoryPath(product)}
            className="truncate text-mist no-underline hover:text-ink"
          >
            {categoryName(product)}
          </A>
        </div>
        <A
          href={detailHref}
          className="mt-3 font-serif text-[1.55rem] leading-[1.08] tracking-tight no-underline transition-colors hover:text-brass"
        >
          {product.name}
        </A>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-soft">
          {stripHtml(product.shortDescription)}
        </p>
        <div className="mt-auto pt-5">
          {product.colors.length > 0 && (
            <p className="mb-3 truncate text-xs text-mist">
              Finishes: {product.colors.join(" · ")}
            </p>
          )}
          <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
            <A
              href={detailHref}
              className="inline-flex items-center gap-1.5 text-[0.68rem] font-medium uppercase tracking-[0.16em] text-ink no-underline transition hover:text-brass"
            >
              View specs <Arrow />
            </A>
            <button
              type="button"
              className="cursor-pointer text-[0.68rem] font-medium uppercase tracking-[0.16em] text-brass transition hover:text-ink"
              onClick={() => openConsult(`${product.brand} ${product.name}`, "product-card")}
            >
              Enquire
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const [image, setImage] = useState(0);
  const [finish, setFinish] = useState(product.colors[0] || "");

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const enquiryTopic = `${product.brand} ${product.name}${finish ? ` (${finish})` : ""}`;

  return (
    <div
      className="overlay fixed inset-0 z-[85] grid place-items-center bg-ink/60 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <section
        className="modal-panel relative grid max-h-[94vh] w-full max-w-5xl overflow-y-auto bg-paper shadow-2xl md:grid-cols-2 md:overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label={`${product.name} overview`}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="absolute right-3 top-3 z-10 grid h-10 w-10 cursor-pointer place-items-center rounded-full bg-paper/92 text-lg shadow"
          aria-label="Close overview"
          onClick={onClose}
        >
          ×
        </button>
        <div className="bg-[#eee7dc] p-4 sm:p-6">
          <div className="aspect-square overflow-hidden">
            <SafeImg
              key={image}
              src={product.images[image]?.src || img.showroom}
              fallback={img.showroom}
              alt={product.name}
              loading="eager"
              className="chat-pop h-full w-full object-contain"
            />
          </div>
          {product.images.length > 1 && (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
              {product.images.map((item, index) => (
                <button
                  key={`${item.id || index}-${item.src}`}
                  type="button"
                  className={`h-16 w-16 shrink-0 cursor-pointer border bg-paper/60 p-1 transition ${
                    image === index
                      ? "border-brass"
                      : "border-transparent opacity-65 hover:opacity-100"
                  }`}
                  onClick={() => setImage(index)}
                  aria-label={`View image ${index + 1}`}
                >
                  <img
                    src={item.thumbnail || item.src}
                    alt=""
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="max-h-[94vh] overflow-y-auto p-6 sm:p-9">
          <p className="kicker">
            {product.brand} · {categoryName(product)}
          </p>
          <h2 className="mt-4 font-serif text-4xl leading-none tracking-tight">{product.name}</h2>
          <p className="mt-3 text-xs uppercase tracking-[0.16em] text-mist">
            {groupLabels[product.group]} · Available for custom integration
          </p>
          <div
            className="product-html mt-6 line-clamp-[9] text-sm"
            dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(product.shortDescription) }}
          />
          {product.colors.length > 0 && (
            <div className="mt-6">
              <p className="text-xs uppercase tracking-[0.16em] text-mist">
                Available Finishes · <span className="text-ink">{finish}</span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.colors.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`cursor-pointer border px-3.5 py-2 text-sm transition ${
                      finish === option
                        ? "border-ink bg-ink text-paper"
                        : "border-line hover:border-ink"
                    }`}
                    onClick={() => setFinish(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="mt-8 flex flex-col gap-3">
            <button
              type="button"
              className="btn btn-dark w-full"
              onClick={() => {
                onClose();
                openConsult(enquiryTopic, "product-quick-view");
              }}
            >
              Request Consultation / Demo <Arrow />
            </button>
            <A
              href={`/product/${product.slug}/`}
              className="btn btn-line w-full"
              onClick={onClose}
            >
              Full specifications &amp; details <Arrow />
            </A>
          </div>
        </div>
      </section>
    </div>
  );
}

/**
 * /shop/, /shop/?filter_brand=..., /shop/?filter_color=..., /product-category/<slug>/
 * Preserves Soundville's exact URL structure as a pure solution-website product showcase.
 */
export function ShopPage({
  query = "",
  categorySlug = "",
  page = 1,
}: {
  query?: string;
  categorySlug?: string;
  page?: number;
}) {
  const { publishedProducts: products, contactInfo } = useCms();
  const categoryMap = useMemo(() => buildProductCategoryMap(products), [products]);
  const categoryList = useMemo(
    () => Array.from(categoryMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
    [categoryMap],
  );
  const productBrands = useMemo(() => getProductBrands(products), [products]);
  const productColors = useMemo(() => getProductColors(products), [products]);

  const params = useMemo(() => new URLSearchParams(query), [query]);
  const urlBrand = resolveBrandName(params.get("filter_brand") || "", products);
  const urlColor = resolveColorName(params.get("filter_color") || "", products);
  const urlSearch = params.get("s") || params.get("q") || "";
  const urlSort = params.get("orderby") || "menu_order";
  const perPage = Math.max(9, Number(params.get("per_page") || 24) || 24);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [visible, setVisible] = useState(perPage * page);
  const [quickView, setQuickView] = useState<Product | null>(null);
  const [stageMode, setStageMode] = useState<StageMode>(() =>
    stageModeForFilter(categorySlug, urlBrand),
  );

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    setVisible(perPage * page);
  }, [categorySlug, urlBrand, urlColor, urlSearch, urlSort, perPage, page]);

  useEffect(() => {
    setStageMode(stageModeForFilter(categorySlug, urlBrand));
  }, [categorySlug, urlBrand]);

  const activeCategory = categorySlug ? categoryMap.get(categorySlug) : undefined;
  const activeParent = categorySlug ? parentCategoryMeta[categorySlug] : undefined;
  const activeBrandInfo = urlBrand ? brands.find((b) => b.shopBrand === urlBrand) : undefined;
  const categoryLabel =
    activeCategory?.name ||
    activeParent?.name ||
    (categorySlug
      ? categorySlug
          .split("-")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ")
      : "");

  const applyFilter = (patch: {
    categorySlug?: string;
    brand?: string;
    color?: string;
    search?: string;
    sort?: string;
  }) => {
    const nextUrl = buildCatalogUrl({
      categorySlug: patch.categorySlug !== undefined ? patch.categorySlug : categorySlug,
      brand: patch.brand !== undefined ? patch.brand : urlBrand,
      color: patch.color !== undefined ? patch.color : urlColor,
      search: patch.search !== undefined ? patch.search : searchInput,
      sort: patch.sort !== undefined ? patch.sort : urlSort,
    });
    go(nextUrl, { replace: true, scroll: false });
  };

  const filtered = useMemo(() => {
    const q = searchInput.trim().toLowerCase();

    const matchesCategory = (product: Product) => {
      if (!categorySlug) return true;
      if (activeCategory) return product.categories.some((c) => c.slug === categorySlug);
      if (activeParent?.group) return product.group === activeParent.group;
      if (activeParent?.categorySlugs) {
        return product.categories.some((c) => activeParent.categorySlugs!.includes(c.slug));
      }
      return false;
    };

    const result = products.filter((product) => {
      if (!matchesCategory(product)) return false;
      if (urlBrand && product.brand !== urlBrand) return false;
      if (urlColor && !product.colors.includes(urlColor)) return false;
      if (
        q &&
        !`${product.name} ${product.brand} ${product.categories.map((c) => c.name).join(" ")} ${stripHtml(product.shortDescription)}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...result].sort((a, b) => {
      if (urlSort === "title") return a.name.localeCompare(b.name);
      if (urlSort === "title-desc") return b.name.localeCompare(a.name);
      if (urlSort === "brand") return a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name);
      const ai = featuredOrder.indexOf(a.slug);
      const bi = featuredOrder.indexOf(b.slug);
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      if (ai >= 0 || bi >= 0) return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
      return 0;
    });
  }, [products, categorySlug, activeCategory, activeParent, urlBrand, urlColor, searchInput, urlSort]);

  const cableSlugs = parentCategoryMeta.cables.categorySlugs || [];
  const quickTabs = [
    { label: "All Equipment", href: "/shop/", active: !categorySlug, count: products.length },
    {
      label: "Speakers",
      href: "/product-category/speakers/",
      active: categorySlug === "speakers",
      count: products.filter((p) => p.group === "speakers").length,
    },
    {
      label: "Amplifiers",
      href: "/product-category/amplifiers/",
      active: categorySlug === "amplifiers",
      count: categoryMap.get("amplifiers")?.count || 0,
    },
    {
      label: "X Series AV Receivers",
      href: "/product-category/x-series-av-receivers/",
      active: categorySlug === "x-series-av-receivers",
      count: categoryMap.get("x-series-av-receivers")?.count || 0,
    },
    {
      label: "S Series AV Receivers",
      href: "/product-category/s-series-av-receivers/",
      active: categorySlug === "s-series-av-receivers",
      count: categoryMap.get("s-series-av-receivers")?.count || 0,
    },
    {
      label: "Audio Component",
      href: "/product-category/audio-component/",
      active: categorySlug === "audio-component",
      count: products.filter((p) => p.group === "sources").length,
    },
    {
      label: "Accessories",
      href: "/product-category/accessories/",
      active: categorySlug === "accessories",
      count: categoryMap.get("accessories")?.count || 0,
    },
    {
      label: "Cables",
      href: "/product-category/cables/",
      active: categorySlug === "cables",
      count: products.filter((p) => p.categories.some((c) => cableSlugs.includes(c.slug))).length,
    },
  ];

  const hasFilters = Boolean(categorySlug || urlBrand || urlColor || searchInput);

  return (
    <div>
      {/* Interactive Three.js product stage */}
      <section className="border-b border-white/10 bg-[#100e0c] text-paper">
        <div className="mx-auto grid max-w-[1400px] items-stretch gap-8 px-5 py-9 sm:px-8 sm:py-12 lg:grid-cols-12 lg:gap-10 lg:py-14">
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
            <nav
              aria-label="Breadcrumb"
              className="flex flex-wrap items-center gap-2 text-[0.68rem] uppercase tracking-[0.16em] text-paper/50"
            >
              <A href="/" className="no-underline hover:text-brass-soft">
                Home
              </A>
              <span>/</span>
              {categorySlug ? (
                <>
                  <A href="/shop/" className="no-underline hover:text-brass-soft">
                    Products
                  </A>
                  <span>/</span>
                  <span className="text-brass-soft">{categoryLabel}</span>
                </>
              ) : (
                <span className="text-brass-soft">Products</span>
              )}
            </nav>
            <p className="kicker mt-6 text-brass-soft">
              {activeBrandInfo
                ? `${activeBrandInfo.origin} · ${activeBrandInfo.role}`
                : "Speakers · Amplifiers · Accessories"}
            </p>
            <h1 className="mt-4 font-serif text-[clamp(2.4rem,4vw,4rem)] font-[460] leading-[0.99] tracking-[-0.035em] text-paper [&_em]:font-[460] [&_em]:italic [&_em]:text-brass-soft">
              {activeBrandInfo ? (
                activeBrandInfo.name
              ) : categoryLabel ? (
                categoryLabel
              ) : (
                <>
                  Curated <em>Audio</em> Equipment
                </>
              )}
            </h1>
            <p className="mt-5 max-w-xl leading-relaxed text-paper/75">
              {activeBrandInfo
                ? activeBrandInfo.copy
                : "Explore the reference home theatre systems, speakers, amplifiers, and audio accessories we specify, audition, and install across Noida and Delhi NCR."}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                className="btn btn-light"
                onClick={() =>
                  document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" })
                }
              >
                Browse {filtered.length} products <Arrow />
              </button>
              <button
                type="button"
                className="btn btn-ghost-light"
                onClick={() =>
                  openConsult(activeBrandInfo?.name || categoryLabel || "Product Enquiry", "catalog-hero")
                }
              >
                Book a Demo
              </button>
            </div>
            </div>
            <dl className="mt-10 grid grid-cols-3 gap-4 border-t border-white/12 pt-5">
              {[
                [String(products.length), "Models"],
                [String(categoryList.length), "Series"],
                [String(productBrands.length), "Audio brands"],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="font-serif text-3xl">{value}</dt>
                  <dd className="mt-1 text-[0.65rem] uppercase tracking-[0.16em] text-paper/50">
                    {label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="flex lg:col-span-7">
            <SoundStageShowcase
              mode={stageMode}
              onModeChange={setStageMode}
              variant="catalog"
              className="w-full"
            />
          </div>
        </div>
      </section>

      <section id="catalog" className="mx-auto max-w-[1400px] scroll-mt-20 px-5 pb-20 pt-10 sm:px-8">
        <div className="z-30 -mx-5 border-y border-line bg-paper/95 px-5 py-4 backdrop-blur-md sm:-mx-8 sm:px-8 lg:sticky lg:top-[72px]">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {quickTabs.map((tab) => (
              <A
                key={tab.href}
                href={tab.href}
                className={`btn shrink-0 !py-2 !text-[0.72rem] ${
                  tab.active ? "btn-dark" : "btn-line"
                }`}
              >
                {tab.label}
                <span className="opacity-55">{tab.count}</span>
              </A>
            ))}
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              className="field !py-2.5 text-sm"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search F1-8S, Denon, XLR…"
              aria-label="Search products"
            />
            <select
              className="field !py-2.5 text-sm"
              value={urlBrand}
              onChange={(e) => applyFilter({ brand: e.target.value })}
              aria-label="Filter by brand"
            >
              <option value="">All brands</option>
              {productBrands.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <select
              className="field !py-2.5 text-sm"
              value={activeCategory ? categorySlug : ""}
              onChange={(e) => applyFilter({ categorySlug: e.target.value })}
              aria-label="Filter by category"
            >
              <option value="">All categories ({categoryList.length})</option>
              {categoryList.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name} ({cat.count})
                </option>
              ))}
            </select>
            <select
              className="field !py-2.5 text-sm"
              value={urlColor}
              onChange={(e) => applyFilter({ color: e.target.value })}
              aria-label="Filter by finish"
            >
              <option value="">All finishes</option>
              {productColors.map((color) => (
                <option key={color} value={color}>
                  {color}
                </option>
              ))}
            </select>
            <select
              className="field !py-2.5 text-sm"
              value={urlSort}
              onChange={(e) => applyFilter({ sort: e.target.value })}
              aria-label="Sort products"
            >
              <option value="menu_order">Featured first</option>
              <option value="title">Name A–Z</option>
              <option value="title-desc">Name Z–A</option>
              <option value="brand">Brand A–Z</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 py-7">
          <p className="text-sm text-ink-soft">
            Showing{" "}
            <strong className="text-ink">
              {filtered.length ? `1–${Math.min(visible, filtered.length)}` : "0"}
            </strong>{" "}
            of <strong className="text-ink">{filtered.length}</strong> models
            {categoryLabel && <> · {categoryLabel}</>}
            {urlBrand && <> · {urlBrand}</>}
            {urlColor && <> · {urlColor}</>}
          </p>
          {hasFilters && (
            <button
              type="button"
              className="cursor-pointer text-sm text-brass underline-offset-4 hover:underline"
              onClick={() => {
                setSearchInput("");
                go("/shop/", { scroll: false });
              }}
            >
              Clear filters
            </button>
          )}
        </div>

        {filtered.length ? (
          <div className="grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.slice(0, visible).map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                index={index}
                onQuickView={setQuickView}
              />
            ))}
          </div>
        ) : (
          <div className="border border-line px-6 py-20 text-center">
            <p className="font-serif text-3xl">No equipment matched your selection.</p>
            <button
              type="button"
              className="btn btn-dark mt-6"
              onClick={() => {
                setSearchInput("");
                go("/shop/", { scroll: false });
              }}
            >
              Show all {products.length} products
            </button>
          </div>
        )}

        {visible < filtered.length && (
          <div className="py-12 text-center">
            <button
              type="button"
              className="btn btn-line"
              onClick={() => setVisible((value) => value + 24)}
            >
              Load more products <Arrow />
            </button>
            <p className="mt-3 text-xs text-mist">
              Showing {Math.min(visible, filtered.length)} of {filtered.length}
            </p>
          </div>
        )}
      </section>

      {/* Brands showcase using exact /shop/?filter_brand=... URLs */}
      <section id="brands" className="scroll-mt-24 border-t border-line bg-cream/40">
        <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8">
          <p className="kicker">Brands</p>
          <h2 className="mt-3 font-serif text-4xl tracking-tight">
            Elite audio brands we specify.
          </h2>
          <div className="mt-8 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3">
            {brands.map((b) => {
              const count = products.filter((p) => p.brand === b.shopBrand).length;
              return (
                <A
                  key={b.filterSlug}
                  href={b.path}
                  className="group flex flex-col justify-between bg-paper p-7 no-underline transition-colors hover:bg-cream"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs uppercase tracking-[0.16em] text-mist">
                        {b.origin}
                      </span>
                      <span className="font-serif text-sm text-brass">{count} models</span>
                    </div>
                    <h3 className="mt-3 font-serif text-3xl text-ink transition-colors group-hover:text-brass">
                      {b.nav}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-soft">{b.copy}</p>
                  </div>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.15em] text-brass">
                    Explore {b.nav} <Arrow />
                  </span>
                </A>
              );
            })}
          </div>
        </div>
      </section>

      <Closing
        kicker="Hear it in Sector 8"
        title="Hear it before you decide."
        copy={`Visit the Soundville experience centre at ${contactInfo.addressNew}. Our specialists will help you compare systems, match equipment to your room acoustics, and plan a turnkey installation.`}
        topic="Product Enquiry"
        action="Book a Consultation"
        footnote={`${contactInfo.addressNew} · ${contactInfo.phone}`}
      />
      {quickView && (
        <ProductModal key={quickView.id} product={quickView} onClose={() => setQuickView(null)} />
      )}
    </div>
  );
}

/**
 * /product/<slug>/ — Solution-focused product specification & consultation page
 */
export function ProductDetailPage({ slug }: { slug: string }) {
  const { publishedProducts: products, contactInfo } = useCms();
  const product = products.find((p) => p.slug === slug)!;
  const [image, setImage] = useState(0);
  const [finish, setFinish] = useState(product.colors[0] || "");
  const [tab, setTab] = useState<"details" | "information" | "installation">("details");
  const [lightbox, setLightbox] = useState(false);
  const [quickView, setQuickView] = useState<Product | null>(null);
  const [copied, setCopied] = useState(false);

  const images = product.images.length
    ? product.images
    : [{ id: 0, src: img.showroom, thumbnail: img.showroom, alt: product.name, name: product.name }];

  useEffect(() => {
    if (!lightbox) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightbox(false);
      if (event.key === "ArrowRight") setImage((value) => (value + 1) % images.length);
      if (event.key === "ArrowLeft") {
        setImage((value) => (value - 1 + images.length) % images.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightbox, images.length]);

  const related = useMemo(() => {
    const category = categoryName(product);
    return [...products.filter((item) => item.slug !== slug)]
      .sort((a, b) => {
        const score = (item: Product) =>
          (categoryName(item) === category ? 0 : 2) +
          (item.brand === product.brand ? 0 : 1) +
          (item.group === product.group ? 0 : 4);
        return score(a) - score(b);
      })
      .slice(0, 4);
  }, [products, product, slug]);

  const enquiryTopic = `${product.brand} ${product.name}${finish ? ` (${finish})` : ""}`;
  const waText = `Hello Soundville, I would like to enquire about ${enquiryTopic} and discuss a consultation / demo for my space.`;

  return (
    <div>
      <div className="mx-auto max-w-[1400px] px-5 pt-7 sm:px-8">
        <nav
          className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.14em] text-mist"
          aria-label="Breadcrumb"
        >
          <A href="/" className="no-underline hover:text-brass">
            Home
          </A>
          <span>/</span>
          <A href="/shop/" className="no-underline hover:text-brass">
            Products
          </A>
          <span>/</span>
          <A href={categoryPath(product)} className="no-underline hover:text-brass">
            {categoryName(product)}
          </A>
          <span>/</span>
          <span className="text-ink">{product.name}</span>
        </nav>
      </div>

      <section className="mx-auto grid max-w-[1400px] gap-10 px-5 py-9 sm:px-8 lg:grid-cols-12 lg:gap-14 lg:pb-16">
        <div className="lg:col-span-7">
          <div className="sticky top-24">
            <button
              type="button"
              className="group relative block aspect-square w-full cursor-zoom-in overflow-hidden bg-[#eee7dc] text-left"
              onClick={() => setLightbox(true)}
              aria-label="Open full-screen product gallery"
            >
              <SafeImg
                key={image}
                src={images[image]?.src || img.showroom}
                fallback={img.showroom}
                alt={
                  images[image]?.alt && images[image].alt !== "soundville"
                    ? images[image].alt
                    : product.name
                }
                loading="eager"
                className="chat-pop h-full w-full object-contain p-6 transition duration-700 group-hover:scale-[1.025] sm:p-10"
              />
              <span className="absolute bottom-4 right-4 rounded-full bg-ink/90 px-4 py-2 text-[0.65rem] uppercase tracking-[0.16em] text-paper backdrop-blur">
                {image + 1} / {images.length} · Expand
              </span>
            </button>
            {images.length > 1 && (
              <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
                {images.map((item, index) => (
                  <button
                    key={`${item.id || index}-${item.src}`}
                    type="button"
                    className={`h-20 w-20 shrink-0 cursor-pointer border bg-[#eee7dc] p-1.5 transition duration-300 ${
                      image === index
                        ? "border-brass"
                        : "border-transparent opacity-65 hover:opacity-100"
                    }`}
                    onClick={() => setImage(index)}
                    aria-label={`View product image ${index + 1}`}
                  >
                    <img
                      src={item.thumbnail || item.src}
                      alt=""
                      className="h-full w-full object-contain"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5">
          <p className="kicker">
            <A href={brandPath(product.brand)} className="no-underline hover:text-brass">
              {product.brand}
            </A>
            <span>·</span>
            <A href={categoryPath(product)} className="no-underline hover:text-brass">
              {categoryName(product)}
            </A>
          </p>
          <h1 className="mt-4 font-serif text-5xl leading-[0.98] tracking-tight sm:text-6xl">
            {product.name}
          </h1>
          <p className="mt-4 border-b border-line pb-5 text-xs uppercase tracking-[0.18em] text-mist">
            {groupLabels[product.group]} · Specified &amp; Installed by Soundville
          </p>

          <div
            className="product-html mt-6"
            dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(product.shortDescription) }}
          />

          {product.colors.length > 0 && (
            <fieldset className="mt-7">
              <legend className="text-xs uppercase tracking-[0.16em] text-mist">
                Available Finishes · <span className="text-ink">{finish}</span>
              </legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.colors.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`cursor-pointer border px-4 py-2.5 text-sm transition ${
                      finish === option
                        ? "border-ink bg-ink text-paper"
                        : "border-line hover:border-ink"
                    }`}
                    onClick={() => setFinish(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="mt-8 flex flex-col gap-3">
            <button
              type="button"
              className="btn btn-dark w-full"
              onClick={() => openConsult(enquiryTopic, "product-enquiry")}
            >
              Enquire &amp; Book a Demo <Arrow />
            </button>
            <a
              className="btn btn-brass w-full"
              href={`https://wa.me/${toWhatsAppNumber(contactInfo.phone)}?text=${encodeURIComponent(waText)}`}
              target="_blank"
              rel="noreferrer"
            >
              Discuss on WhatsApp <Arrow />
            </a>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <a className="btn btn-line !px-3 !text-[0.72rem]" href={toTelHref(contactInfo.phone)}>
              Call {contactInfo.phone}
            </a>
            <button
              type="button"
              className="btn btn-line !px-3 !text-[0.72rem]"
              onClick={async () => {
                await navigator.clipboard?.writeText(window.location.href);
                setCopied(true);
              }}
            >
              {copied ? "Link copied" : "Copy link"}
            </button>
          </div>

          <dl className="mt-9 divide-y divide-line border-y border-line text-sm">
            <div className="grid grid-cols-[120px_1fr] gap-4 py-3.5">
              <dt className="text-mist">Brand</dt>
              <dd>
                <A
                  href={brandPath(product.brand)}
                  className="text-brass no-underline hover:underline"
                >
                  {product.brand}
                </A>
              </dd>
            </div>
            <div className="grid grid-cols-[120px_1fr] gap-4 py-3.5">
              <dt className="text-mist">Series</dt>
              <dd className="flex flex-wrap gap-x-2 gap-y-1">
                {product.categories.length ? (
                  product.categories.map((c, idx) => (
                    <span key={c.slug}>
                      <A
                        href={`/product-category/${c.slug}/`}
                        className="text-ink no-underline hover:text-brass"
                      >
                        {c.name}
                      </A>
                      {idx < product.categories.length - 1 ? "," : ""}
                    </span>
                  ))
                ) : (
                  <span>{groupLabels[product.group]}</span>
                )}
              </dd>
            </div>
            <div className="grid grid-cols-[120px_1fr] gap-4 py-3.5">
              <dt className="text-mist">Category</dt>
              <dd>{groupLabels[product.group]}</dd>
            </div>
            {product.colors.length > 0 && (
              <div className="grid grid-cols-[120px_1fr] gap-4 py-3.5">
                <dt className="text-mist">Finishes</dt>
                <dd>{product.colors.join(", ")}</dd>
              </div>
            )}
          </dl>

          <div className="mt-8 grid gap-px bg-line sm:grid-cols-3">
            {[
              ["Listen first", "Sector 8 experience centre"],
              ["Room-matched", "Acoustic design & pairing"],
              ["Turnkey care", "Installation & calibration"],
            ].map(([title, body]) => (
              <div key={title} className="bg-cream/60 p-4">
                <p className="font-serif text-lg">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
          <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-line pb-4">
            {[
              ["details", "Description & Specifications"],
              ["information", "Additional information"],
              ["installation", "Consultation & Installation"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`btn shrink-0 !py-2.5 ${tab === id ? "btn-dark" : "btn-line"}`}
                onClick={() => setTab(id as typeof tab)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="grid gap-10 py-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="kicker">{product.brand}</p>
              <h2 className="mt-3 font-serif text-4xl tracking-tight">
                {tab === "details"
                  ? "Specifications"
                  : tab === "information"
                    ? "Additional information"
                    : "Consultation & Installation"}
              </h2>
            </div>
            <div className="lg:col-span-8">
              {tab === "details" &&
                (product.description ? (
                  <div
                    className="product-html"
                    dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(product.description) }}
                  />
                ) : (
                  <div className="product-html">
                    <p>
                      Contact Soundville at {contactInfo.phone} for the complete technical
                      specification sheet and room-matching guidance for {product.name}.
                    </p>
                  </div>
                ))}
              {tab === "information" && (
                <dl className="divide-y divide-line border-y border-line">
                  {product.attributes.map((attribute) => (
                    <div key={attribute.name} className="grid gap-2 py-5 sm:grid-cols-[220px_1fr]">
                      <dt className="font-medium">{attribute.name}</dt>
                      <dd className="text-ink-soft">{attribute.options.join(", ")}</dd>
                    </div>
                  ))}
                  <div className="grid gap-2 py-5 sm:grid-cols-[220px_1fr]">
                    <dt className="font-medium">Series / Categories</dt>
                    <dd className="text-ink-soft">
                      {product.categories.map((c) => c.name).join(", ") ||
                        groupLabels[product.group]}
                    </dd>
                  </div>
                </dl>
              )}
              {tab === "installation" && (
                <div className="space-y-5 leading-relaxed text-ink-soft">
                  <p>
                    Soundville specifies {product.name} as part of a tailored audio or home cinema
                    solution. Our engineers evaluate your room dimensions, acoustics, and existing
                    components before coordinating placement, concealed cabling, and calibration.
                  </p>
                  <p>
                    Visit our experience centre at {contactInfo.addressNew} for a private listening
                    session, or book an on-site assessment across Noida and Delhi NCR.
                  </p>
                  <button
                    type="button"
                    className="btn btn-dark"
                    onClick={() => openConsult(enquiryTopic, "product-installation")}
                  >
                    Plan this installation <Arrow />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="bg-[#f3ece2]">
          <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="kicker">Explore Further</p>
                <h2 className="mt-3 font-serif text-4xl">Related equipment</h2>
              </div>
              <A href={categoryPath(product)} className="btn btn-line">
                View {categoryName(product)} <Arrow />
              </A>
            </div>
            <div className="mt-9 grid gap-px bg-line sm:grid-cols-2 xl:grid-cols-4">
              {related.map((item, index) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  index={index}
                  onQuickView={setQuickView}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <div className="sticky bottom-0 z-30 border-t border-line bg-paper/95 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3 px-5 py-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-serif text-lg">{product.name}</p>
            <p className="truncate text-xs uppercase tracking-[0.14em] text-mist">
              {product.brand} · {categoryName(product)}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-dark"
            onClick={() => openConsult(enquiryTopic, "product-sticky")}
          >
            Enquire
          </button>
        </div>
      </div>

      {quickView && (
        <ProductModal key={quickView.id} product={quickView} onClose={() => setQuickView(null)} />
      )}
      {lightbox && (
        <div
          className="overlay fixed inset-0 z-[95] bg-[#0d0b09]/97 p-4 text-paper sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} gallery`}
        >
          <div className="mx-auto flex h-full max-w-7xl flex-col">
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs uppercase tracking-[0.18em] text-paper/60">
                {product.brand} · {product.name} · {image + 1}/{images.length}
              </p>
              <button
                type="button"
                className="btn btn-ghost-light !py-2"
                onClick={() => setLightbox(false)}
              >
                Close ×
              </button>
            </div>
            <div className="relative min-h-0 flex-1 py-5">
              <img
                key={image}
                src={images[image]?.src}
                alt={product.name}
                className="chat-pop h-full w-full object-contain"
              />
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    className="absolute left-0 top-1/2 grid h-12 w-12 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/25 bg-black/35 text-2xl backdrop-blur"
                    aria-label="Previous image"
                    onClick={() => setImage((image - 1 + images.length) % images.length)}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    className="absolute right-0 top-1/2 grid h-12 w-12 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/25 bg-black/35 text-2xl backdrop-blur"
                    aria-label="Next image"
                    onClick={() => setImage((image + 1) % images.length)}
                  >
                    ›
                  </button>
                </>
              )}
            </div>
            <div className="no-scrollbar flex justify-start gap-2 overflow-x-auto sm:justify-center">
              {images.map((item, index) => (
                <button
                  key={`${item.id || index}-${item.src}`}
                  type="button"
                  className={`h-16 w-16 shrink-0 cursor-pointer border bg-white/5 p-1 ${
                    image === index ? "border-brass-soft" : "border-transparent opacity-55"
                  }`}
                  onClick={() => setImage(index)}
                >
                  <img
                    src={item.thumbnail || item.src}
                    alt=""
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
