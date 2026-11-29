import { Router } from "express";
import { storefrontController } from "./controllers/storefront.controller";
import { validate } from "../../middleware/validate-request";
import { requireAuth, requireRole, requirePermission } from "../../middleware/auth";
import {
  createHeroSlideSchema,
  updateHeroSlideSchema,
  createPromotionalBannerSchema,
  updatePromotionalBannerSchema,
  updateHomepageConfigSchema,
} from "@veyora/validators";

const router = Router();

// Public Storefront Routes
router.get("/storefront/homepage", storefrontController.getHomepage.bind(storefrontController));
router.get(
  "/storefront/hero-slides",
  storefrontController.getHeroSlides.bind(storefrontController)
);
router.get("/storefront/categories", storefrontController.getCategories.bind(storefrontController));
router.get(
  "/storefront/promotional-banners",
  storefrontController.getPromotionalBanners.bind(storefrontController)
);

// Protected Admin Storefront Routes
router.get(
  "/admin/storefront/hero-slides",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:read"),
  storefrontController.listAllHeroSlides.bind(storefrontController)
);
router.post(
  "/admin/storefront/hero-slides",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  validate({ body: createHeroSlideSchema }),
  storefrontController.createHeroSlide.bind(storefrontController)
);
router.put(
  "/admin/storefront/hero-slides/:id",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  validate({ body: updateHeroSlideSchema }),
  storefrontController.updateHeroSlide.bind(storefrontController)
);
router.delete(
  "/admin/storefront/hero-slides/:id",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  storefrontController.deleteHeroSlide.bind(storefrontController)
);

router.get(
  "/admin/storefront/promotional-banners",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:read"),
  storefrontController.listAllPromotionalBanners.bind(storefrontController)
);
router.post(
  "/admin/storefront/promotional-banners",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  validate({ body: createPromotionalBannerSchema }),
  storefrontController.createPromotionalBanner.bind(storefrontController)
);
router.put(
  "/admin/storefront/promotional-banners/:id",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  validate({ body: updatePromotionalBannerSchema }),
  storefrontController.updatePromotionalBanner.bind(storefrontController)
);
router.delete(
  "/admin/storefront/promotional-banners/:id",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  storefrontController.deletePromotionalBanner.bind(storefrontController)
);

router.put(
  "/admin/storefront/homepage",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  validate({ body: updateHomepageConfigSchema }),
  storefrontController.updateHomepageConfig.bind(storefrontController)
);

export const storefrontRouter = router;
