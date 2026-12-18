import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { groupLabels, type Product, type ProductGroup, type ProductImage } from "../catalog";
import {
  SITE_URL,
  type BlogPost,
  type ContactEnquiry,
  type ContactStatus,
  type SeoEntry,
  type SeoPageType,
  type ServiceFaq,
  type ServicePageRecord,
  type ServiceSection,
} from "../data";
import type {
  BlogInput,
  ContactInput,
  ProductInput,
  SeoInput,
  ServiceInput,
} from "../store/cms";
import { ImageField, MultiImageField } from "../components/ImageField";
import {
  formatBlogDate,
  normalizeSeoUrl,
  sanitizeRichHtml,
  slugify,
  toDateInputValue,
  todayDateInput,
} from "../utils/html";

export function AdminModal({
  title,
  subtitle,
  onClose,
  wide = false,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  wide?: boolean;
  children: ReactNode;
}) {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div
      className="overlay fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-ink/60 p-3 backdrop-blur-xs sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal-panel my-auto flex max-h-[92vh] w-full flex-col border border-line bg-paper shadow-2xl ${
          wide ? "max-w-4xl" : "max-w-2xl"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line bg-[#fbf7f1] px-6 py-4">
          <div className="min-w-0">
            <h2 className="truncate font-serif text-2xl tracking-tight text-ink">{title}</h2>
            {subtitle && <p className="mt-0.5 truncate text-xs text-mist">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full border border-line text-sm text-ink-soft hover:border-ink hover:text-ink"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel = "Delete",
  danger = true,
  onConfirm,
  onClose,
}: {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <AdminModal title={title} onClose={onClose}>
      <p className="text-sm leading-relaxed text-ink-soft">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="btn btn-line !px-4 !py-2.5" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          disabled={busy}
          className={`btn !px-4 !py-2.5 ${
            danger ? "bg-red-800 text-white hover:bg-red-900" : "btn-dark"
          }`}
          onClick={async () => {
            setBusy(true);
            try {
              await onConfirm();
              onClose();
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Working…" : confirmLabel}
        </button>
      </div>
    </AdminModal>
  );
}

export function BlogEditorModal({
  initial,
  onSave,
  onClose,
}: {
  initial: BlogPost | null;
  onSave: (data: BlogInput) => Promise<void>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initial?.title || "");
  const [slug, setSlug] = useState(initial?.slug || "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const initialDateValue = initial
    ? toDateInputValue(initial.date || initial.isoDate || initial.publishedDate)
    : todayDateInput();
  const [publishDate, setPublishDate] = useState(initialDateValue);
  const [status, setStatus] = useState<"published" | "draft">(initial?.status || "published");
  const [author, setAuthor] = useState(initial?.author || "admin");
  const [categoriesText, setCategoriesText] = useState(
    initial?.categories.map((c) => c.name).join(", ") || "blog, Home Theatre",
  );
  const [tagsText, setTagsText] = useState(initial?.tags?.map((t) => t.name).join(", ") || "");
  const [image, setImage] = useState(initial?.image || "");
  const [imageAlt, setImageAlt] = useState(initial?.imageAlt || "");
  const [excerpt, setExcerpt] = useState(initial?.excerpt || "");
  const [content, setContent] = useState(initial?.content || "<p></p>");
  const [seoTitle, setSeoTitle] = useState(initial?.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(initial?.seoDescription || "");
  const [metaKeywords, setMetaKeywords] = useState("");
  const [preview, setPreview] = useState(false);
  const [showInlineImg, setShowInlineImg] = useState(false);
  const [inlineImgSrc, setInlineImgSrc] = useState("");
  const [inlineImgAlt, setInlineImgAlt] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertSnippet = (before: string, after = "") => {
    const el = textareaRef.current;
    if (!el) {
      setContent((c) => `${c}\n${before}${after}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || "Text";
    const next = `${content.slice(0, start)}${before}${selected}${after}${content.slice(end)}`;
    setContent(next);
    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  };

  async function handleSubmit(e?: FormEvent) {
    e?.preventDefault();
    if (saving) return;
    setError("");
    const cleanSlug = slugify(slug || title);
    if (!title.trim() || !cleanSlug) return setError("Title and URL slug are required.");
    if (!publishDate || !/^\d{4}-\d{2}-\d{2}$/.test(publishDate)) {
      return setError("Please choose a valid publish date.");
    }
    const categories = categoriesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => {
        const existing = initial?.categories.find(
          (c) => c.name.toLowerCase() === name.toLowerCase(),
        );
        if (existing) return existing;
        const s = slugify(name);
        return { name, slug: s, path: `/category/${s}/` };
      });
    const tags = tagsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => {
        const s = slugify(name);
        return { name, slug: s, path: `/tag/${s}/` };
      });
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        slug: cleanSlug,
        status,
        author: author.trim() || "admin",
        categories,
        tags,
        image: image.trim(),
        imageAlt: (imageAlt || title).trim(),
        excerpt: excerpt.trim(),
        content: sanitizeRichHtml(content),
        seoTitle: (seoTitle || `${title.trim()} - soundville`).trim(),
        seoDescription: seoDescription.trim(),
        metaKeywords: metaKeywords.trim(),
        ...(!initial || publishDate !== initialDateValue
          ? { publishDate: publishDate || todayDateInput() }
          : {}),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save blog post.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminModal
      wide
      title={initial ? "Edit Blog Post" : "New Blog Post"}
      subtitle={`URL: ${SITE_URL}/${slugify(slug || title) || "post-slug"}/ · Title renders as the page's single H1`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="admin-label">Post Title (Single H1) *</label>
            <input
              className="admin-input"
              value={title}
              required
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slugTouched) setSlug(slugify(e.target.value));
              }}
              placeholder="e.g. How to Design a Dolby Atmos Room in Noida"
            />
          </div>
          <div>
            <label className="admin-label">URL Slug *</label>
            <input
              className="admin-input font-mono text-xs"
              value={slug}
              required
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              placeholder="how-to-design-a-dolby-atmos-room"
            />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="admin-label !mb-0" htmlFor="blog-publish-date">
                Publish Date *
              </label>
              <button
                type="button"
                className="cursor-pointer text-[0.68rem] font-medium text-brass hover:underline"
                onClick={() => setPublishDate(todayDateInput())}
              >
                Today
              </button>
            </div>
            <input
              id="blog-publish-date"
              type="date"
              required
              className="admin-input"
              value={publishDate}
              onChange={(e) => setPublishDate(e.target.value)}
            />
            {publishDate && (
              <p className="mt-1 text-[0.68rem] text-mist">
                Displays as: <span className="text-ink-soft">{formatBlogDate(publishDate)}</span>
              </p>
            )}
          </div>
          <div>
            <label className="admin-label">Status</label>
            <select
              className="admin-input"
              value={status}
              onChange={(e) => setStatus(e.target.value as "published" | "draft")}
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
          <div>
            <label className="admin-label">Author</label>
            <input
              className="admin-input"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
            />
          </div>
          <div>
            <label className="admin-label">Categories (comma-separated)</label>
            <input
              className="admin-input"
              value={categoriesText}
              onChange={(e) => setCategoriesText(e.target.value)}
              placeholder="blog, Home Theatre"
            />
          </div>
          <div>
            <label className="admin-label">Tags (comma-separated)</label>
            <input
              className="admin-input"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Home Cinema, Dolby Atmos, Noida"
            />
          </div>
          <div className="sm:col-span-2">
            <ImageField
              label="Featured Image (Upload or Link)"
              value={image}
              onChange={setImage}
              fit="cover"
              placeholder="https://www.soundville.in/wp-content/uploads/..."
            />
          </div>
          <div className="sm:col-span-2">
            <label className="admin-label">Featured Image Alt Text</label>
            <input
              className="admin-input"
              value={imageAlt}
              onChange={(e) => setImageAlt(e.target.value)}
              placeholder="Descriptive alt text for SEO"
            />
          </div>
        </div>

        <div>
          <label className="admin-label">Excerpt</label>
          <textarea
            className="admin-input min-h-18"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Short summary shown on /blog/ and homepage cards…"
          />
        </div>

        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label className="admin-label !mb-0">
              Content HTML{" "}
              <span className="normal-case tracking-normal text-mist">
                (any &lt;h1&gt; is auto-converted to &lt;h2&gt;)
              </span>
            </label>
            <div className="flex flex-wrap items-center gap-1">
              {!preview &&
                [
                  ["H2", "<h2>", "</h2>"],
                  ["H3", "<h3>", "</h3>"],
                  ["P", "<p>", "</p>"],
                  ["B", "<strong>", "</strong>"],
                  ["I", "<em>", "</em>"],
                  ["UL", "<ul>\n  <li>", "</li>\n</ul>"],
                  ["Quote", "<blockquote>", "</blockquote>"],
                  ["Link", '<a href="/home-theatre-solutions/">', "</a>"],
                ].map(([label, b, a]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => insertSnippet(b, a)}
                    className="cursor-pointer rounded border border-line bg-white px-2 py-0.5 text-[0.7rem] font-medium hover:border-brass"
                  >
                    {label}
                  </button>
                ))}
              {!preview && (
                <button
                  type="button"
                  onClick={() => setShowInlineImg((v) => !v)}
                  className={`cursor-pointer rounded border px-2 py-0.5 text-[0.7rem] font-medium transition ${
                    showInlineImg
                      ? "border-brass bg-brass/15 text-brass"
                      : "border-line bg-white hover:border-brass"
                  }`}
                >
                  + Image
                </button>
              )}
              <button
                type="button"
                onClick={() => setPreview((v) => !v)}
                className="ml-1 cursor-pointer rounded bg-ink px-2.5 py-0.5 text-[0.7rem] text-paper"
              >
                {preview ? "Edit HTML" : "Preview"}
              </button>
            </div>
          </div>
          {!preview && showInlineImg && (
            <div className="mb-3 space-y-3 rounded-md border border-brass/35 bg-cream/45 p-3.5">
              <ImageField
                compact
                label="Insert Image into Content"
                value={inlineImgSrc}
                onChange={setInlineImgSrc}
                placeholder="https://..."
              />
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-[180px] flex-1">
                  <label className="admin-label">Alt Text</label>
                  <input
                    className="admin-input !py-1.5 text-xs"
                    value={inlineImgAlt}
                    onChange={(e) => setInlineImgAlt(e.target.value)}
                    placeholder="Describe this image…"
                  />
                </div>
                <button
                  type="button"
                  disabled={!inlineImgSrc.trim()}
                  className="btn btn-dark !px-3.5 !py-2 !text-[0.68rem] disabled:opacity-40"
                  onClick={() => {
                    const safeAlt = (inlineImgAlt || title || "Soundville").replace(/"/g, "&quot;");
                    const tag = `<p><img src="${inlineImgSrc.trim()}" alt="${safeAlt}" /></p>`;
                    const el = textareaRef.current;
                    if (el) {
                      const pos = el.selectionEnd ?? content.length;
                      setContent(`${content.slice(0, pos)}\n${tag}\n${content.slice(pos)}`);
                    } else {
                      setContent(`${content}\n${tag}`);
                    }
                    setInlineImgSrc("");
                    setInlineImgAlt("");
                    setShowInlineImg(false);
                  }}
                >
                  Insert into Post
                </button>
                <button
                  type="button"
                  className="btn btn-line !px-3 !py-2 !text-[0.68rem]"
                  onClick={() => setShowInlineImg(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
          {preview ? (
            <div
              className="product-html max-h-80 overflow-y-auto rounded border border-line bg-white p-5 text-sm"
              dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(content) }}
            />
          ) : (
            <textarea
              ref={textareaRef}
              className="admin-input min-h-60 font-mono text-xs leading-relaxed"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          )}
        </div>

        {!initial && (
          <div className="grid gap-3 rounded border border-line bg-cream/35 p-4 sm:grid-cols-2">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-brass sm:col-span-2">
              Initial SEO Metadata (also editable in Global SEO)
            </p>
            <div>
              <label className="admin-label">Meta Title</label>
              <input
                className="admin-input"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder={`${title || "Post Title"} - soundville`}
              />
            </div>
            <div>
              <label className="admin-label">Meta Keywords</label>
              <input
                className="admin-input"
                value={metaKeywords}
                onChange={(e) => setMetaKeywords(e.target.value)}
                placeholder="home theatre, dolby atmos, noida"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="admin-label">Meta Description</label>
              <textarea
                className="admin-input min-h-16"
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
              />
            </div>
          </div>
        )}

        {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" className="btn btn-line !px-4 !py-2.5" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            className="btn btn-dark !px-5 !py-2.5"
            disabled={saving}
          >
            {saving ? "Saving…" : initial ? "Save Changes" : "Publish Post"}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}

export function ProductEditorModal({
  initial,
  brands,
  onSave,
  onClose,
}: {
  initial: Product | null;
  brands: string[];
  onSave: (data: ProductInput) => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial?.name || "");
  const [slug, setSlug] = useState(initial?.slug || "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [brand, setBrand] = useState(initial?.brand || brands[0] || "B&W");
  const [group, setGroup] = useState<ProductGroup>(initial?.group || "speakers");
  const [status, setStatus] = useState<"published" | "draft">(initial?.status || "published");
  const [featured, setFeatured] = useState(Boolean(initial?.featured));
  const [categoriesText, setCategoriesText] = useState(
    initial?.categories.map((c) => c.name).join(", ") || "",
  );
  const [colorsText, setColorsText] = useState(initial?.colors.join(", ") || "");
  const [images, setImages] = useState<ProductImage[]>(initial?.images || []);
  const [shortDescription, setShortDescription] = useState(initial?.shortDescription || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const addSpecRow = () => {
    const row = "<tr><td>Specification</td><td>Value</td></tr>";
    if (description.includes("</tbody>")) {
      setDescription(description.replace("</tbody>", `  ${row}\n</tbody>`));
    } else {
      setDescription(`${description}\n<table>\n<tbody>\n  ${row}\n</tbody>\n</table>`.trim());
    }
  };

  async function handleSubmit(e?: FormEvent) {
    e?.preventDefault();
    if (saving) return;
    setError("");
    const cleanSlug = slugify(slug || name);
    if (!name.trim() || !brand.trim() || !cleanSlug) {
      return setError("Product name, brand, and slug are required.");
    }
    const colors = colorsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const categories = categoriesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((catName) => {
        const existing = initial?.categories.find(
          (c) => c.name.toLowerCase() === catName.toLowerCase(),
        );
        return existing || { name: catName, slug: slugify(catName) };
      });
    const attributes = [
      { name: "Brand", options: [brand.trim()] },
      ...(colors.length ? [{ name: "Color", options: colors }] : []),
    ];
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        slug: cleanSlug,
        brand: brand.trim(),
        group,
        status,
        featured,
        colors,
        categories,
        attributes,
        images,
        shortDescription: sanitizeRichHtml(shortDescription),
        description: sanitizeRichHtml(description),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save product.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminModal
      wide
      title={initial ? `Edit Product · ${initial.name}` : "New Product"}
      subtitle={`URL: ${SITE_URL}/product/${slugify(slug || name) || "product-slug"}/ · Solution showcase (no price or cart)`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="admin-label">Product Name (Single H1) *</label>
            <input
              className="admin-input"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugTouched) setSlug(slugify(e.target.value));
              }}
              placeholder="e.g. 702 S3"
            />
          </div>
          <div>
            <label className="admin-label">URL Slug *</label>
            <input
              className="admin-input font-mono text-xs"
              required
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              placeholder="702-s3"
            />
          </div>
          <div>
            <label className="admin-label">Brand *</label>
            <input
              className="admin-input"
              list="sv-brands-list"
              required
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
            />
            <datalist id="sv-brands-list">
              {brands.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="admin-label">Group</label>
              <select
                className="admin-input"
                value={group}
                onChange={(e) => setGroup(e.target.value as ProductGroup)}
              >
                {(Object.keys(groupLabels) as ProductGroup[]).map((g) => (
                  <option key={g} value={g}>
                    {groupLabels[g]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="admin-label">Status</label>
              <select
                className="admin-input"
                value={status}
                onChange={(e) => setStatus(e.target.value as "published" | "draft")}
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
          </div>
          <div>
            <label className="admin-label">Series / Categories (comma-separated)</label>
            <input
              className="admin-input"
              value={categoriesText}
              onChange={(e) => setCategoriesText(e.target.value)}
              placeholder="F1 Series, Subwoofers"
            />
          </div>
          <div>
            <label className="admin-label">Available Finishes (comma-separated)</label>
            <input
              className="admin-input"
              value={colorsText}
              onChange={(e) => setColorsText(e.target.value)}
              placeholder="Black, White, Walnut"
            />
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="accent-brass"
          />
          Feature this product at the top of the catalogue
        </label>

        <MultiImageField
          label="Product Images (Upload or Link)"
          items={images}
          fit="contain"
          defaultAlt={name}
          onChange={(next) =>
            setImages(
              next.map((item, i) => ({
                id: item.id ?? Date.now() + i,
                src: item.src,
                thumbnail: item.thumbnail || item.src,
                alt: item.alt || name,
                name: item.name || name,
              })),
            )
          }
        />

        <div>
          <label className="admin-label">Short Overview (HTML or plain text)</label>
          <textarea
            className="admin-input min-h-24 text-xs"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="<p>Concise overview of the loudspeaker or amplifier...</p>"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="admin-label !mb-0">Specifications &amp; Description (HTML)</label>
            <button
              type="button"
              onClick={addSpecRow}
              className="cursor-pointer rounded border border-line bg-white px-2.5 py-1 text-[0.7rem] hover:border-brass"
            >
              + Insert Spec Row
            </button>
          </div>
          <textarea
            className="admin-input min-h-48 font-mono text-xs"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" className="btn btn-line !px-4 !py-2.5" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            className="btn btn-dark !px-5 !py-2.5"
            disabled={saving}
          >
            {saving ? "Saving…" : initial ? "Save Product" : "Create Product"}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}

export function ServiceEditorModal({
  initial,
  nextOrder,
  onSave,
  onClose,
}: {
  initial: ServicePageRecord | null;
  nextOrder: number;
  onSave: (data: ServiceInput) => Promise<void>;
  onClose: () => void;
}) {
  const [nav, setNav] = useState(initial?.nav || "");
  const [slug, setSlug] = useState(initial?.slug || "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [order, setOrder] = useState(initial?.order ?? nextOrder);
  const [showInNav, setShowInNav] = useState(initial?.showInNav ?? true);
  const [status, setStatus] = useState<"published" | "draft">(initial?.status || "published");
  const [theme, setTheme] = useState<"light" | "dark">(initial?.theme || "light");
  const [customized, setCustomized] = useState<boolean>(initial ? initial.customized : true);
  const [eyebrow, setEyebrow] = useState(initial?.eyebrow || "");
  const [title, setTitle] = useState(initial?.title || "");
  const [summary, setSummary] = useState(initial?.summary || "");
  const [introText, setIntroText] = useState(initial?.introText || "");
  const [heroImage, setHeroImage] = useState(initial?.heroImage || "/images/hero-cinema.jpg");
  const [galleryImages, setGalleryImages] = useState<string[]>(initial?.galleryImages || []);
  const [sections, setSections] = useState<ServiceSection[]>(
    initial?.sections || [
      {
        id: "sec-1",
        kicker: "01 · Overview",
        heading: "Tailored for your space.",
        body: "",
        bullets: [],
        variant: "paper",
      },
    ],
  );
  const [contentHtml, setContentHtml] = useState(initial?.contentHtml || "");
  const [faqs, setFaqs] = useState<ServiceFaq[]>(initial?.faqs || []);
  const [ctaKicker, setCtaKicker] = useState(initial?.ctaKicker || "Book a Consultation");
  const [ctaTitle, setCtaTitle] = useState(initial?.ctaTitle || "Let's design your room.");
  const [ctaCopy, setCtaCopy] = useState(
    initial?.ctaCopy ||
      "Book a personal consultation at our Noida experience centre, or invite us to assess your space.",
  );
  const [ctaAction, setCtaAction] = useState(initial?.ctaAction || "Book a Consultation");
  const [tab, setTab] = useState<"basics" | "sections" | "faqs" | "cta">("basics");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const markCustom = () => {
    if (initial?.builtinKey && !customized) setCustomized(true);
  };

  async function handleSubmit(e?: FormEvent) {
    e?.preventDefault();
    if (saving) return;
    setError("");
    const cleanSlug = slugify(slug || nav);
    if (!nav.trim() || !title.trim() || !cleanSlug) {
      return setError("Menu label, H1 title, and URL slug are required.");
    }
    setSaving(true);
    try {
      await onSave({
        builtinKey: initial?.builtinKey || "",
        customized: initial?.builtinKey ? customized : true,
        nav: nav.trim(),
        slug: cleanSlug,
        order: Number(order) || 1,
        showInNav,
        status,
        theme,
        eyebrow: eyebrow.trim(),
        title: title.trim(),
        summary: (summary || introText).trim(),
        introText: (introText || summary).trim(),
        heroImage: heroImage.trim(),
        galleryImages: galleryImages.map((s) => s.trim()).filter(Boolean),
        sections: sections
          .filter((s) => s.heading.trim())
          .map((s) => ({
            ...s,
            kicker: s.kicker.trim(),
            heading: s.heading.trim(),
            body: s.body.trim(),
            bullets: s.bullets.map((b) => b.trim()).filter(Boolean),
          })),
        contentHtml: sanitizeRichHtml(contentHtml),
        faqs: faqs.filter((f) => f.q.trim() && f.a.trim()),
        ctaKicker: ctaKicker.trim(),
        ctaTitle: ctaTitle.trim(),
        ctaCopy: ctaCopy.trim(),
        ctaAction: ctaAction.trim() || "Book a Consultation",
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save service page.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminModal
      wide
      title={initial ? `Edit Service · ${initial.nav}` : "New Service Page"}
      subtitle={`URL: ${SITE_URL}/${slugify(slug || nav) || "service-slug"}/ · Enforces single H1`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap gap-1.5 border-b border-line pb-3">
          {(
            [
              ["basics", "Hero & Settings"],
              ["sections", `Sections (${sections.length})`],
              ["faqs", `FAQs (${faqs.length})`],
              ["cta", "CTA & Extra HTML"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.12em] transition ${
                tab === id ? "bg-ink text-paper" : "border border-line text-ink-soft hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {initial?.builtinKey && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-brass/35 bg-cream/55 px-4 py-2.5 text-xs">
            <span className="text-ink-soft">
              Render mode:{" "}
              <strong className="text-ink">
                {customized ? "Custom CMS Sections (live edits active)" : "Original Editorial Layout"}
              </strong>
            </span>
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-brass">
              <input
                type="checkbox"
                checked={customized}
                onChange={(e) => setCustomized(e.target.checked)}
                className="accent-brass"
              />
              Use edited CMS layout
            </label>
          </div>
        )}

        {tab === "basics" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="admin-label">Dropdown / Menu Label *</label>
              <input
                className="admin-input"
                required
                value={nav}
                onChange={(e) => {
                  setNav(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                  if (!title) setTitle(e.target.value);
                }}
                placeholder="e.g. Acoustic Treatment"
              />
            </div>
            <div>
              <label className="admin-label">URL Slug *</label>
              <input
                className="admin-input font-mono text-xs"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                placeholder="acoustic-treatment-noida"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="admin-label">Page Heading (Single H1) *</label>
              <input
                className="admin-input"
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  markCustom();
                }}
                placeholder="Main H1 headline for this service page"
              />
            </div>
            <div>
              <label className="admin-label">Eyebrow / Kicker</label>
              <input
                className="admin-input"
                value={eyebrow}
                onChange={(e) => {
                  setEyebrow(e.target.value);
                  markCustom();
                }}
                placeholder="Acoustics · Calibration · Noida"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="admin-label">Order</label>
                <input
                  type="number"
                  min={1}
                  className="admin-input"
                  value={order}
                  onChange={(e) => setOrder(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="admin-label">Theme</label>
                <select
                  className="admin-input"
                  value={theme}
                  onChange={(e) => {
                    setTheme(e.target.value as "light" | "dark");
                    markCustom();
                  }}
                >
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>
              <div>
                <label className="admin-label">Status</label>
                <select
                  className="admin-input"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "published" | "draft")}
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-ink-soft">
                <input
                  type="checkbox"
                  checked={showInNav}
                  onChange={(e) => setShowInNav(e.target.checked)}
                  className="accent-brass"
                />
                Show inside the &ldquo;Our Services&rdquo; header dropdown &amp; footer
              </label>
            </div>
            <div className="sm:col-span-2">
              <label className="admin-label">Short Summary (cards &amp; listings)</label>
              <textarea
                className="admin-input min-h-18"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="admin-label">Hero Intro Paragraphs (blank line = new paragraph)</label>
              <textarea
                className="admin-input min-h-24"
                value={introText}
                onChange={(e) => {
                  setIntroText(e.target.value);
                  markCustom();
                }}
              />
            </div>
            <div className="sm:col-span-2">
              <ImageField
                label="Hero Image (Upload or Link)"
                value={heroImage}
                fit="cover"
                onChange={(next) => {
                  setHeroImage(next);
                  markCustom();
                }}
                placeholder="/images/hero-cinema.jpg or https://..."
              />
            </div>
            <div className="sm:col-span-2">
              <MultiImageField
                label="Gallery Images (Upload or Link)"
                items={galleryImages.map((src, i) => ({ id: i, src, thumbnail: src, alt: nav }))}
                fit="cover"
                defaultAlt={nav}
                onChange={(next) => {
                  setGalleryImages(next.map((item) => item.src));
                  markCustom();
                }}
              />
            </div>
          </div>
        )}

        {tab === "sections" && (
          <div className="space-y-4">
            <p className="text-xs text-mist">
              Every section heading renders as an <code>&lt;h2&gt;</code>. For bullet cards, write
              one item per line (use <code>Title — Description</code> for titled cards).
            </p>
            {sections.map((sec, idx) => (
              <div key={sec.id} className="space-y-3 rounded border border-line bg-white/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium uppercase tracking-[0.14em] text-brass">
                    Section {idx + 1}
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      disabled={idx === 0}
                      className="cursor-pointer px-1.5 py-0.5 text-mist hover:text-ink disabled:opacity-30"
                      onClick={() => {
                        markCustom();
                        setSections((cur) => {
                          const c = [...cur];
                          [c[idx - 1], c[idx]] = [c[idx], c[idx - 1]];
                          return c;
                        });
                      }}
                    >
                      ↑ Up
                    </button>
                    <button
                      type="button"
                      disabled={idx === sections.length - 1}
                      className="cursor-pointer px-1.5 py-0.5 text-mist hover:text-ink disabled:opacity-30"
                      onClick={() => {
                        markCustom();
                        setSections((cur) => {
                          const c = [...cur];
                          [c[idx + 1], c[idx]] = [c[idx], c[idx + 1]];
                          return c;
                        });
                      }}
                    >
                      ↓ Down
                    </button>
                    <button
                      type="button"
                      className="cursor-pointer text-red-700 hover:underline"
                      onClick={() => {
                        markCustom();
                        setSections((cur) => cur.filter((_, i) => i !== idx));
                      }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="admin-label">Kicker</label>
                    <input
                      className="admin-input"
                      value={sec.kicker}
                      onChange={(e) => {
                        markCustom();
                        const v = e.target.value;
                        setSections((cur) => cur.map((s, i) => (i === idx ? { ...s, kicker: v } : s)));
                      }}
                    />
                  </div>
                  <div>
                    <label className="admin-label">Heading (H2) *</label>
                    <input
                      className="admin-input"
                      value={sec.heading}
                      onChange={(e) => {
                        markCustom();
                        const v = e.target.value;
                        setSections((cur) => cur.map((s, i) => (i === idx ? { ...s, heading: v } : s)));
                      }}
                    />
                  </div>
                  <div>
                    <label className="admin-label">Band Style</label>
                    <select
                      className="admin-input"
                      value={sec.variant}
                      onChange={(e) => {
                        markCustom();
                        const v = e.target.value as ServiceSection["variant"];
                        setSections((cur) => cur.map((s, i) => (i === idx ? { ...s, variant: v } : s)));
                      }}
                    >
                      <option value="paper">Paper (light)</option>
                      <option value="cream">Cream (warm)</option>
                      <option value="dark">Obsidian (dark)</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="admin-label">Body Paragraphs</label>
                  <textarea
                    className="admin-input min-h-20 text-xs"
                    value={sec.body}
                    onChange={(e) => {
                      markCustom();
                      const v = e.target.value;
                      setSections((cur) => cur.map((s, i) => (i === idx ? { ...s, body: v } : s)));
                    }}
                  />
                </div>
                <div>
                  <label className="admin-label">Cards / Bullets (one per line)</label>
                  <textarea
                    className="admin-input min-h-20 text-xs"
                    value={sec.bullets.join("\n")}
                    onChange={(e) => {
                      markCustom();
                      const v = e.target.value.split("\n");
                      setSections((cur) => cur.map((s, i) => (i === idx ? { ...s, bullets: v } : s)));
                    }}
                  />
                </div>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-line !px-4 !py-2"
              onClick={() => {
                markCustom();
                setSections((cur) => [
                  ...cur,
                  {
                    id: `sec-${Date.now()}`,
                    kicker: `0${cur.length + 1}`,
                    heading: "New Section",
                    body: "",
                    bullets: [],
                    variant: cur.length % 2 === 1 ? "cream" : "paper",
                  },
                ]);
              }}
            >
              + Add Section
            </button>
          </div>
        )}

        {tab === "faqs" && (
          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div key={idx} className="space-y-2 rounded border border-line bg-white/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-[0.14em] text-brass">
                    FAQ {idx + 1}
                  </span>
                  <button
                    type="button"
                    className="cursor-pointer text-xs text-red-700 hover:underline"
                    onClick={() => {
                      markCustom();
                      setFaqs((cur) => cur.filter((_, i) => i !== idx));
                    }}
                  >
                    Remove
                  </button>
                </div>
                <input
                  className="admin-input"
                  placeholder="Question"
                  value={faq.q}
                  onChange={(e) => {
                    markCustom();
                    const v = e.target.value;
                    setFaqs((cur) => cur.map((f, i) => (i === idx ? { ...f, q: v } : f)));
                  }}
                />
                <textarea
                  className="admin-input min-h-18 text-xs"
                  placeholder="Answer"
                  value={faq.a}
                  onChange={(e) => {
                    markCustom();
                    const v = e.target.value;
                    setFaqs((cur) => cur.map((f, i) => (i === idx ? { ...f, a: v } : f)));
                  }}
                />
              </div>
            ))}
            <button
              type="button"
              className="btn btn-line !px-4 !py-2"
              onClick={() => {
                markCustom();
                setFaqs((cur) => [...cur, { q: "", a: "" }]);
              }}
            >
              + Add FAQ
            </button>
          </div>
        )}

        {tab === "cta" && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="admin-label">CTA Kicker</label>
                <input
                  className="admin-input"
                  value={ctaKicker}
                  onChange={(e) => {
                    setCtaKicker(e.target.value);
                    markCustom();
                  }}
                />
              </div>
              <div>
                <label className="admin-label">CTA Button Label</label>
                <input
                  className="admin-input"
                  value={ctaAction}
                  onChange={(e) => {
                    setCtaAction(e.target.value);
                    markCustom();
                  }}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="admin-label">CTA Heading (H2)</label>
                <input
                  className="admin-input"
                  value={ctaTitle}
                  onChange={(e) => {
                    setCtaTitle(e.target.value);
                    markCustom();
                  }}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="admin-label">CTA Copy</label>
                <textarea
                  className="admin-input min-h-20"
                  value={ctaCopy}
                  onChange={(e) => {
                    setCtaCopy(e.target.value);
                    markCustom();
                  }}
                />
              </div>
            </div>
            <div>
              <label className="admin-label">
                Optional Extra HTML Block (any &lt;h1&gt; is converted to &lt;h2&gt;)
              </label>
              <textarea
                className="admin-input min-h-36 font-mono text-xs"
                value={contentHtml}
                onChange={(e) => {
                  setContentHtml(e.target.value);
                  markCustom();
                }}
                placeholder="<h2>Additional Details</h2><p>...</p>"
              />
            </div>
          </div>
        )}

        {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" className="btn btn-line !px-4 !py-2.5" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            className="btn btn-dark !px-5 !py-2.5"
            disabled={saving}
          >
            {saving ? "Saving…" : initial ? "Save Service Page" : "Create Service Page"}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}

export function ContactEditorModal({
  initial,
  onSave,
  onClose,
}: {
  initial: ContactEnquiry | null;
  onSave: (data: ContactInput) => Promise<void>;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial?.name || "");
  const [email, setEmail] = useState(initial?.email || "");
  const [phone, setPhone] = useState(initial?.phone || "");
  const [subject, setSubject] = useState(initial?.subject || "Home Theatre Solutions");
  const [city, setCity] = useState(initial?.city || "Noida");
  const [status, setStatus] = useState<ContactStatus>(initial?.status || "new");
  const [message, setMessage] = useState(initial?.message || "");
  const [adminNotes, setAdminNotes] = useState(initial?.adminNotes || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e?: FormEvent) {
    e?.preventDefault();
    if (saving) return;
    setError("");
    if (name.trim().length < 2) return setError("Please enter a valid name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError("Please enter a valid email address.");
    }
    setSaving(true);
    try {
      await onSave({
        name,
        email,
        phone,
        subject,
        city,
        status,
        message,
        adminNotes,
        source: initial?.source || "admin",
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save enquiry.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminModal
      title={initial ? `Enquiry · ${initial.name}` : "New Contact Enquiry"}
      subtitle={
        initial
          ? `Source: ${initial.source} · Received ${new Date(initial.createdAt).toLocaleString()}`
          : "Log a walk-in, phone, or WhatsApp consultation enquiry"
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="admin-label">Name *</label>
            <input className="admin-input" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="admin-label">Email *</label>
            <input className="admin-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="admin-label">Phone</label>
            <input className="admin-input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div>
            <label className="admin-label">City</label>
            <input className="admin-input" value={city} onChange={(e) => setCity(e.target.value)} />
          </div>
          <div>
            <label className="admin-label">Subject / Solution</label>
            <input className="admin-input" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div>
            <label className="admin-label">Status</label>
            <select
              className="admin-input"
              value={status}
              onChange={(e) => setStatus(e.target.value as ContactStatus)}
            >
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="scheduled">Demo Scheduled</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>
        <div>
          <label className="admin-label">Client Message</label>
          <textarea className="admin-input min-h-24" value={message} onChange={(e) => setMessage(e.target.value)} />
        </div>
        <div>
          <label className="admin-label">Internal Admin Notes</label>
          <textarea
            className="admin-input min-h-20"
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder="Follow-up date, room dimensions, recommended brands…"
          />
        </div>
        {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" className="btn btn-line !px-4 !py-2.5" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            className="btn btn-dark !px-5 !py-2.5"
            disabled={saving}
          >
            {saving ? "Saving…" : initial ? "Update Enquiry" : "Create Enquiry"}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}

const SEO_TYPES: SeoPageType[] = [
  "page",
  "service",
  "blog",
  "product",
  "product-category",
  "blog-category",
  "tag",
  "archive",
  "custom",
];

export function SeoEditorModal({
  initial,
  presetUrl = "",
  onSave,
  onClose,
}: {
  initial: SeoEntry | null;
  presetUrl?: string;
  onSave: (data: SeoInput) => Promise<void>;
  onClose: () => void;
}) {
  const [url, setUrl] = useState(initial?.url || presetUrl || "/");
  const [pageType, setPageType] = useState<SeoPageType>(initial?.pageType || "custom");
  const [label, setLabel] = useState(initial?.label || "");
  const [metaTitle, setMetaTitle] = useState(initial?.metaTitle || "");
  const [metaDescription, setMetaDescription] = useState(initial?.metaDescription || "");
  const [canonical, setCanonical] = useState(
    initial?.canonical || (presetUrl ? `${SITE_URL}${normalizeSeoUrl(presetUrl)}` : ""),
  );
  const [metaKeywords, setMetaKeywords] = useState(initial?.metaKeywords || "");
  const [robots, setRobots] = useState(
    initial?.robots || "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
  );
  const [ogTitle, setOgTitle] = useState(initial?.ogTitle || "");
  const [ogDescription, setOgDescription] = useState(initial?.ogDescription || "");
  const [ogImage, setOgImage] = useState(initial?.ogImage || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const normalizedUrl = normalizeSeoUrl(url);
  const effectiveCanonical = canonical.trim() || `${SITE_URL}${normalizedUrl}`;
  const titleLen = metaTitle.trim().length;
  const descLen = metaDescription.trim().length;

  async function handleSubmit(e?: FormEvent) {
    e?.preventDefault();
    if (saving) return;
    setError("");
    if (!url.trim()) return setError("Page URL is required.");
    setSaving(true);
    try {
      await onSave({
        url: normalizedUrl,
        pageType,
        label: label.trim() || normalizedUrl,
        metaTitle,
        metaDescription,
        canonical: effectiveCanonical,
        metaKeywords,
        robots,
        ogTitle,
        ogDescription,
        ogImage,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save SEO record.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminModal
      wide
      title={initial ? "Edit Page SEO" : "Add Page URL to Global SEO"}
      subtitle={`Normalized path: ${normalizedUrl}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <label className="admin-label">Page URL (path or full soundville.in URL) *</label>
            <input
              className="admin-input font-mono text-xs"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="/home-theatre-solutions/ or /shop/?filter_brand=bw"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="admin-label">Page Type</label>
            <select
              className="admin-input"
              value={pageType}
              onChange={(e) => setPageType(e.target.value as SeoPageType)}
            >
              {SEO_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className="admin-label">Label</label>
            <input
              className="admin-input"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Page name"
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="admin-label !mb-0">Meta Title</label>
            <span
              className={`text-[0.7rem] ${
                titleLen >= 45 && titleLen <= 65
                  ? "text-emerald-700"
                  : titleLen > 65
                    ? "text-amber-700"
                    : "text-mist"
              }`}
            >
              {titleLen} chars (recommended 50–60)
            </span>
          </div>
          <input
            className="admin-input"
            value={metaTitle}
            onChange={(e) => setMetaTitle(e.target.value)}
            placeholder="Soundville | Page Title"
          />
        </div>

        <div>
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <label className="admin-label !mb-0">Meta Description</label>
            <div className="flex items-center gap-3">
              {!metaDescription && ogDescription && (
                <button
                  type="button"
                  className="cursor-pointer text-[0.7rem] font-medium text-brass underline-offset-2 hover:underline"
                  onClick={() => setMetaDescription(ogDescription.slice(0, 160).trim())}
                >
                  Copy from live OG description
                </button>
              )}
              <span
                className={`text-[0.7rem] ${
                  descLen >= 110 && descLen <= 165
                    ? "text-emerald-700"
                    : descLen > 165
                      ? "text-amber-700"
                      : "text-mist"
                }`}
              >
                {descLen} chars (recommended 120–160)
              </span>
            </div>
          </div>
          <textarea
            className="admin-input min-h-20"
            value={metaDescription}
            onChange={(e) => setMetaDescription(e.target.value)}
            placeholder="Concise, keyword-rich description for search results…"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="admin-label !mb-0">Canonical URL</label>
              <button
                type="button"
                className="cursor-pointer text-[0.68rem] text-brass hover:underline"
                onClick={() => setCanonical(`${SITE_URL}${normalizedUrl}`)}
              >
                Use self-canonical
              </button>
            </div>
            <input
              className="admin-input font-mono text-xs"
              value={canonical}
              onChange={(e) => setCanonical(e.target.value)}
              placeholder={`${SITE_URL}${normalizedUrl}`}
            />
          </div>
          <div>
            <label className="admin-label">Robots Directive</label>
            <input
              className="admin-input font-mono text-xs"
              value={robots}
              onChange={(e) => setRobots(e.target.value)}
              placeholder="index, follow"
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <label className="admin-label !mb-0">Meta Keywords (comma-separated)</label>
            {initial?.liveTags && initial.liveTags.length > 0 && (
              <button
                type="button"
                className="cursor-pointer text-[0.7rem] font-medium text-brass underline-offset-2 hover:underline"
                onClick={() => setMetaKeywords(initial.liveTags.join(", "))}
              >
                Use live WP tags ({initial.liveTags.length})
              </button>
            )}
          </div>
          <textarea
            className="admin-input min-h-16"
            value={metaKeywords}
            onChange={(e) => setMetaKeywords(e.target.value)}
            placeholder="home theatre noida, luxury home cinema, dolby atmos installation"
          />
          {initial?.liveTags && initial.liveTags.length > 0 && (
            <p className="mt-1 text-[0.72rem] text-mist">
              Scraped live WordPress tags: {initial.liveTags.join(", ")}
            </p>
          )}
        </div>

        <details className="rounded border border-line bg-white/50 p-3">
          <summary className="cursor-pointer text-xs font-medium uppercase tracking-[0.14em] text-ink-soft">
            Open Graph (Social Sharing) Overrides
          </summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="admin-label">OG Title</label>
              <input className="admin-input" value={ogTitle} onChange={(e) => setOgTitle(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <ImageField
                compact
                label="OG Image (Upload or Link)"
                value={ogImage}
                onChange={setOgImage}
                placeholder="https://www.soundville.in/wp-content/uploads/..."
                hint="For external social crawlers (WhatsApp/Facebook/X), use a public https:// link or upload while connected to the Express backend."
              />
            </div>
            <div className="sm:col-span-2">
              <label className="admin-label">OG Description</label>
              <textarea
                className="admin-input min-h-16 text-xs"
                value={ogDescription}
                onChange={(e) => setOgDescription(e.target.value)}
              />
            </div>
          </div>
        </details>

        {/* Live Google SERP Preview */}
        <div className="rounded border border-line bg-white p-4">
          <p className="text-[0.65rem] font-medium uppercase tracking-[0.16em] text-mist">
            Search Result Preview
          </p>
          <p className="mt-2 truncate text-xs text-emerald-800">{effectiveCanonical}</p>
          <p className="mt-0.5 truncate text-lg text-[#1a0dab]">
            {metaTitle || "Untitled Page — Soundville"}
          </p>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#4d5156]">
            {metaDescription || "No meta description set yet — add one above for search snippets."}
          </p>
        </div>

        {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" className="btn btn-line !px-4 !py-2.5" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleSubmit()}
            className="btn btn-dark !px-5 !py-2.5"
            disabled={saving}
          >
            {saving ? "Saving…" : initial ? "Update SEO" : "Add SEO Record"}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}

export function PasswordModal({
  onSave,
  onClose,
}: {
  onSave: (current: string, next: string) => Promise<void>;
  onClose: () => void;
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    if (saving) return;
    setError("");
    if (!current) return setError("Please enter your current password.");
    if (next.length < 8) return setError("New password must be at least 8 characters.");
    if (next !== confirm) return setError("New passwords do not match.");
    setSaving(true);
    try {
      await onSave(current, next);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminModal title="Change Admin Password" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="admin-label">Current Password</label>
          <input
            type="password"
            required
            className="admin-input"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </div>
        <div>
          <label className="admin-label">New Password (min 8 characters)</label>
          <input
            type="password"
            required
            minLength={8}
            className="admin-input"
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </div>
        <div>
          <label className="admin-label">Confirm New Password</label>
          <input
            type="password"
            required
            className="admin-input"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        {error && <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button type="button" className="btn btn-line !px-4 !py-2.5" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            className="btn btn-dark !px-5 !py-2.5"
            disabled={saving}
          >
            {saving ? "Updating…" : "Update Password"}
          </button>
        </div>
      </form>
    </AdminModal>
  );
}

export function MongoSchemaModal({
  mode,
  dbName,
  onRecheck,
  onClose,
}: {
  mode: string;
  dbName: string;
  onRecheck: () => Promise<void>;
  onClose: () => void;
}) {
  const collections = [
    ["admin_users", "server/models/AdminUser.js", "name, email (unique), passwordHash (bcrypt), role, isActive, lastLoginAt"],
    ["blogs", "server/models/Blog.js", "title, slug (unique), path, date, publishedDate, publishedAt (Date), isoDate, modifiedDate, excerpt, content, image, author, status, categories[], tags[], seoTitle, seoDescription"],
    ["uploads (disk)", "server/routes/uploads.js", "POST /api/uploads (multipart or base64, max 10 MB) -> served at /uploads/<filename>; falls back to optimized browser data URL + IndexedDB in preview mode"],
    ["products", "server/models/Product.js", "name, slug (unique), group, brand, colors[], categories[], attributes[], shortDescription, description, images[], featured, status (no price/cart/stock)"],
    ["service_pages", "server/models/ServicePage.js", "slug (unique), path (unique), nav, order, showInNav, status, theme, eyebrow, title (H1), introText, heroImage, galleryImages[], sections[], contentHtml, faqs[], cta*"],
    ["contacts", "server/models/Contact.js", "name, email, phone, subject, city, message, source, status (new|contacted|scheduled|closed), adminNotes"],
    ["seo_meta", "server/models/SeoMeta.js", "url (unique), pageType, label, metaTitle, metaDescription, canonical, metaKeywords, liveTags[], robots, ogTitle, ogDescription, ogImage"],
    ["site_settings", "server/models/SiteSetting.js", "key ('contact'), phone, phoneAlt, email, emailAlt, addressNew, addressOld, oldLandmark, mapsUrl, mapEmbedUrl, facebookUrl, instagramUrl, announcement"],
  ];
  return (
    <AdminModal
      wide
      title="MongoDB Schema & Backend API"
      subtitle={
        mode === "api"
          ? `Connected to MongoDB database "${dbName}"`
          : "Running in Local Preview Store (browser-persisted). Start Express + MongoDB to persist to MongoDB."
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="overflow-x-auto border border-line">
          <table className="w-full min-w-[580px] text-left text-xs">
            <thead className="border-b border-line bg-cream/60 uppercase tracking-[0.12em] text-mist">
              <tr>
                <th className="px-3 py-2.5">Collection</th>
                <th className="px-3 py-2.5">Model File</th>
                <th className="px-3 py-2.5">Key Fields</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line bg-white">
              {collections.map(([col, file, fields]) => (
                <tr key={col}>
                  <td className="px-3 py-2.5 font-mono font-semibold text-brass">{col}</td>
                  <td className="px-3 py-2.5 font-mono text-mist">{file}</td>
                  <td className="px-3 py-2.5 text-ink-soft">{fields}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <pre className="overflow-x-auto rounded bg-ink p-4 font-mono text-xs leading-relaxed text-paper/90">
{`cp server/.env.example .env   # set MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
node server/seed.js           # seeds admin, 48 blogs, 132 products, 8 services, 267 SEO URLs
npm run build && node server/index.js`}
        </pre>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn btn-line !px-4 !py-2" onClick={() => void onRecheck()}>
            Retry API Connection
          </button>
          <button type="button" className="btn btn-dark !px-4 !py-2" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </AdminModal>
  );
}
