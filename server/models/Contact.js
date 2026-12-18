import mongoose from "mongoose";

const contactSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 180, index: true },
    phone: { type: String, default: "", trim: true, maxlength: 32 },
    subject: { type: String, default: "Home Theatre Solutions", trim: true, maxlength: 200 },
    city: { type: String, default: "Noida", trim: true, maxlength: 100 },
    message: { type: String, default: "", trim: true, maxlength: 5000 },
    source: { type: String, default: "website", trim: true }, // e.g. "contact-page", "consultation-drawer", "product-enquiry", "admin"
    status: {
      type: String,
      enum: ["new", "contacted", "scheduled", "closed"],
      default: "new",
      index: true,
    },
    adminNotes: { type: String, default: "", trim: true, maxlength: 5000 },
  },
  {
    timestamps: true,
    collection: "contacts",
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

contactSchema.index({ createdAt: -1 });

export const Contact = mongoose.model("Contact", contactSchema);
