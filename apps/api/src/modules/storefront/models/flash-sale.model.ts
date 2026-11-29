import { Schema, model, Document, Types } from "mongoose";
import type { FlashSaleProductRule, FlashSaleStatus } from "@veyora/types";

export interface IFlashSale extends Document {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description?: string;
  bannerImage?: string;
  startsAt: Date;
  endsAt: Date;
  status: FlashSaleStatus;
  products: FlashSaleProductRule[];
  createdBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const flashSaleProductSchema = new Schema<FlashSaleProductRule>(
  {
    productId: { type: String, required: true, trim: true },
    saleType: { type: String, enum: ["percentage", "fixed"], default: "percentage" },
    saleValue: { type: Number, required: true, min: 1 },
    maxQuantityPerCustomer: { type: Number, min: 1 },
    campaignStockLimit: { type: Number, min: 1 },
  },
  { _id: false }
);

const flashSaleSchema = new Schema<IFlashSale>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, trim: true, default: "" },
    bannerImage: { type: String, trim: true, default: "" },
    startsAt: { type: Date, required: true, index: true },
    endsAt: { type: Date, required: true, index: true },
    status: {
      type: String,
      enum: ["draft", "scheduled", "active", "paused", "completed"],
      default: "draft",
      index: true,
    },
    products: { type: [flashSaleProductSchema], default: [] },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  { timestamps: true }
);

flashSaleSchema.index({ status: 1, startsAt: 1, endsAt: 1 });

export const FlashSale = model<IFlashSale>("FlashSale", flashSaleSchema);
