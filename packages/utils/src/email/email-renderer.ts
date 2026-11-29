import type { EmailType } from "@veyora/types";

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

export function escapeHtml(input: unknown): string {
  const str = input === null || input === undefined ? "" : String(input);
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeUrl(url: unknown, fallback = "#"): string {
  const str = typeof url === "string" ? url.trim() : "";
  if (str.startsWith("https://") || str.startsWith("http://") || str.startsWith("/")) {
    return escapeHtml(str);
  }
  return fallback;
}

export function EmailHeader(brandName = "VEYORA"): string {
  return `
    <tr>
      <td style="padding: 28px 32px 20px; border-bottom: 1px solid #ece6df; text-align: center;">
        <span style="font-family: Georgia, 'Times New Roman', serif; font-size: 24px; font-weight: 700; letter-spacing: 0.14em; color: #1a1715;">
          ${escapeHtml(brandName)}
        </span>
      </td>
    </tr>`;
}

export function EmailFooter(supportEmail = "support@veyora.local"): string {
  return `
    <tr>
      <td style="padding: 24px 32px 32px; border-top: 1px solid #ece6df; text-align: center; font-size: 12px; line-height: 1.6; color: #6e655f;">
        <p style="margin: 0 0 8px;">Need assistance? Contact us at <a href="mailto:${escapeHtml(supportEmail)}" style="color: #7a1c36; text-decoration: none;">${escapeHtml(supportEmail)}</a></p>
        <p style="margin: 0;">&copy; ${new Date().getFullYear()} Veyora. All rights reserved.</p>
      </td>
    </tr>`;
}

export function EmailButton(label: string, href: string): string {
  return `
    <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 24px 0;">
      <tr>
        <td style="border-radius: 6px; background-color: #18181b;">
          <a href="${safeUrl(href)}" target="_blank" style="display: inline-block; padding: 12px 24px; font-size: 13px; font-weight: 600; color: #ffffff; text-decoration: none; letter-spacing: 0.04em;">
            ${escapeHtml(label)}
          </a>
        </td>
      </tr>
    </table>`;
}

export function EmailOtp(otp: string, expiryMinutes: number): string {
  return `
    <div style="margin: 24px 0; padding: 20px; background-color: #faf7f4; border: 1px solid #e6ddd5; border-radius: 8px; text-align: center;">
      <p style="margin: 0 0 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.16em; color: #6e655f;">Your Verification Code</p>
      <p style="margin: 0; font-family: 'Courier New', monospace; font-size: 32px; font-weight: 700; letter-spacing: 0.28em; color: #18181b;">
        ${escapeHtml(otp)}
      </p>
      <p style="margin: 10px 0 0; font-size: 12px; color: #6e655f;">
        Valid for ${escapeHtml(expiryMinutes)} minutes. Never share this code with anyone.
      </p>
    </div>`;
}

export function EmailInfoCard(rows: Array<{ label: string; value: string }>): string {
  const items = rows
    .map(
      (r) => `
      <tr>
        <td style="padding: 6px 0; font-size: 13px; color: #6e655f;">${escapeHtml(r.label)}</td>
        <td style="padding: 6px 0; font-size: 13px; font-weight: 600; color: #1a1715; text-align: right;">${escapeHtml(r.value)}</td>
      </tr>`
    )
    .join("");
  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin: 20px 0; padding: 16px 20px; background-color: #faf7f4; border: 1px solid #e6ddd5; border-radius: 8px;">
      ${items}
    </table>`;
}

export function EmailOrderSummary(
  orderNumber: string,
  total: number | string,
  extraRows: Array<{ label: string; value: string }> = []
): string {
  return EmailInfoCard([
    { label: "Order Number", value: `#${orderNumber}` },
    { label: "Total Amount", value: `₹${Number(total || 0).toLocaleString("en-IN")}` },
    ...extraRows,
  ]);
}

export function EmailSecurityNotice(message: string): string {
  return `
    <div style="margin: 20px 0 0; padding: 12px 16px; background-color: #fdf6f6; border-left: 3px solid #7a1c36; font-size: 12px; line-height: 1.5; color: #524844;">
      ${escapeHtml(message)}
    </div>`;
}

export function EmailDivider(): string {
  return `<hr style="border: 0; border-top: 1px solid #ece6df; margin: 20px 0;" />`;
}

