import { Router } from "express";
import { SiteSetting } from "../models/SiteSetting.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
const FIELDS = [
  "phone",
  "phoneAlt",
  "email",
  "emailAlt",
  "addressNew",
  "addressOld",
  "oldLandmark",
  "mapsUrl",
  "mapEmbedUrl",
  "facebookUrl",
  "instagramUrl",
  "announcement",
];

router.get("/contact", async (_req, res) => {
  let doc = await SiteSetting.findOne({ key: "contact" });
  if (!doc) doc = await SiteSetting.create({ key: "contact" });
  res.json(doc);
});

router.put("/contact", requireAuth, async (req, res) => {
  const update = {};
  for (const field of FIELDS) {
    if (req.body?.[field] !== undefined) {
      update[field] = String(req.body[field]).trim();
    }
  }
  const doc = await SiteSetting.findOneAndUpdate(
    { key: "contact" },
    { $set: update, $setOnInsert: { key: "contact" } },
    { upsert: true, returnDocument: "after" },
  );
  res.json(doc);
});

export default router;
