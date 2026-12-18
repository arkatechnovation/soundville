import { useEffect, useRef, useState, type DragEvent } from "react";
import { useCms } from "../store/cms";
import {
  ACCEPTED_IMAGE_ATTR,
  describeImageSource,
  isDataImageUrl,
  isValidImageLink,
  validateImageFile,
} from "../utils/imageUpload";
import { assetUrl } from "../router";

type InputMode = "upload" | "link";

function ModeToggle({
  mode,
  onChange,
  uploadLabel = "Upload File",
  linkLabel = "Image Link",
}: {
  mode: InputMode;
  onChange: (next: InputMode) => void;
  uploadLabel?: string;
  linkLabel?: string;
}) {
  return (
    <div
      className="inline-flex rounded-full border border-line bg-cream/60 p-0.5 text-[0.68rem] font-medium"
      role="tablist"
      aria-label="Image source"
    >
      <button
        type="button"
        role="tab"
        aria-selected={mode === "upload"}
        onClick={() => onChange("upload")}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 transition ${
          mode === "upload"
            ? "bg-ink text-paper shadow-xs"
            : "text-ink-soft hover:text-ink"
        }`}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M12 16V4m0 0-4 4m4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" strokeLinecap="round" />
        </svg>
        {uploadLabel}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === "link"}
        onClick={() => onChange("link")}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 transition ${
          mode === "link"
            ? "bg-ink text-paper shadow-xs"
            : "text-ink-soft hover:text-ink"
        }`}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11.2 4.7" strokeLinecap="round" />
          <path d="M14 11a5 5 0 0 0-7.07 0L4.1 13.83a5 5 0 0 0 7.07 7.07l1.63-1.6" strokeLinecap="round" />
        </svg>
        {linkLabel}
      </button>
    </div>
  );
}

/**
 * Reusable single-image input supporting both file upload (click / drag-and-drop)
 * and direct image URL link, with preview, source indicator, and clear/replace.
 */
