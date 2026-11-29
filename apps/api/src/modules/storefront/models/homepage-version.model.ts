import { Schema, model, Document, Types } from "mongoose";
import type { AnnouncementBarConfig, HomepageSectionConfig, TrustBenefit } from "@veyora/types";

export interface IHomepageVersion extends Document {
  _id: Types.ObjectId;
  homepageKey: string;
  version: number;
  sections: HomepageSectionConfig[];
  trustBenefits: TrustBenefit[];
  announcement?: AnnouncementBarConfig;
  publishedBy?: string | null;
  publishedAt: Date;
  note?: string;
}

const homepageVersionSchema = new Schema<IHomepageVersion>(
  {
    homepageKey: { type: String, required: true, default: "default", index: true },
    version: { type: Number, required: true },
    sections: { type: [Schema.Types.Mixed] as unknown as HomepageSectionConfig[], default: [] },
    trustBenefits: { type: [Schema.Types.Mixed] as unknown as TrustBenefit[], default: [] },
    announcement: { type: Schema.Types.Mixed, default: undefined },
    publishedBy: { type: String, default: null },
    publishedAt: { type: Date, default: () => new Date(), index: true },
    note: { type: String, trim: true, default: "" },
  },
  { timestamps: false }
);

homepageVersionSchema.index({ homepageKey: 1, version: -1 }, { unique: true });

export const HomepageVersion = model<IHomepageVersion>("HomepageVersion", homepageVersionSchema);
