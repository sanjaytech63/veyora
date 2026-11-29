import { Schema, model, Document, Types } from "mongoose";
import type { EmailDeliveryStatus, EmailType } from "@veyora/types";

export interface IEmailDelivery extends Document {
  _id: Types.ObjectId;
  eventId: string;
  recipient: string;
  templateId: EmailType;
  status: EmailDeliveryStatus;
  attempts: number;
  providerMessageId?: string;
  lastErrorCode?: string;
  lastErrorAt?: Date;
  sentAt?: Date;
  safeMetadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const emailDeliverySchema = new Schema<IEmailDelivery>(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    recipient: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    templateId: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["queued", "processing", "sent", "failed"],
      default: "queued",
      index: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    providerMessageId: {
      type: String,
      trim: true,
    },
    lastErrorCode: {
      type: String,
      trim: true,
    },
    lastErrorAt: {
      type: Date,
    },
    sentAt: {
      type: Date,
    },
    safeMetadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

emailDeliverySchema.index({ status: 1, createdAt: -1 });

export const EmailDelivery = model<IEmailDelivery>("EmailDelivery", emailDeliverySchema);
