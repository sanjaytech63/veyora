import { Schema, model, Document, Types } from "mongoose";
import type { CampaignStatus, DiscountConfig } from "@veyora/types";

export interface ICampaign extends Document {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description?: string;
  heroImage?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  startsAt: Date;
  endsAt: Date;
  status: CampaignStatus;
  productIds: string[];
  categoryIds: string[];
  discount?: DiscountConfig;
  createdBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const campaignSchema = new Schema<ICampaign>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, trim: true, default: "" },
    heroImage: { type: String, trim: true, default: "" },
    ctaLabel: { type: String, trim: true, default: "" },
    ctaUrl: { type: String, trim: true, default: "" },
    startsAt: { type: Date, required: true, index: true },
    endsAt: { type: Date, required: true, index: true },
    status: {
      type: String,
      enum: ["draft", "scheduled", "active", "paused", "archived"],
      default: "draft",
      index: true,
    },
    productIds: { type: [String], default: [] },
    categoryIds: { type: [String], default: [] },
    discount: { type: Schema.Types.Mixed, default: undefined },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

campaignSchema.index({ status: 1, startsAt: 1, endsAt: 1 });

export const Campaign = model<ICampaign>("Campaign", campaignSchema);
