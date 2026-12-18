import mongoose from "mongoose";

const serviceSectionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    kicker: { type: String, default: "" },
    heading: { type: String, required: true, trim: true }, // Rendered as <h2> (single-H1 rule)
    body: { type: String, default: "" },
    bullets: { type: [String], default: [] },
    variant: { type: String, enum: ["paper", "cream", "dark"], default: "paper" },
  },
  { _id: false },
);

const faqSchema = new mongoose.Schema(
  {
    q: { type: String, required: true, trim: true },
    a: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const servicePageSchema = new mongoose.Schema(
  {
    builtinKey: { type: String, default: "" }, // e.g. "solutions", "cinema", ... for original 8 layouts
    customized: { type: Boolean, default: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true, index: true },
    path: { type: String, required: true, unique: true, trim: true, index: true },
    nav: { type: String, required: true, trim: true },
    order: { type: Number, default: 10, index: true },
    showInNav: { type: Boolean, default: true },
    status: { type: String, enum: ["published", "draft"], default: "published", index: true },
    theme: { type: String, enum: ["light", "dark"], default: "light" },
    eyebrow: { type: String, default: "" },
    title: { type: String, required: true, trim: true }, // The page's single <h1>
    summary: { type: String, default: "" },
    introText: { type: String, default: "" },
    heroImage: { type: String, default: "" },
    galleryImages: { type: [String], default: [] },
    sections: { type: [serviceSectionSchema], default: [] },
    contentHtml: { type: String, default: "" }, // Optional rich HTML (<h1> demoted to <h2>)
    faqs: { type: [faqSchema], default: [] },
    ctaKicker: { type: String, default: "Book a Consultation" },
    ctaTitle: { type: String, default: "Let's design your room." },
    ctaCopy: { type: String, default: "" },
    ctaAction: { type: String, default: "Book a Consultation" },
  },
  {
    timestamps: true,
    collection: "service_pages",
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

export const ServicePage = mongoose.model("ServicePage", servicePageSchema);
