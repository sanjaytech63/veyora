import { Schema, model, Document, Types } from "mongoose";
import type { HomepageSectionConfig, TrustBenefit } from "@veyora/types";

export interface IHomepageConfig extends Document {
  _id: Types.ObjectId;
  key: string;
  sections: HomepageSectionConfig[];
  trustBenefits: TrustBenefit[];
  createdAt: Date;
  updatedAt: Date;
}

const homepageSectionSchema = new Schema<HomepageSectionConfig>(
  {
    id: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["hero", "categories", "products", "promotional-banner", "trust-benefits"],
      required: true,
    },
    eyebrow: { type: String, trim: true },
    title: { type: String, trim: true },
    subtitle: { type: String, trim: true },
    viewAllHref: { type: String, trim: true },
    productFilter: {
      type: String,
      enum: ["featured", "trending", "bestseller", "new-arrivals", "sale"],
    },
    limit: { type: Number, min: 1, max: 24 },
    position: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { _id: false }
);

const trustBenefitSchema = new Schema<TrustBenefit>(
  {
    id: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, required: true, trim: true },
    icon: {
      type: String,
      enum: ["truck", "rotate-ccw", "shield-check", "gem", "sparkles", "ruler"],
      required: true,
    },
    position: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { _id: false }
);

const homepageConfigSchema = new Schema<IHomepageConfig>(
  {
    key: { type: String, required: true, unique: true, default: "default" },
    sections: { type: [homepageSectionSchema], default: [] },
    trustBenefits: { type: [trustBenefitSchema], default: [] },
  },
  { timestamps: true }
);

export const HomepageConfig = model<IHomepageConfig>("HomepageConfig", homepageConfigSchema);
