import mongoose from "mongoose";

/**
 * Global SEO metadata registry keyed by normalized page URL (e.g. "/",
 * "/home-theatre-solutions/", "/product/f1-8s/", "/shop/?filter_brand=bw").
 */
const seoMetaSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, unique: true, trim: true, index: true },
    pageType: {
      type: String,
      enum: [
        "page",
        "service",
        "blog",
        "product",
        "product-category",
        "blog-category",
        "tag",
        "archive",
        "custom",
      ],
      default: "custom",
      index: true,
    },
    label: { type: String, default: "", trim: true },
    metaTitle: { type: String, default: "", trim: true },
    metaDescription: { type: String, default: "", trim: true },
    canonical: { type: String, default: "", trim: true },
    metaKeywords: { type: String, default: "", trim: true },
    liveTags: { type: [String], default: [] },
    robots: { type: String, default: "index, follow", trim: true },
    ogTitle: { type: String, default: "", trim: true },
    ogDescription: { type: String, default: "", trim: true },
    ogImage: { type: String, default: "", trim: true },
    scrapedFromLive: { type: Boolean, default: false },
    edited: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    collection: "seo_meta",
    toJSON: {
      transform(_doc, ret) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

seoMetaSchema.index({ url: "text", metaTitle: "text", metaDescription: "text", metaKeywords: "text" });

export const SeoMeta = mongoose.model("SeoMeta", seoMetaSchema);
