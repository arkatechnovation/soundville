import mongoose from "mongoose";

const siteSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "contact" },
    phone: { type: String, default: "+91-9870287980", trim: true },
    phoneAlt: { type: String, default: "+91-8700462072", trim: true },
    email: { type: String, default: "info@soundville.in", trim: true },
    emailAlt: { type: String, default: "mailsoundville@gmail.com", trim: true },
    addressNew: { type: String, default: "F-44, First Floor, Sector 8, Noida 201301", trim: true },
    addressOld: {
      type: String,
      default: "Shop No. 36, B1A, First Floor, Sector 51, Noida 201301",
      trim: true,
    },
    oldLandmark: { type: String, default: "Near IDBI Bank", trim: true },
    mapsUrl: {
      type: String,
      default:
        "https://www.google.com/maps/search/?api=1&query=F-44+First+Floor+Sector+8+Noida+201301",
      trim: true,
    },
    mapEmbedUrl: {
      type: String,
      default:
        "https://maps.google.com/maps?q=F-44%20First%20Floor%20Sector%208%20Noida%20201301&z=15&output=embed",
      trim: true,
    },
    facebookUrl: { type: String, default: "https://www.facebook.com/SoundvilleStudio1", trim: true },
    instagramUrl: {
      type: String,
      default: "https://www.instagram.com/soundville_studio/",
      trim: true,
    },
    announcement: {
      type: String,
      default:
        "We’ve moved to a bigger space! New address: F-44, First Floor, Sector 8, Noida 201301. Same team, same passion.",
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: "site_settings",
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

export const SiteSetting = mongoose.model("SiteSetting", siteSettingSchema);
