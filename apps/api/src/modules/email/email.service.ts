import crypto from "crypto";
import mongoose from "mongoose";
import { EmailDelivery, type IEmailDelivery } from "./models/email-delivery.model";
import { queueRegistry } from "../../infrastructure/queues/queue-registry";
import { env } from "../../config/env";
import { logger } from "../../config/logger";
import { BadRequestError, NotFoundError } from "@veyora/utils";
import type { EmailDeliveryDto, EmailJobPayload, EmailType } from "@veyora/types";

const SENSITIVE_KEYS = new Set(["otp", "token", "resetUrl", "inviteUrl", "password"]);

function sanitizeMetadata(data: Record<string, unknown>): Record<string, unknown> {
  const safe: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (!SENSITIVE_KEYS.has(k)) {
      safe[k] = v;
    }
  }
  return safe;
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, 2);
  return `${prefix}***@${domain}`;
}

export class EmailService {
  private toDeliveryDto(doc: IEmailDelivery, maskRecipient = true): EmailDeliveryDto {
    return {
      id: doc._id.toString(),
      eventId: doc.eventId,
      recipient: maskRecipient ? maskEmail(doc.recipient) : doc.recipient,
      templateId: doc.templateId,
      status: doc.status,
      attempts: doc.attempts,
      providerMessageId: doc.providerMessageId,
      lastErrorCode: doc.lastErrorCode,
      lastErrorAt: doc.lastErrorAt ? doc.lastErrorAt.toISOString() : undefined,
      sentAt: doc.sentAt ? doc.sentAt.toISOString() : undefined,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }

  public async enqueueEmail(params: {
    type: EmailType;
    recipient: string;
    recipientName?: string;
    data: Record<string, unknown>;
    idempotencyKey?: string;
  }): Promise<{ accepted: boolean; eventId: string }> {
    const normalizedRecipient = params.recipient.toLowerCase().trim();
    const eventId =
      params.idempotencyKey || `email:${params.type}:${normalizedRecipient}:${crypto.randomUUID()}`;

    if (!env.EMAIL_ENABLED) {
      logger.info({ type: params.type }, "Email delivery skipped because EMAIL_ENABLED=false");
      return { accepted: false, eventId };
    }

    const enrichedData: Record<string, unknown> = {
      ...params.data,
      webUrl: env.WEB_URL,
      adminUrl: env.ADMIN_URL,
    };

    if (mongoose.connection.readyState === 1) {
      try {
        await EmailDelivery.findOneAndUpdate(
          { eventId },
          {
            $setOnInsert: {
              eventId,
              recipient: normalizedRecipient,
              templateId: params.type,
              status: "queued",
              attempts: 0,
              safeMetadata: sanitizeMetadata(enrichedData),
            },
          },
          { upsert: true, new: true }
        );
      } catch (err) {
        logger.error({ err, eventId, type: params.type }, "Failed to persist EmailDelivery record");
      }
    }

    if (env.NODE_ENV === "test") {
      return { accepted: true, eventId };
    }

    const jobPayload: EmailJobPayload = {
      type: params.type,
      recipient: normalizedRecipient,
      recipientName: params.recipientName,
      data: enrichedData,
      idempotencyKey: eventId,
      createdAt: new Date().toISOString(),
    };

    try {
      await queueRegistry.addEmailJob(jobPayload, {
        attempts: env.EMAIL_MAX_RETRY_ATTEMPTS,
        backoff: { type: "exponential", delay: 3000 },
      });
      logger.info(
        { eventId, type: params.type, recipient: maskEmail(normalizedRecipient) },
        "Email job queued successfully"
      );
      return { accepted: true, eventId };
    } catch (err) {
      logger.error({ err, eventId, type: params.type }, "Failed to enqueue email job in BullMQ");
      await EmailDelivery.updateOne(
        { eventId },
        {
          $set: {
            status: "failed",
            lastErrorCode: "QUEUE_ENQUEUE_FAILED",
            lastErrorAt: new Date(),
          },
        }
      ).catch(() => undefined);
      return { accepted: false, eventId };
    }
  }

  public async sendVerificationOtp(email: string, otp: string, firstName?: string) {
    return this.enqueueEmail({
      type: "otp",
      recipient: email,
      recipientName: firstName,
      data: {
        firstName,
        otp,
        expiryMinutes: env.EMAIL_VERIFICATION_EXPIRY_MINUTES,
      },
      idempotencyKey: `otp:${email.toLowerCase().trim()}:${Date.now()}`,
    });
  }

  public async sendWelcomeEmail(userId: string, email: string, firstName?: string) {
    return this.enqueueEmail({
      type: "welcome",
      recipient: email,
      recipientName: firstName,
      data: { firstName },
      idempotencyKey: `welcome:${userId}`,
    });
  }

  public async sendPasswordResetEmail(
    email: string,
    otp: string,
    firstName?: string,
    resetToken?: string
  ) {
    const resetUrl = resetToken
      ? `${env.WEB_URL}/reset-password?token=${encodeURIComponent(resetToken)}`
      : `${env.WEB_URL}/reset-password`;
    return this.enqueueEmail({
      type: "password-reset",
      recipient: email,
      recipientName: firstName,
      data: {
        firstName,
        otp,
        resetUrl,
        expiryMinutes: env.PASSWORD_RESET_EXPIRY_MINUTES,
      },
      idempotencyKey: `password-reset:${email.toLowerCase().trim()}:${Date.now()}`,
    });
  }

  public async sendPasswordChangedEmail(email: string, firstName?: string) {
    return this.enqueueEmail({
      type: "password-changed",
      recipient: email,
      recipientName: firstName,
      data: {
        firstName,
        timestamp: new Date().toISOString(),
      },
    });
  }

  public async sendOrderConfirmation(
    orderId: string,
    orderNumber: string,
    email: string,
    total: number,
    firstName?: string
  ) {
    return this.enqueueEmail({
      type: "order-confirmation",
      recipient: email,
      recipientName: firstName,
      data: { orderNumber, total, firstName },
      idempotencyKey: `order-confirmation:${orderId}`,
    });
  }

  public async sendPaymentConfirmation(
    paymentId: string,
    orderNumber: string,
    email: string,
    amount: number,
    firstName?: string
  ) {
    return this.enqueueEmail({
      type: "payment-confirmation",
      recipient: email,
      recipientName: firstName,
      data: { orderNumber, amount, firstName },
      idempotencyKey: `payment-confirmation:${paymentId}`,
    });
  }

  public async sendOrderCancellation(
    orderId: string,
    orderNumber: string,
    email: string,
    firstName?: string
  ) {
    return this.enqueueEmail({
      type: "order-cancellation",
      recipient: email,
      recipientName: firstName,
      data: { orderNumber, firstName },
      idempotencyKey: `order-cancellation:${orderId}`,
    });
  }

  public async sendOrderRefund(
    refundId: string,
    orderNumber: string,
    email: string,
    amount: number,
    firstName?: string
  ) {
    return this.enqueueEmail({
      type: "order-refund",
      recipient: email,
      recipientName: firstName,
      data: { orderNumber, amount, firstName },
      idempotencyKey: `order-refund:${refundId}`,
    });
  }

  public async sendShippingNotification(
    shipmentId: string,
    orderNumber: string,
    email: string,
    trackingNumber: string,
    carrier: string,
    firstName?: string
  ) {
    return this.enqueueEmail({
      type: "shipping-notification",
      recipient: email,
      recipientName: firstName,
      data: { orderNumber, trackingNumber, carrier, firstName },
      idempotencyKey: `shipping-notification:${shipmentId}:${trackingNumber}`,
    });
  }

  public async sendNewsletterConfirmation(email: string) {
    return this.enqueueEmail({
      type: "newsletter-confirmation",
      recipient: email,
      data: {},
      idempotencyKey: `newsletter-confirmation:${email.toLowerCase().trim()}`,
    });
  }

  public async sendStaffInvitation(
    email: string,
    role: string,
    inviteUrl: string,
    firstName?: string
  ) {
    return this.enqueueEmail({
      type: "staff-invitation",
      recipient: email,
      recipientName: firstName,
      data: { role, inviteUrl, firstName },
      idempotencyKey: `staff-invitation:${email.toLowerCase().trim()}:${Date.now()}`,
    });
  }

  // Admin Delivery Inspection & Retry
  public async listDeliveries(params: { page?: number; limit?: number; status?: string }) {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(params.limit) || 20));
    const filter: Record<string, unknown> = {};
    if (params.status) {
      filter.status = params.status;
    }

