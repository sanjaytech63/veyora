import { Schema, model, Document, Types } from "mongoose";
import type { AnnouncementBarConfig, HomepageSectionConfig, TrustBenefit } from "@veyora/types";

export interface IHomepageConfig extends Document {
  _id: Types.ObjectId;
  key: string;
  publishedVersion: number;
  publishedAt?: Date | null;
  publishedBy?: string | null;
  sections: HomepageSectionConfig[];
  draftSections: HomepageSectionConfig[];
  trustBenefits: TrustBenefit[];
  draftTrustBenefits: TrustBenefit[];
  announcement?: AnnouncementBarConfig;
  draftAnnouncement?: AnnouncementBarConfig;
  createdAt: Date;
  updatedAt: Date;
}

const homepageSectionSchema = new Schema<HomepageSectionConfig>(
  {
    id: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: [
        "hero",
        "categories",
        "products",
        "promotional-banner",
        "trust-benefits",
        "announcement-bar",
        "featured-collections",
        "featured-brands",
        "deals",
        "flash-sale",
        "new-arrivals",
        "recommended-products",
        "top-selling",
        "recently-viewed",
      ],
      required: true,
    },
    eyebrow: { type: String, trim: true },
    title: { type: String, trim: true },
    subtitle: { type: String, trim: true },
    viewAllHref: { type: String, trim: true },
    productFilter: {
      type: String,
      enum: [
        "featured",
        "trending",
        "bestseller",
        "new-arrivals",
        "sale",
        "deals",
        "top-selling",
        "recommended",
      ],
    },
    selectionMode: {
      type: String,
      enum: ["auto", "manual", "category", "collection", "campaign"],
    },
    productIds: { type: [String], default: undefined },
    categoryIds: { type: [String], default: undefined },
    collectionIds: { type: [String], default: undefined },
    brandIds: { type: [String], default: undefined },
    excludedProductIds: { type: [String], default: undefined },
    minDiscountPercent: { type: Number, min: 0, max: 95 },
    rankingWindowDays: { type: Number, enum: [0, 7, 30, 90] },
    flashSaleId: { type: String, trim: true },
    campaignId: { type: String, trim: true },
    startsAt: { type: String, default: null },
    endsAt: { type: String, default: null },
    deduplicateAdjacent: { type: Boolean },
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

const announcementSchema = new Schema<AnnouncementBarConfig>(
  {
    enabled: { type: Boolean, default: true },
    text: { type: String, trim: true, default: "" },
    linkLabel: { type: String, trim: true },
    linkUrl: { type: String, trim: true },
    startsAt: { type: String, default: null },
    endsAt: { type: String, default: null },
  },
  { _id: false }
);

const homepageConfigSchema = new Schema<IHomepageConfig>(
  {
    key: { type: String, required: true, unique: true, default: "default" },
    publishedVersion: { type: Number, default: 1 },
    publishedAt: { type: Date, default: null },
    publishedBy: { type: String, default: null },
    sections: { type: [homepageSectionSchema], default: [] },
    draftSections: { type: [homepageSectionSchema], default: [] },
    trustBenefits: { type: [trustBenefitSchema], default: [] },
    draftTrustBenefits: { type: [trustBenefitSchema], default: [] },
    announcement: { type: announcementSchema, default: undefined },
    draftAnnouncement: { type: announcementSchema, default: undefined },
  },
  { timestamps: true }
);

export const HomepageConfig = model<IHomepageConfig>("HomepageConfig", homepageConfigSchema);
