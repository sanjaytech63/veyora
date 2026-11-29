import nodemailer, { type Transporter } from "nodemailer";
import { env } from "../../config/env";
import { logger } from "../../config/logger";

let cachedTransporter: Transporter | null = null;

export function isSmtpConfigured(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_EMAIL && env.SMTP_PASSWORD);
}

export function getSmtpTransporter(): Transporter | null {
  if (!env.EMAIL_ENABLED || !isSmtpConfigured()) {
    return null;
  }

  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_EMAIL,
        pass: env.SMTP_PASSWORD,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }

  return cachedTransporter;
}

export async function verifySmtpConnection(): Promise<{
  configured: boolean;
  connected: boolean;
  reason?: string;
}> {
  if (!isSmtpConfigured()) {
    return { configured: false, connected: false, reason: "SMTP credentials not configured" };
  }
  const transporter = getSmtpTransporter();
  if (!transporter) {
    return { configured: false, connected: false, reason: "EMAIL_ENABLED is false" };
  }
  try {
    await transporter.verify();
    return { configured: true, connected: true };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "SMTP verify failed";
    logger.warn({ reason }, "SMTP connectivity check failed");
    return { configured: true, connected: false, reason };
  }
}