export function EmailLayout(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f6f3ef; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1a1715;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding: 32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width: 580px; background-color: #ffffff; border: 1px solid #e8e1d9; border-radius: 10px; overflow: hidden;">
          ${EmailHeader()}
          <tr>
            <td style="padding: 32px;">
              ${bodyHtml}
            </td>
          </tr>
          ${EmailFooter()}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderEmailTemplate(
  type: EmailType,
  data: Record<string, unknown>,
  recipientName?: string
): RenderedEmail {
  const name =
    recipientName || (typeof data["firstName"] === "string" ? data["firstName"] : "Customer");
  const webUrl = typeof data["webUrl"] === "string" ? data["webUrl"] : "http://localhost:3000";
  const adminUrl =
    typeof data["adminUrl"] === "string" ? data["adminUrl"] : "http://localhost:3001";

  switch (type) {
    case "otp": {
      const otp = String(data["otp"] || "");
      const expiry = Number(data["expiryMinutes"] || 10);
      const subject = "Verify your Veyora email address";
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">Verify your email address</h1>
         <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a433e;">Hello ${escapeHtml(name)}, use the verification code below to confirm your Veyora email address.</p>
         ${EmailOtp(otp, expiry)}
         ${EmailSecurityNotice("If you did not create a Veyora account, you can safely ignore this email.")}`
      );
      const text = `Hello ${name},\n\nYour Veyora verification code is: ${otp}\nIt expires in ${expiry} minutes.\n\nIf you did not request this, please ignore this email.`;
      return { subject, html, text };
    }

    case "welcome": {
      const subject = "Welcome to Veyora — Your account is ready!";
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">Welcome to Veyora, ${escapeHtml(name)}!</h1>
         <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a433e;">Your email has been verified and your account is ready. Explore our latest collections and curated ethnic wear.</p>
         ${EmailButton("Shop Now", `${webUrl}/shop`)}
         <p style="margin: 0; font-size: 13px; color: #6e655f;">Manage your profile and orders anytime in <a href="${safeUrl(`${webUrl}/account`)}" style="color: #7a1c36;">My Account</a>.</p>`
      );
      const text = `Welcome to Veyora, ${name}!\n\nYour account is verified and ready.\nShop now: ${webUrl}/shop`;
      return { subject, html, text };
    }

    case "password-reset": {
      const otp = typeof data["otp"] === "string" ? data["otp"] : "";
      const resetUrl =
        typeof data["resetUrl"] === "string" ? data["resetUrl"] : `${webUrl}/reset-password`;
      const expiry = Number(data["expiryMinutes"] || 15);
      const subject = "Reset your Veyora password";
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">Reset your password</h1>
         <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a433e;">Hello ${escapeHtml(name)}, we received a request to reset your Veyora password.</p>
         ${otp ? EmailOtp(otp, expiry) : ""}
         ${EmailButton("Reset Password", resetUrl)}
         ${EmailSecurityNotice(`This reset request expires in ${expiry} minutes. If you did not request a password reset, please ignore this message.`)}`
      );
      const text = `Hello ${name},\n\nReset your Veyora password at: ${resetUrl}\n${otp ? `Reset code: ${otp}\n` : ""}Expires in ${expiry} minutes.`;
      return { subject, html, text };
    }

    case "password-changed": {
      const timestamp = String(data["timestamp"] || new Date().toISOString());
      const subject = "Your Veyora password has been changed";
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">Password Changed</h1>
         <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a433e;">Hello ${escapeHtml(name)}, your Veyora account password was successfully updated.</p>
         ${EmailInfoCard([{ label: "Changed At", value: timestamp }])}
         ${EmailSecurityNotice("If you did not make this change, please contact support immediately and secure your account.")}`
      );
      const text = `Hello ${name},\n\nYour Veyora password was changed at ${timestamp}. If this was not you, contact support immediately.`;
      return { subject, html, text };
    }

    case "login-alert": {
      const ip = String(data["ipAddress"] || "Unknown IP");
      const subject = "New sign-in to your Veyora account";
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">New Account Sign-In</h1>
         <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a433e;">Hello ${escapeHtml(name)}, a new sign-in was recorded for your account.</p>
         ${EmailInfoCard([{ label: "IP Address", value: ip }])}
         ${EmailSecurityNotice("If you recognize this activity, no action is needed.")}`
      );
      const text = `Hello ${name},\n\nNew sign-in detected from IP: ${ip}.`;
      return { subject, html, text };
    }

    case "order-confirmation": {
      const orderNumber = String(data["orderNumber"] || "N/A");
      const total = data["total"] ?? 0;
      const subject = `Order Confirmed — #${orderNumber}`;
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">Thank you for your order!</h1>
         <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a433e;">Hello ${escapeHtml(name)}, we have received your order and are preparing it for dispatch.</p>
         ${EmailOrderSummary(orderNumber, String(total))}
         ${EmailButton("View Order", `${webUrl}/orders`)}`
      );
      const text = `Thank you, ${name}!\n\nOrder #${orderNumber} confirmed. Total: ₹${total}.\nView order: ${webUrl}/orders`;
      return { subject, html, text };
    }

    case "payment-confirmation": {
      const orderNumber = String(data["orderNumber"] || "N/A");
      const amount = data["amount"] ?? 0;
      const subject = `Payment Received — Order #${orderNumber}`;
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">Payment Confirmed</h1>
         <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a433e;">Hello ${escapeHtml(name)}, your payment has been verified.</p>
         ${EmailOrderSummary(orderNumber, String(amount), [{ label: "Payment Status", value: "Paid" }])}
         ${EmailButton("Track Order", `${webUrl}/tracking`)}`
      );
      const text = `Payment confirmed for Order #${orderNumber} (₹${amount}).`;
      return { subject, html, text };
    }

    case "payment-failed": {
      const orderNumber = String(data["orderNumber"] || "N/A");
      const subject = `Payment Failed — Order #${orderNumber}`;
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">Payment Unsuccessful</h1>
         <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a433e;">Hello ${escapeHtml(name)}, we could not process payment for Order #${escapeHtml(orderNumber)}. You can retry payment from your orders page.</p>
         ${EmailButton("Retry Payment", `${webUrl}/orders`)}`
      );
      const text = `Payment failed for Order #${orderNumber}. Retry at: ${webUrl}/orders`;
      return { subject, html, text };
    }

    case "order-cancellation": {
      const orderNumber = String(data["orderNumber"] || "N/A");
      const subject = `Order Cancelled — #${orderNumber}`;
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">Order Cancelled</h1>
         <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a433e;">Hello ${escapeHtml(name)}, Order #${escapeHtml(orderNumber)} has been cancelled as requested.</p>
         ${EmailButton("View Orders", `${webUrl}/orders`)}`
      );
      const text = `Order #${orderNumber} has been cancelled.`;
      return { subject, html, text };
    }

    case "order-refund": {
      const orderNumber = String(data["orderNumber"] || "N/A");
      const amount = data["amount"] ?? 0;
      const subject = `Refund Processed — Order #${orderNumber}`;
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">Refund Processed</h1>
         <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a433e;">Hello ${escapeHtml(name)}, a refund has been initiated for Order #${escapeHtml(orderNumber)}.</p>
         ${EmailInfoCard([
           { label: "Order Number", value: `#${orderNumber}` },
           { label: "Refund Amount", value: `₹${Number(amount || 0).toLocaleString("en-IN")}` },
         ])}`
      );
      const text = `Refund of ₹${amount} processed for Order #${orderNumber}.`;
      return { subject, html, text };
    }

    case "shipping-notification": {
      const orderNumber = String(data["orderNumber"] || "N/A");
      const trackingNumber = String(data["trackingNumber"] || "N/A");
      const carrier = String(data["carrier"] || "Veyora Courier");
      const subject = `Your Order #${orderNumber} Has Shipped`;
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">Your Order is on the Way</h1>
         <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a433e;">Hello ${escapeHtml(name)}, your order has been dispatched.</p>
         ${EmailInfoCard([
           { label: "Order Number", value: `#${orderNumber}` },
           { label: "Carrier", value: carrier },
           { label: "Tracking Number", value: trackingNumber },
         ])}
         ${EmailButton("Track Shipment", `${webUrl}/tracking`)}`
      );
      const text = `Order #${orderNumber} shipped via ${carrier}. Tracking: ${trackingNumber}`;
      return { subject, html, text };
    }

    case "delivery-confirmation": {
      const orderNumber = String(data["orderNumber"] || "N/A");
      const subject = `Order Delivered — #${orderNumber}`;
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">Order Delivered</h1>
         <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a433e;">Hello ${escapeHtml(name)}, your Order #${orderNumber} has been delivered. We hope you love your purchase!</p>
         ${EmailButton("View Order", `${webUrl}/orders`)}`
      );
      const text = `Order #${orderNumber} has been delivered.`;
      return { subject, html, text };
    }

    case "newsletter-confirmation": {
      const subject = "Subscribed to Veyora Updates";
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">You're Subscribed!</h1>
         <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a433e;">Thank you for subscribing to Veyora newsletter updates, new arrivals, and seasonal edits.</p>
         ${EmailButton("Explore Storefront", webUrl)}`
      );
      const text = `Thank you for subscribing to Veyora updates! Visit: ${webUrl}`;
      return { subject, html, text };
    }

    case "newsletter-unsubscribe": {
      const subject = "Unsubscribed from Veyora Newsletter";
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">Unsubscribed</h1>
         <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #4a433e;">You have been unsubscribed from Veyora marketing emails.</p>`
      );
      const text = `You have been unsubscribed from Veyora newsletter emails.`;
      return { subject, html, text };
    }

    case "staff-invitation": {
      const inviteUrl = String(data["inviteUrl"] || adminUrl);
      const role = String(data["role"] || "staff");
      const subject = "You're invited to join Veyora Admin";
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">Admin Team Invitation</h1>
         <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a433e;">Hello ${escapeHtml(name)}, you have been invited to join the Veyora Admin Portal with role: <strong>${escapeHtml(role)}</strong>.</p>
         ${EmailButton("Accept Invitation", inviteUrl)}
         ${EmailSecurityNotice("This invitation link is single-use and expires automatically.")}`
      );
      const text = `Hello ${name},\n\nYou are invited to Veyora Admin (${role}). Accept invitation: ${inviteUrl}`;
      return { subject, html, text };
    }

    case "admin-alert":
    default: {
      const title = String(data["title"] || "Veyora Security & System Notification");
      const message = String(data["message"] || "An administrative event occurred.");
      const subject = title;
      const html = EmailLayout(
        subject,
        `<h1 style="margin: 0 0 12px; font-size: 20px;">${escapeHtml(title)}</h1>
         <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #4a433e;">${escapeHtml(message)}</p>
         ${EmailButton("Open Admin Portal", adminUrl)}`
      );
      const text = `${title}\n\n${message}\n${adminUrl}`;
      return { subject, html, text };
    }
  }
}
