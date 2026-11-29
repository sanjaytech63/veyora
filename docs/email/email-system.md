# Veyora Enterprise Email Infrastructure

## 1. Architecture Overview

All email generation, queueing, template rendering, and SMTP delivery are centralized in the backend (`apps/api` and `apps/worker`). Neither `apps/web` nor `apps/admin` communicates with SMTP servers or holds SMTP credentials.

```text
Web / Admin
     |
     v
Express API (apps/api)
     |  1. Auth / Checkout / Payment / Shipping / Newsletter / Staff Service
     |  2. EmailService -> creates EmailDelivery record + enqueues BullMQ job
     v
Redis / Upstash (QUEUES.EMAIL)
     |
     v
Background Worker (apps/worker -> processEmailJob)
     |  1. Idempotency check in MongoDB (EmailDelivery)
     |  2. Render responsive HTML + plain-text via @veyora/utils
     |  3. Dispatch via singleton Nodemailer SMTP transport
     |  4. Update EmailDelivery (sent / failed + error code)
     v
SMTP Provider -> Recipient Inbox
```

## 2. Environment Configuration

Validated via Zod in `packages/validators/src/env/api-env.schema.ts` and `packages/validators/src/env/worker-env.schema.ts`. Example templates are in `apps/api/.env.example` and `apps/worker/.env.example`.

| Variable                            | Description                                                                                 | Default                 |
| ----------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------- |
| `SMTP_HOST`                         | SMTP server hostname (e.g. `smtp.gmail.com`, `smtp.resend.com`, `sandbox.smtp.mailtrap.io`) | `""`                    |
| `SMTP_PORT`                         | SMTP port (`465` for TLS, `587` for STARTTLS)                                               | `587`                   |
| `SMTP_EMAIL`                        | SMTP authentication username                                                                | `""`                    |
| `SMTP_PASSWORD`                     | SMTP authentication password / app password (Secret Manager in prod)                        | `""`                    |
| `SMTP_SECURE`                       | Use TLS (`true` automatically applied on port `465`)                                        | `false`                 |
| `SMTP_FROM_NAME`                    | Visible sender display name                                                                 | `Veyora`                |
| `SMTP_FROM_EMAIL`                   | Visible sender email address (falls back to `SMTP_EMAIL`)                                   | `""`                    |
| `WEB_URL`                           | Storefront base URL for CTAs                                                                | `http://localhost:3000` |
| `ADMIN_URL`                         | Admin portal base URL for staff invites                                                     | `http://localhost:3001` |
| `API_URL`                           | Backend API base URL                                                                        | `http://localhost:5000` |
| `EMAIL_ENABLED`                     | Master switch for email dispatch                                                            | `true`                  |
| `EMAIL_QUEUE_NAME`                  | BullMQ queue name                                                                           | `email`                 |
| `EMAIL_VERIFICATION_EXPIRY_MINUTES` | OTP validity window                                                                         | `10`                    |
| `PASSWORD_RESET_EXPIRY_MINUTES`     | Password reset OTP validity window                                                          | `15`                    |
| `EMAIL_OTP_LENGTH`                  | Numeric OTP digit length                                                                    | `6`                     |
| `EMAIL_MAX_RETRY_ATTEMPTS`          | BullMQ max retry attempts                                                                   | `5`                     |

## 3. Template Catalogue (`@veyora/utils`)

Rendered by `renderEmailTemplate(type, data, recipientName)` in `packages/utils/src/email/email-renderer.ts` with HTML escaping (`escapeHtml`) and plain-text alternatives:

| `EmailType`               | Trigger                             | Notes                                                       |
| ------------------------- | ----------------------------------- | ----------------------------------------------------------- |
| `otp`                     | User registration / resend OTP      | Single-use 6-digit OTP; never logged or stored in plaintext |
| `welcome`                 | First-time email verification       | Sent once per user (`email:welcome:<userId>`)               |
| `password-reset`          | Forgot password / reset OTP         | Time-limited reset code; never logged                       |
| `password-changed`        | Successful password reset           | Security confirmation notice                                |
| `login-alert`             | New login security notification     | Available via `EmailService`                                |
| `order-confirmation`      | Order created                       | Includes order number and INR total                         |
| `payment-confirmation`    | Payment verified / webhook captured | Includes order number and INR amount                        |
| `payment-failed`          | Payment failure notification        | Available via `EmailService`                                |
| `order-cancellation`      | Order cancelled                     | Includes order number and reason                            |
| `order-refund`            | Refund initiated / processed        | Includes order number and refunded INR amount               |
| `shipping-notification`   | Shipment created                    | Includes tracking number (AWB) and carrier                  |
| `delivery-confirmation`   | Shipment marked delivered           | Confirms package arrival                                    |
| `newsletter-confirmation` | Newsletter subscription             | Confirms subscription request                               |
| `newsletter-unsubscribe`  | Newsletter opt-out                  | Confirms unsubscribe                                        |
| `staff-invitation`        | Admin creates staff user            | Includes assigned role and Admin Portal link                |
| `admin-alert`             | Internal admin alert                | Operational notifications                                   |

## 4. Reliability, Retries & Idempotency

- **Idempotency**: Each job carries a deterministic `idempotencyKey` (stored as `eventId` with a unique index on `EmailDelivery`). Before sending, `processEmailJob` checks if `EmailDelivery.status === "sent"` and skips duplicate deliveries.
- **Error Classification**:
  - Permanent 5xx SMTP failures (`EAUTH`, `EENVELOPE`, `responseCode` 500–599) throw BullMQ `UnrecoverableError` to stop wasted retries.
  - Transient network/timeout/4xx errors (`ETIMEDOUT`, `ECONNECTION`, 421/450/451) are rethrown for BullMQ exponential backoff retries.
- **Security**:
  - OTPs and reset tokens are hashed with SHA-256 in `OtpService` and stripped from `EmailDelivery.safeMetadata` and structured logs.
  - Admin delivery monitoring endpoints (`/api/v1/admin/email-deliveries`) mask recipient addresses and forbid retrying `otp` or `password-reset` deliveries.

## 5. Production DNS & Deployment Checklist

1. **Secrets**: Store `SMTP_EMAIL` and `SMTP_PASSWORD` in Google Secret Manager (injected into Cloud Run `api` and `worker` services). Never expose SMTP env vars to Next.js client bundles (`NEXT_PUBLIC_*`).
2. **Domain Authentication**:
   - Configure **SPF** (`v=spf1 include:<provider> ~all`) on the sending domain.
   - Configure **DKIM** CNAME/TXT records from your SMTP provider.
   - Configure **DMARC** (`v=DMARC1; p=quarantine; rua=mailto:dmarc@veyora.luxury`).
3. **Testing**:
   - Run API email & auth tests: `npm run test --workspace=@veyora/api -- src/__tests__/email.test.ts src/__tests__/auth.test.ts`
   - Run Worker processor tests: `npm run test --workspace=@veyora/worker`
