import { Schema, model, Document, Types } from "mongoose";

export interface IHeroSlide extends Document {
  _id: Types.ObjectId;
  title: string;
  subtitle?: string;
  description?: string;
  desktopImage: string;
  mobileImage?: string;
  altText: string;
  scriptTag?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  position: number;
  isActive: boolean;
  startDate?: Date | null;
  endDate?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const heroSlideSchema = new Schema<IHeroSlide>(
  {
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, trim: true, default: "" },
    description: { type: String, trim: true, default: "" },
    desktopImage: { type: String, required: true, trim: true },
    mobileImage: { type: String, trim: true, default: "" },
    altText: { type: String, required: true, trim: true },
    scriptTag: { type: String, trim: true, default: "" },
    ctaLabel: { type: String, trim: true, default: "" },
    ctaUrl: { type: String, trim: true, default: "" },
    position: { type: Number, default: 0, index: true },
    isActive: { type: Boolean, default: true, index: true },
    startDate: { type: Date, default: null, index: true },
    endDate: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

heroSlideSchema.index({ isActive: 1, position: 1 });

export const HeroSlide = model<IHeroSlide>("HeroSlide", heroSlideSchema);
