import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import { renderEmailTemplate } from "@veyora/utils";
import { EmailType } from "@veyora/types";
import { createApp } from "../app";
import { emailService } from "../modules/email/email.service";
import { EmailDelivery } from "../modules/email/models/email-delivery.model";

describe("Enterprise Email Infrastructure", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("Email Template Renderer (@veyora/utils)", () => {
    const types: EmailType[] = [
      "otp",
      "welcome",
      "password-reset",
      "password-changed",
      "login-alert",
      "order-confirmation",
      "payment-confirmation",
      "payment-failed",
      "order-cancellation",
      "order-refund",
      "shipping-notification",
      "delivery-confirmation",
      "newsletter-confirmation",
      "newsletter-unsubscribe",
      "staff-invitation",
      "admin-alert",
    ];

    it("renders both HTML and plain-text alternatives for every EmailType", () => {
      for (const type of types) {
        const rendered = renderEmailTemplate(
          type,
          {
            otp: "123456",
            orderNumber: "VEY-2026-1001",
            total: 4999,
            amount: 4999,
            trackingNumber: "AWB998877",
            carrier: "Delhivery",
            role: "manager",
            inviteUrl: "https://admin.veyora.luxury/login",
          },
          "Aarav"
        );

        expect(rendered.subject.length).toBeGreaterThan(3);
        expect(rendered.html).toContain("Veyora");
        expect(rendered.html).toContain("<!DOCTYPE html>");
        expect(rendered.text.length).toBeGreaterThan(10);
      }
    });

    it("escapes HTML/XSS payloads in dynamic template values", () => {
      const rendered = renderEmailTemplate(
        "order-cancellation",
        { orderNumber: '<script>alert("xss")</script>' },
        "<img src=x onerror=alert(1)>"
      );

      expect(rendered.html).not.toContain("<script>");
      expect(rendered.html).toContain("&lt;script&gt;");
      expect(rendered.html).not.toContain("<img src=x");
      expect(rendered.html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    });
  });

  describe("EmailService", () => {
    it("enqueues verification OTP without persisting plaintext OTP in safeMetadata", async () => {
      const updateSpy = vi.spyOn(EmailDelivery, "findOneAndUpdate").mockResolvedValue({} as never);

      const res = await emailService.sendVerificationOtp("Patron@Example.com", "654321", "Meera");

      expect(res.accepted).toBe(true);
      expect(res.eventId).toContain("otp:patron@example.com:");

      if (updateSpy.mock.calls.length > 0) {
        const serializedCall = JSON.stringify(updateSpy.mock.calls[0]);
        expect(serializedCall).not.toContain("654321");
      }
    });

    it("uses deterministic idempotency key for welcome emails", async () => {
      const res = await emailService.sendWelcomeEmail("user_123", "meera@example.com", "Meera");

      expect(res.accepted).toBe(true);
      expect(res.eventId).toBe("welcome:user_123");
    });
  });

  describe("Admin Email Deliveries API RBAC", () => {
    it("rejects unauthenticated requests to /api/v1/admin/email-deliveries", async () => {
      const app = createApp();
      const res = await request(app).get("/api/v1/admin/email-deliveries");
      expect(res.status).toBe(401);
    });
  });
});