export function ImageField({
  label,
  value,
  onChange,
  placeholder = "https://www.soundville.in/wp-content/uploads/...",
  hint,
  fit = "cover",
  defaultMode,
  compact = false,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  hint?: string;
  fit?: "cover" | "contain";
  defaultMode?: InputMode;
  compact?: boolean;
}) {
  const { uploadImage } = useCms();
  const [tab, setTab] = useState<InputMode>(
    () => defaultMode ?? (value && !isDataImageUrl(value) ? "link" : "upload"),
  );
  const [linkDraft, setLinkDraft] = useState(() => (isDataImageUrl(value) ? "" : value));
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [broken, setBroken] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setBroken(false);
    if (!isDataImageUrl(value)) {
      setLinkDraft(value);
    }
  }, [value]);

  async function handleFile(file?: File | null) {
    if (!file) return;
    setError("");
    const validation = validateImageFile(file);
    if (validation) {
      setError(validation);
      return;
    }
    setUploading(true);
    try {
      const url = await uploadImage(file);
      onChange(url);
      if (!isDataImageUrl(url)) setLinkDraft(url);
      else setLinkDraft("");
      setBroken(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  const info = describeImageSource(value);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="admin-label !mb-0">{label}</label>
        <ModeToggle mode={tab} onChange={(next) => { setError(""); setTab(next); }} />
      </div>

      <input
        ref={fileRef}
        type="file"
        accept={ACCEPTED_IMAGE_ATTR}
        className="sr-only"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />

      {tab === "upload" ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => !uploading && fileRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !uploading) {
              e.preventDefault();
              fileRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed text-center transition ${
            compact ? "px-4 py-3" : "px-4 py-5"
          } ${
            dragging
              ? "border-brass bg-brass/10"
              : "border-ink/25 bg-white/80 hover:border-brass hover:bg-cream/35"
          } ${uploading ? "pointer-events-none opacity-65" : ""}`}
        >
          <p className="text-xs font-medium text-ink">
            {uploading
              ? "Uploading & optimizing image…"
              : "Click to choose an image, or drag & drop here"}
          </p>
          <p className="mt-0.5 text-[0.68rem] text-mist">
            JPG, PNG, WebP, GIF, or AVIF · max 10 MB
          </p>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            type="text"
            inputMode="url"
            className="admin-input"
            value={linkDraft}
            onChange={(e) => {
              const next = e.target.value;
              setLinkDraft(next);
              setError("");
              if (!next.trim()) {
                if (!isDataImageUrl(value)) onChange("");
              } else {
                onChange(next.trim());
              }
            }}
            onBlur={() => {
              if (linkDraft.trim() && !isValidImageLink(linkDraft)) {
                setError("Enter a valid image URL starting with https://, http://, or /.");
              }
            }}
            placeholder={
              isDataImageUrl(value)
                ? "Paste an image URL to replace the uploaded file…"
                : placeholder
            }
          />
          {linkDraft && (
            <button
              type="button"
              onClick={() => {
                setLinkDraft("");
                onChange("");
                setError("");
              }}
              className="btn btn-line shrink-0 !px-3 !py-2 !text-[0.68rem]"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {value && (
        <div className="flex items-center gap-3 rounded-md border border-line bg-cream/35 p-2">
          <div className="h-14 w-20 shrink-0 overflow-hidden rounded border border-line bg-[#eee7dc]">
            {broken ? (
              <div className="grid h-full w-full place-items-center px-1 text-center text-[0.6rem] text-red-700">
                Preview failed
              </div>
            ) : (
              <img
                src={assetUrl(value)}
                alt=""
                onError={() => setBroken(true)}
                className={`h-full w-full ${fit === "contain" ? "object-contain p-1" : "object-cover"}`}
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-block rounded bg-white px-1.5 py-0.5 text-[0.6rem] font-medium uppercase tracking-[0.1em] text-brass border border-line">
              {info.badge}
            </span>
            <p className="mt-1 truncate text-xs text-ink-soft" title={isDataImageUrl(value) ? info.label : value}>
              {info.label}
            </p>
            {broken && (
              <p className="text-[0.68rem] text-red-700">
                Could not load this image — check the URL or upload a file instead.
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2 pr-1 text-xs">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="cursor-pointer text-brass hover:underline"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={() => {
                onChange("");
                setLinkDraft("");
                setBroken(false);
                setError("");
              }}
              className="cursor-pointer text-red-700 hover:underline"
            >
              Remove
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-xs text-red-700">{error}</p>}
      {hint && !error && <p className="text-[0.7rem] text-mist">{hint}</p>}
    </div>
  );
}

export type GalleryItem = {
  src: string;
  thumbnail?: string;
  alt?: string;
  name?: string;
  id?: number;
};

/**
 * Reusable multi-image field (Product gallery, Service page gallery) supporting
 * both multi-file upload (click / drag-and-drop) and adding image links.
 */
export function MultiImageField({
  label,
  items,
  onChange,
  fit = "contain",
  defaultAlt = "",
  placeholder = "Paste image URL (https://...) — or multiple URLs separated by commas",
}: {
  label: string;
  items: GalleryItem[];
  onChange: (next: GalleryItem[]) => void;
  fit?: "cover" | "contain";
  defaultAlt?: string;
  placeholder?: string;
}) {
  const { uploadImage } = useCms();
  const [tab, setTab] = useState<InputMode>("upload");
  const [linkInput, setLinkInput] = useState("");
  const [dragging, setDragging] = useState(false);
  const [uploadingText, setUploadingText] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setError("");
    const files = Array.from(fileList);
    const added: GalleryItem[] = [];
    const errors: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const invalid = validateImageFile(file);
      if (invalid) {
        errors.push(invalid);
        continue;
      }
      setUploadingText(`Uploading ${i + 1} of ${files.length}…`);
      try {
        const url = await uploadImage(file);
        const cleanName = file.name.replace(/\.[^.]+$/, "");
        added.push({
          id: Date.now() + i,
          src: url,
          thumbnail: url,
          alt: defaultAlt || cleanName,
          name: cleanName,
        });
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Failed to upload ${file.name}`);
      }
    }

    setUploadingText("");
    if (fileRef.current) fileRef.current.value = "";
    if (added.length > 0) onChange([...items, ...added]);
    if (errors.length > 0) setError(errors.join(" "));
  }

  function addLinks() {
    setError("");
    const raw = linkInput.trim();
    if (!raw) return;
    const parts = raw.startsWith("data:image/")
      ? [raw]
      : raw
          .split(/[\n,]+/)
          .map((s) => s.trim())
          .filter(Boolean);
    const valid: GalleryItem[] = [];
    const invalid: string[] = [];
    parts.forEach((src, i) => {
      if (isValidImageLink(src)) {
        valid.push({
          id: Date.now() + i,
          src,
          thumbnail: src,
          alt: defaultAlt,
          name: defaultAlt,
        });
      } else {
        invalid.push(src);
      }
    });
    if (valid.length > 0) {
      onChange([...items, ...valid]);
      setLinkInput("");
    }
    if (invalid.length > 0) {
      setError(`Invalid image URL: ${invalid[0]} (must start with https://, http://, or /).`);
    }
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= items.length) return;
    const copy = [...items];
    [copy[from], copy[to]] = [copy[to], copy[from]];
    onChange(copy);
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="admin-label !mb-0">
          {label} ({items.length})
        </label>
        <ModeToggle
          mode={tab}
          onChange={(next) => {
            setError("");
            setTab(next);
          }}
          uploadLabel="Upload Files"
          linkLabel="Image Link"
        />
      </div>

      <input
        ref={fileRef}
        type="file"
        multiple
        accept={ACCEPTED_IMAGE_ATTR}
        className="sr-only"
        onChange={(e) => void handleFiles(e.target.files)}
      />

      {tab === "upload" ? (
        <div
          role="button"
          tabIndex={0}
          onClick={() => !uploadingText && fileRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !uploadingText) {
              e.preventDefault();
              fileRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed px-4 py-5 text-center transition ${
            dragging
              ? "border-brass bg-brass/10"
              : "border-ink/25 bg-white/80 hover:border-brass hover:bg-cream/35"
          } ${uploadingText ? "pointer-events-none opacity-65" : ""}`}
        >
          <p className="text-xs font-medium text-ink">
            {uploadingText || "Click to upload one or more images, or drag & drop here"}
          </p>
          <p className="mt-0.5 text-[0.68rem] text-mist">
            JPG, PNG, WebP, GIF, or AVIF · max 10 MB each · multiple files supported
          </p>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            type="text"
            inputMode="url"
            className="admin-input"
            value={linkInput}
            onChange={(e) => {
              setLinkInput(e.target.value);
              setError("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addLinks();
              }
            }}
            placeholder={placeholder}
          />
          <button
            type="button"
            className="btn btn-line shrink-0 !px-4 !py-2 !text-[0.72rem]"
            onClick={addLinks}
          >
            + Add Link
          </button>
        </div>
      )}

      {error && <p className="text-xs text-red-700">{error}</p>}

      {items.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
          {items.map((item, idx) => {
            const info = describeImageSource(item.src);
            return (
              <div
                key={`${item.id ?? idx}-${idx}`}
                className="group relative rounded border border-line bg-[#eee7dc] p-1.5"
              >
                <div className="relative aspect-square overflow-hidden rounded-xs bg-white/60">
                  <img
                    src={assetUrl(item.thumbnail || item.src)}
                    alt={item.alt || defaultAlt || `Image ${idx + 1}`}
                    className={`h-full w-full ${fit === "contain" ? "object-contain p-1" : "object-cover"}`}
                  />
                  {idx === 0 && (
                    <span className="absolute left-1 top-1 rounded bg-ink/85 px-1.5 py-0.5 text-[0.55rem] uppercase tracking-[0.1em] text-paper">
                      Cover
                    </span>
                  )}
                  <span className="absolute bottom-1 right-1 rounded bg-paper/90 px-1 py-0.5 text-[0.52rem] uppercase tracking-[0.06em] text-ink-soft">
                    {info.badge === "Uploaded" ? "File" : "Link"}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[0.65rem]">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      title="Move left"
                      aria-label={`Move image ${idx + 1} left`}
                      className="cursor-pointer px-0.5 text-mist hover:text-ink disabled:opacity-30"
                      onClick={() => move(idx, idx - 1)}
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      title="Move right"
                      aria-label={`Move image ${idx + 1} right`}
                      className="cursor-pointer px-0.5 text-mist hover:text-ink disabled:opacity-30"
                      onClick={() => move(idx, idx + 1)}
                    >
                      →
                    </button>
                  </div>
                  <button
                    type="button"
                    className="cursor-pointer text-red-700 hover:underline"
                    onClick={() => onChange(items.filter((_, i) => i !== idx))}
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
