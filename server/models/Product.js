import mongoose from "mongoose";

const productCategorySchema = new mongoose.Schema(
  {
    id: { type: Number },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
  },
  { _id: false },
);

const productAttributeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    options: { type: [String], default: [] },
  },
  { _id: false },
);

const productImageSchema = new mongoose.Schema(
  {
    id: { type: Number },
    src: { type: String, required: true, trim: true },
    thumbnail: { type: String, default: "" },
    alt: { type: String, default: "" },
    name: { type: String, default: "" },
  },
  { _id: false },
);

/**
 * Solution-showcase product schema (intentionally excludes e-commerce fields
 * such as price, stock, cart, wishlist, SKU, and checkout state).
 */
const productSchema = new mongoose.Schema(
  {
    wpId: { type: String, default: "", index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, index: true },
    permalink: { type: String, default: "" },
    group: {
      type: String,
      enum: ["speakers", "amplifiers", "sources", "accessories"],
      required: true,
      default: "speakers",
      index: true,
    },
    brand: { type: String, required: true, trim: true, index: true },
    colors: { type: [String], default: [] }, // Available finishes
    categories: { type: [productCategorySchema], default: [] },
    attributes: { type: [productAttributeSchema], default: [] },
    shortDescription: { type: String, default: "" },
    description: { type: String, default: "" }, // Specification tables & details (<h1> -> <h2>)
    images: { type: [productImageSchema], default: [] },
    featured: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ["published", "draft"], default: "published", index: true },
  },
  {
    timestamps: true,
    collection: "products",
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

productSchema.index({ name: "text", brand: "text" });
productSchema.index({ "categories.slug": 1, status: 1 });

export const Product = mongoose.model("Product", productSchema);
