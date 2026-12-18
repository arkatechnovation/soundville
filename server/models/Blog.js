import mongoose from "mongoose";

const termSchema = new mongoose.Schema(
  {
    id: { type: Number },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    path: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const blogSchema = new mongoose.Schema(
  {
    wpId: { type: String, default: "", index: true },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, index: true },
    path: { type: String, required: true, trim: true },
    permalink: { type: String, default: "" },
    excerpt: { type: String, default: "" },
    content: { type: String, default: "" }, // Sanitized HTML; <h1> automatically demoted to <h2>
    image: { type: String, default: "" },
    imageAlt: { type: String, default: "" },
    author: { type: String, default: "admin", trim: true },
    status: { type: String, enum: ["published", "draft"], default: "published", index: true },
    categories: { type: [termSchema], default: [] },
    tags: { type: [termSchema], default: [] },
    seoTitle: { type: String, default: "" },
    seoDescription: { type: String, default: "" },
    date: { type: String, default: "" },
    publishedDate: { type: String, default: "" },
    publishedAt: { type: Date, default: Date.now, index: true },
    isoDate: { type: String, default: () => new Date().toISOString(), index: true },
    modifiedDate: { type: String, default: () => new Date().toISOString() },
  },
  {
    timestamps: true,
    collection: "blogs",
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

blogSchema.index({ title: "text", excerpt: "text" });
blogSchema.index({ "categories.path": 1, status: 1 });
blogSchema.index({ "tags.slug": 1, status: 1 });

export const Blog = mongoose.model("Blog", blogSchema);
