import { Schema, model, Document, Types } from "mongoose";

export interface IRecentlyViewedItem {
  productId: string;
  viewedAt: Date;
}

export interface IRecentlyViewed extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  items: IRecentlyViewedItem[];
  updatedAt: Date;
}

const recentlyViewedItemSchema = new Schema<IRecentlyViewedItem>(
  {
    productId: { type: String, required: true, trim: true },
    viewedAt: { type: Date, default: () => new Date() },
  },
  { _id: false }
);

const recentlyViewedSchema = new Schema<IRecentlyViewed>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    items: { type: [recentlyViewedItemSchema], default: [] },
  },
  { timestamps: true }
);

export const RecentlyViewed = model<IRecentlyViewed>("RecentlyViewed", recentlyViewedSchema);
