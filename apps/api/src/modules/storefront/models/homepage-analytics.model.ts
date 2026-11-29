import { Schema, model, Document, Types } from "mongoose";
import type { HomepageAnalyticsEventType } from "@veyora/types";

export interface IHomepageAnalyticsEvent extends Document {
  _id: Types.ObjectId;
  eventType: HomepageAnalyticsEventType;
  sectionId?: string;
  sectionType?: string;
  productId?: string;
  campaignId?: string;
  sessionKey?: string;
  createdAt: Date;
}

const homepageAnalyticsEventSchema = new Schema<IHomepageAnalyticsEvent>(
  {
    eventType: {
      type: String,
      enum: [
        "homepage_view",
        "section_impression",
        "product_click",
        "banner_click",
        "add_to_cart",
        "purchase",
      ],
      required: true,
      index: true,
    },
    sectionId: { type: String, trim: true, index: true },
    sectionType: { type: String, trim: true },
    productId: { type: String, trim: true, index: true },
    campaignId: { type: String, trim: true },
    sessionKey: { type: String, trim: true },
    createdAt: { type: Date, default: () => new Date(), index: true },
  },
  { timestamps: false }
);

homepageAnalyticsEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });
homepageAnalyticsEventSchema.index({ eventType: 1, sectionId: 1, createdAt: -1 });

export const HomepageAnalyticsEvent = model<IHomepageAnalyticsEvent>(
  "HomepageAnalyticsEvent",
  homepageAnalyticsEventSchema
);
