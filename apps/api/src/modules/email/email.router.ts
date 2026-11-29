import { Router } from "express";
import { emailController } from "./email.controller";
import { requireAuth, requireRole, requirePermission } from "../../middleware/auth";

const router = Router();

router.get(
  "/admin/email-deliveries",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("read:system"),
  emailController.listDeliveries.bind(emailController)
);

router.get(
  "/admin/email-deliveries/:id",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("read:system"),
  emailController.getDelivery.bind(emailController)
);

router.post(
  "/admin/email-deliveries/:id/retry",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("manage:system"),
  emailController.retryDelivery.bind(emailController)
);

export const emailRouter = router;