    const [docs, total] = await Promise.all([
      EmailDelivery.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      EmailDelivery.countDocuments(filter),
    ]);

    return {
      items: docs.map((d) => this.toDeliveryDto(d, true)),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  public async getDeliveryById(id: string): Promise<EmailDeliveryDto> {
    const doc = await EmailDelivery.findById(id);
    if (!doc) {
      throw new NotFoundError("Email delivery record not found.", undefined, "NOT_FOUND");
    }
    return this.toDeliveryDto(doc, true);
  }

  public async retryDelivery(id: string): Promise<EmailDeliveryDto> {
    const doc = await EmailDelivery.findById(id);
    if (!doc) {
      throw new NotFoundError("Email delivery record not found.", undefined, "NOT_FOUND");
    }
    if (doc.status === "sent") {
      throw new BadRequestError("Delivered emails cannot be retried.");
    }
    if (doc.templateId === "otp" || doc.templateId === "password-reset") {
      throw new BadRequestError(
        "Security-sensitive OTP and reset emails cannot be manually retried."
      );
    }

    doc.status = "queued";
    doc.lastErrorCode = undefined;
    await doc.save();

    if (env.NODE_ENV !== "test") {
      await queueRegistry.addEmailJob(
        {
          type: doc.templateId,
          recipient: doc.recipient,
          data: doc.safeMetadata || {},
          idempotencyKey: doc.eventId,
          createdAt: new Date().toISOString(),
        },
        {
          attempts: env.EMAIL_MAX_RETRY_ATTEMPTS,
          backoff: { type: "exponential", delay: 3000 },
        }
      );
    }

    return this.toDeliveryDto(doc, true);
  }
}

export const emailService = new EmailService();
