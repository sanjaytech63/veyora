import { Schema, model, Document, Types } from "mongoose";
import type { DiscountType } from "@veyora/types";

export interface IPromotionalBanner extends Document {
  _id: Types.ObjectId;
  title: string;
  subtitle?: string;
  description?: string;
  desktopImage: string;
  mobileImage?: string;
  altText: string;
  ctaLabel?: string;
  ctaUrl?: string;
  offerText?: string;
  badgeText?: string;
  discount?: {
    isActive: boolean;
    type: DiscountType;
    value: number;
    label?: string;
    startDate?: Date | null;
    endDate?: Date | null;
  };
  targetProductIds?: string[];
  targetCategoryId?: string;
  position: number;
  isActive: boolean;
  startDate?: Date | null;
  endDate?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const promotionalBannerSchema = new Schema<IPromotionalBanner>(
  {
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    desktopImage: { type: String, required: true, trim: true },
    mobileImage: { type: String, trim: true, default: "" },
    altText: { type: String, required: true, trim: true },
    ctaLabel: { type: String, trim: true, default: "" },
    ctaUrl: { type: String, trim: true, default: "" },
    offerText: { type: String, trim: true, default: "" },
    badgeText: { type: String, trim: true, default: "" },
    discount: {
      isActive: { type: Boolean, default: false },
      type: { type: String, enum: ["percentage", "fixed"], default: "percentage" },
      value: { type: Number, min: 0, default: 0 },
      label: { type: String, trim: true, default: "" },
      startDate: { type: Date, default: null },
      endDate: { type: Date, default: null },
    },
    targetProductIds: { type: [String], default: [] },
    targetCategoryId: { type: String, trim: true, default: "" },
    position: { type: Number, default: 0, index: true },
    isActive: { type: Boolean, default: true, index: true },
    startDate: { type: Date, default: null, index: true },
    endDate: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

promotionalBannerSchema.index({ isActive: 1, position: 1 });

export const PromotionalBanner = model<IPromotionalBanner>(
  "PromotionalBanner",
  promotionalBannerSchema
);
