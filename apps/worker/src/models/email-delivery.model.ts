import mongoose, { Schema, Document } from "mongoose";
import { EmailDeliveryStatus } from "@veyora/types";

export interface IEmailDeliveryDoc extends Document {
  eventId: string;
  recipient: string;
  templateId: string;
  status: EmailDeliveryStatus;
  attempts: number;
  providerMessageId?: string | null;
  lastErrorCode?: string | null;
  lastErrorAt?: Date | null;
  sentAt?: Date | null;
  safeMetadata?: Record<string, unknown>;
}

const EmailDeliverySchema = new Schema<IEmailDeliveryDoc>(
  {
    eventId: { type: String, required: true, unique: true, index: true },
    recipient: { type: String, required: true, index: true },
    templateId: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ["queued", "processing", "sent", "failed"],
      default: "queued",
      index: true,
    },
    attempts: { type: Number, default: 0 },
    providerMessageId: { type: String, default: null },
    lastErrorCode: { type: String, default: null },
    lastErrorAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    safeMetadata: { type: Schema.Types.Mixed, default: {} },
  },
  {
    timestamps: true,
    collection: "emaildeliveries",
  }
);

export const EmailDeliveryModel =
  (mongoose.models.EmailDelivery as mongoose.Model<IEmailDeliveryDoc>) ||
  mongoose.model<IEmailDeliveryDoc>("EmailDelivery", EmailDeliverySchema);
