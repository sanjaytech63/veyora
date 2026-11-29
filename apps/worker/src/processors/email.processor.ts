import { Job, UnrecoverableError } from "bullmq";
import mongoose from "mongoose";
import nodemailer, { Transporter } from "nodemailer";
import { EmailJobPayload } from "@veyora/types";
import { logger, renderEmailTemplate } from "@veyora/utils";
import { env } from "../config/env";
import { EmailDeliveryModel } from "../models/email-delivery.model";

let cachedTransporter: Transporter | null = null;

export function isWorkerSmtpConfigured(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_EMAIL && env.SMTP_PASSWORD);
}

export function getWorkerTransporter(): Transporter {
  if (cachedTransporter) {
    return cachedTransporter;
  }

  const secure = env.SMTP_PORT === 465 ? true : env.SMTP_SECURE;

  cachedTransporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure,
    pool: true,
    maxConnections: 5,
    maxMessages: 100,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    auth: {
      user: env.SMTP_EMAIL,
      pass: env.SMTP_PASSWORD,
    },
  });

  return cachedTransporter;
}

export function setWorkerTransporterForTest(transporter: Transporter | null): void {
  cachedTransporter = transporter;
}

function classifySmtpError(err: unknown): { code: string; permanent: boolean } {
  const error = err as { code?: string; responseCode?: number; message?: string };
  const code = error?.code || (error?.responseCode ? `SMTP_${error.responseCode}` : "SMTP_ERROR");

  // Permanent 5xx SMTP failures (invalid credentials, rejected recipient, malformed envelope)
  if (
    error?.code === "EAUTH" ||
    error?.code === "EENVELOPE" ||
    (typeof error?.responseCode === "number" &&
      error.responseCode >= 500 &&
      error.responseCode < 600)
  ) {
    return { code, permanent: true };
  }

  // Transient network / rate-limit / 4xx failures
  return { code, permanent: false };
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  const prefix = local.slice(0, 2);
  return `${prefix}***@${domain}`;
}

export interface EmailProcessResult {
  success: boolean;
  dispatchedAt?: string;
  messageId?: string;
  skipped?: boolean;
}

export async function processEmailJob(job: Job<EmailJobPayload>): Promise<EmailProcessResult> {
  const { type, recipient, recipientName, data, idempotencyKey } = job.data;
  const eventId = idempotencyKey || job.id || `${type}:${recipient}:${Date.now()}`;
  const attempt = job.attemptsMade + 1;
  const mongoConnected = mongoose.connection.readyState === 1;

  if (!env.EMAIL_ENABLED) {
    logger.info("EMAIL_WORKER_DISABLED", "Email delivery skipped because EMAIL_ENABLED=false", {
      jobId: job.id,
      type,
      recipient: maskEmail(recipient),
    });
    return { success: true, skipped: true };
  }

  // Idempotency guard against duplicate BullMQ deliveries
  if (mongoConnected) {
    const existing = await EmailDeliveryModel.findOne({ eventId }).lean();
    if (existing?.status === "sent") {
      logger.info("EMAIL_WORKER_DEDUPLICATED", "Email already delivered; skipping duplicate job", {
        jobId: job.id,
        eventId,
        type,
      });
      return { success: true, skipped: true };
    }

    await EmailDeliveryModel.findOneAndUpdate(
      { eventId },
      {
        $set: {
          recipient,
          templateId: type,
          status: "processing",
        },
        $inc: { attempts: 1 },
      },
      { upsert: true, new: true }
    );
  }

  if (!cachedTransporter && !isWorkerSmtpConfigured()) {
    const errorCode = "SMTP_NOT_CONFIGURED";
    if (mongoConnected) {
      await EmailDeliveryModel.findOneAndUpdate(
        { eventId },
        {
          $set: {
            status: "failed",
            lastErrorCode: errorCode,
            lastErrorAt: new Date(),
          },
        }
      );
    }
    logger.warn("EMAIL_SMTP_MISSING", "SMTP configuration missing; cannot dispatch email", {
      jobId: job.id,
      type,
      recipient: maskEmail(recipient),
    });
    throw new UnrecoverableError("SMTP configuration is missing in worker environment.");
  }

  const rendered = renderEmailTemplate(type, data || {}, recipientName);
  const fromAddress = env.SMTP_FROM_EMAIL || env.SMTP_EMAIL;
  const fromHeader = `"${env.SMTP_FROM_NAME}" <${fromAddress}>`;

  try {
    const transporter = getWorkerTransporter();
    const info = await transporter.sendMail({
      from: fromHeader,
      to: recipient,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });

    if (mongoConnected) {
      await EmailDeliveryModel.findOneAndUpdate(
        { eventId },
        {
          $set: {
            status: "sent",
            sentAt: new Date(),
            providerMessageId: info?.messageId || null,
            lastErrorCode: null,
            lastErrorAt: null,
          },
        }
      );
    }

    logger.info("EMAIL_DELIVERY_SENT", "Email dispatched successfully via SMTP", {
      jobId: job.id,
      eventId,
      type,
      recipient: maskEmail(recipient),
      attempt,
      messageId: info?.messageId,
    });

    return {
      success: true,
      dispatchedAt: new Date().toISOString(),
      messageId: info?.messageId || `msg_${job.id || "unknown"}`,
    };
  } catch (err) {
    const { code, permanent } = classifySmtpError(err);

    if (mongoConnected) {
      await EmailDeliveryModel.findOneAndUpdate(
        { eventId },
        {
          $set: {
            status: "failed",
            lastErrorCode: code,
            lastErrorAt: new Date(),
          },
        }
      );
    }

    logger.error("EMAIL_DELIVERY_FAILED", "SMTP dispatch failed", {
      jobId: job.id,
      eventId,
      type,
      recipient: maskEmail(recipient),
      attempt,
      errorCode: code,
      permanent,
    });

    if (permanent) {
      throw new UnrecoverableError(`Permanent SMTP failure (${code})`);
    }

    throw err;
  }
}
