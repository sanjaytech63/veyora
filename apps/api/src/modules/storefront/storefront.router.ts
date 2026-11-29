import { Router } from "express";
import { storefrontController } from "./controllers/storefront.controller";
import { validate } from "../../middleware/validate-request";
import { requireAuth, optionalAuth, requireRole, requirePermission } from "../../middleware/auth";
import {
  createHeroSlideSchema,
  updateHeroSlideSchema,
  createPromotionalBannerSchema,
  updatePromotionalBannerSchema,
  updateHomepageConfigSchema,
  publishHomepageSchema,
  createFlashSaleSchema,
  updateFlashSaleSchema,
  createCampaignSchema,
  updateCampaignSchema,
  recordRecentlyViewedSchema,
  recordHomepageAnalyticsSchema,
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
router.get("/storefront/deals", storefrontController.getDeals.bind(storefrontController));
router.get(
  "/storefront/flash-sales/active",
  storefrontController.getActiveFlashSale.bind(storefrontController)
);
router.get(
  "/storefront/flash-sales/:slug",
  storefrontController.getFlashSaleBySlug.bind(storefrontController)
);
router.get(
  "/storefront/products/new-arrivals",
  storefrontController.getNewArrivals.bind(storefrontController)
);
router.get(
  "/storefront/products/top-selling",
  storefrontController.getTopSelling.bind(storefrontController)
);
router.get(
  "/storefront/products/recommended",
  optionalAuth,
  storefrontController.getRecommended.bind(storefrontController)
);
router.get(
  "/storefront/products/recently-viewed",
  optionalAuth,
  storefrontController.getRecentlyViewed.bind(storefrontController)
);
router.post(
  "/storefront/products/recently-viewed",
  optionalAuth,
  validate({ body: recordRecentlyViewedSchema }),
  storefrontController.recordRecentlyViewed.bind(storefrontController)
);
router.post(
  "/storefront/analytics/events",
  validate({ body: recordHomepageAnalyticsSchema }),
  storefrontController.recordAnalyticsEvent.bind(storefrontController)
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

// Admin Homepage Versioning, Draft, Publish & Rollback
router.get(
  "/admin/homepage",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:read"),
  storefrontController.getAdminHomepageState.bind(storefrontController)
);
router.put(
  "/admin/homepage/draft",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  validate({ body: updateHomepageConfigSchema }),
  storefrontController.saveHomepageDraft.bind(storefrontController)
);
router.post(
  "/admin/homepage/publish",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  validate({ body: publishHomepageSchema }),
  storefrontController.publishHomepage.bind(storefrontController)
);
router.post(
  "/admin/homepage/rollback/:versionId",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  storefrontController.rollbackHomepage.bind(storefrontController)
);
router.get(
  "/admin/homepage/analytics",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:read"),
  storefrontController.getHomepageAnalytics.bind(storefrontController)
);

// Admin Flash Sales
router.get(
  "/admin/flash-sales",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:read"),
  storefrontController.listFlashSales.bind(storefrontController)
);
router.post(
  "/admin/flash-sales",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  validate({ body: createFlashSaleSchema }),
  storefrontController.createFlashSale.bind(storefrontController)
);
router.patch(
  "/admin/flash-sales/:id",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  validate({ body: updateFlashSaleSchema }),
  storefrontController.updateFlashSale.bind(storefrontController)
);
router.post(
  "/admin/flash-sales/:id/activate",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  storefrontController.activateFlashSale.bind(storefrontController)
);
router.post(
  "/admin/flash-sales/:id/pause",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  storefrontController.pauseFlashSale.bind(storefrontController)
);
router.delete(
  "/admin/flash-sales/:id",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  storefrontController.deleteFlashSale.bind(storefrontController)
);

// Admin Campaigns
router.get(
  "/admin/campaigns",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:read"),
  storefrontController.listCampaigns.bind(storefrontController)
);
router.post(
  "/admin/campaigns",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  validate({ body: createCampaignSchema }),
  storefrontController.createCampaign.bind(storefrontController)
);
router.patch(
  "/admin/campaigns/:id",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  validate({ body: updateCampaignSchema }),
  storefrontController.updateCampaign.bind(storefrontController)
);
router.post(
  "/admin/campaigns/:id/publish",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  storefrontController.publishCampaign.bind(storefrontController)
);
router.post(
  "/admin/campaigns/:id/pause",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  storefrontController.pauseCampaign.bind(storefrontController)
);
router.post(
  "/admin/campaigns/:id/archive",
  requireAuth,
  requireRole("admin", "superadmin"),
  requirePermission("products:write"),
  storefrontController.archiveCampaign.bind(storefrontController)
);

export const storefrontRouter = router;
