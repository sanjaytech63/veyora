import { Request, Response, NextFunction } from "express";
import { storefrontService } from "../services/storefront.service";
import { merchandisingService } from "../services/merchandising.service";
import { auditLogService } from "../../rbac/services/audit-log.service";
import { sendSuccess } from "../../../utils/response";

export class StorefrontController {
  async getHomepage(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await storefrontService.getHomepageData();
      sendSuccess(res, {
        statusCode: 200,
        code: "STOREFRONT_HOMEPAGE_FETCHED",
        message: "Storefront homepage data retrieved successfully.",
        data,
      });
    } catch (error) {
      next(error);
    }
  }

  async getHeroSlides(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const slides = await storefrontService.getActiveHeroSlides();
      sendSuccess(res, {
        statusCode: 200,
        code: "HERO_SLIDES_FETCHED",
        message: "Hero slides retrieved successfully.",
        data: slides,
      });
    } catch (error) {
      next(error);
    }
  }

  async getCategories(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categories = await storefrontService.getStorefrontCategories();
      sendSuccess(res, {
        statusCode: 200,
        code: "STOREFRONT_CATEGORIES_FETCHED",
        message: "Storefront categories retrieved successfully.",
        data: categories,
      });
    } catch (error) {
      next(error);
    }
  }

  async getPromotionalBanners(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const banners = await storefrontService.getActivePromotionalBanners();
      sendSuccess(res, {
        statusCode: 200,
        code: "PROMOTIONAL_BANNERS_FETCHED",
        message: "Promotional banners retrieved successfully.",
        data: banners,
      });
    } catch (error) {
      next(error);
    }
  }

  // Admin handlers
  async listAllHeroSlides(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const slides = await storefrontService.listAllHeroSlides();
      sendSuccess(res, {
        statusCode: 200,
        code: "HERO_SLIDES_FETCHED",
        message: "All hero slides retrieved successfully.",
        data: slides,
      });
    } catch (error) {
      next(error);
    }
  }

  async createHeroSlide(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const slide = await storefrontService.createHeroSlide(req.body);
      sendSuccess(res, {
        statusCode: 201,
        code: "HERO_SLIDE_CREATED",
        message: "Hero slide created successfully.",
        data: slide,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateHeroSlide(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const slide = await storefrontService.updateHeroSlide(req.params["id"]!, req.body);
      sendSuccess(res, {
        statusCode: 200,
        code: "HERO_SLIDE_UPDATED",
        message: "Hero slide updated successfully.",
        data: slide,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteHeroSlide(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await storefrontService.deleteHeroSlide(req.params["id"]!);
      sendSuccess(res, {
        statusCode: 200,
        code: "HERO_SLIDE_DELETED",
        message: "Hero slide deleted successfully.",
        data: { deleted: true },
      });
    } catch (error) {
      next(error);
    }
  }

  async listAllPromotionalBanners(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const banners = await storefrontService.listAllPromotionalBanners();
      sendSuccess(res, {
        statusCode: 200,
        code: "PROMOTIONAL_BANNERS_FETCHED",
        message: "All promotional banners retrieved successfully.",
        data: banners,
      });
    } catch (error) {
      next(error);
    }
  }

  async createPromotionalBanner(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const banner = await storefrontService.createPromotionalBanner(req.body);
      sendSuccess(res, {
        statusCode: 201,
        code: "PROMOTIONAL_BANNER_CREATED",
        message: "Promotional banner created successfully.",
        data: banner,
      });
    } catch (error) {
      next(error);
    }
  }

  async updatePromotionalBanner(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const banner = await storefrontService.updatePromotionalBanner(req.params["id"]!, req.body);
      sendSuccess(res, {
        statusCode: 200,
        code: "PROMOTIONAL_BANNER_UPDATED",
        message: "Promotional banner updated successfully.",
        data: banner,
      });
    } catch (error) {
      next(error);
    }
  }

  async deletePromotionalBanner(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await storefrontService.deletePromotionalBanner(req.params["id"]!);
      sendSuccess(res, {
        statusCode: 200,
        code: "PROMOTIONAL_BANNER_DELETED",
        message: "Promotional banner deleted successfully.",
        data: { deleted: true },
      });
    } catch (error) {
      next(error);
    }
  }

  async updateHomepageConfig(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const config = await storefrontService.updateHomepageConfig(req.body);
      sendSuccess(res, {
        statusCode: 200,
        code: "HOMEPAGE_CONFIG_UPDATED",
        message: "Homepage configuration updated successfully.",
        data: config,
      });
    } catch (error) {
      next(error);
    }
  }

  // ==========================================
  // Public Merchandising Endpoints
  // ==========================================

  async getDeals(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : 12;
      const minDiscountPercent = req.query.minDiscount ? Number(req.query.minDiscount) : 0;
      const items = await merchandisingService.getDealsProducts({ limit, minDiscountPercent });
      sendSuccess(res, {
        statusCode: 200,
        code: "STOREFRONT_DEALS_FETCHED",
        message: "Deals products retrieved successfully.",
        data: items,
      });
    } catch (error) {
      next(error);
    }
  }

  async getActiveFlashSale(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const sale = await merchandisingService.getActiveFlashSale();
      sendSuccess(res, {
        statusCode: 200,
        code: "FLASH_SALE_FETCHED",
        message: "Active flash sale retrieved successfully.",
        data: sale,
      });
    } catch (error) {
      next(error);
    }
  }

  async getFlashSaleBySlug(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const sale = await merchandisingService.getFlashSaleBySlug(req.params["slug"]!);
      sendSuccess(res, {
        statusCode: 200,
        code: "FLASH_SALE_FETCHED",
        message: "Flash sale retrieved successfully.",
        data: sale,
      });
    } catch (error) {
      next(error);
    }
  }

  async getNewArrivals(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : 12;
      const items = await merchandisingService.getNewArrivalsProducts({ limit });
      sendSuccess(res, {
        statusCode: 200,
        code: "NEW_ARRIVALS_FETCHED",
        message: "New arrivals retrieved successfully.",
        data: items,
      });
    } catch (error) {
      next(error);
    }
  }

  async getTopSelling(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : 12;
      const windowDays = req.query.windowDays ? Number(req.query.windowDays) : 30;
      const items = await merchandisingService.getTopSellingProducts({ limit, windowDays });
      sendSuccess(res, {
        statusCode: 200,
        code: "TOP_SELLING_FETCHED",
        message: "Top selling products retrieved successfully.",
        data: items,
      });
    } catch (error) {
      next(error);
    }
  }

  async getRecommended(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : 8;
      const categoryId =
        typeof req.query.categoryId === "string" ? req.query.categoryId : undefined;
      const productId = typeof req.query.productId === "string" ? req.query.productId : undefined;
      const items = await merchandisingService.getRecommendedProducts({
        userId: req.user?.id,
        categoryId,
        productId,
        limit,
      });
      sendSuccess(res, {
        statusCode: 200,
        code: "RECOMMENDED_PRODUCTS_FETCHED",
        message: "Recommended products retrieved successfully.",
        data: items,
      });
    } catch (error) {
      next(error);
    }
  }

  async getRecentlyViewed(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const limit = req.query.limit ? Number(req.query.limit) : 8;
      const items = req.user?.id
        ? await merchandisingService.getRecentlyViewedProducts(req.user.id, limit)
        : [];
      sendSuccess(res, {
        statusCode: 200,
        code: "RECENTLY_VIEWED_FETCHED",
        message: "Recently viewed products retrieved successfully.",
        data: items,
      });
    } catch (error) {
      next(error);
    }
  }

  async recordRecentlyViewed(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (req.user?.id) {
        await merchandisingService.recordRecentlyViewed(req.user.id, req.body.productId);
      }
      sendSuccess(res, {
        statusCode: 200,
        code: "RECENTLY_VIEWED_RECORDED",
        message: "Product view recorded.",
        data: { recorded: Boolean(req.user?.id) },
      });
    } catch (error) {
      next(error);
    }
  }

  async recordAnalyticsEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await merchandisingService.recordAnalyticsEvent(req.body);
      sendSuccess(res, {
        statusCode: 202,
        code: "ANALYTICS_EVENT_ACCEPTED",
        message: "Analytics event accepted.",
        data: { accepted: true },
      });
    } catch (error) {
      next(error);
    }
  }

  // ==========================================
  // Admin Homepage Draft / Publish / Rollback
  // ==========================================

  async getAdminHomepageState(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const state = await storefrontService.getAdminHomepageState();
      sendSuccess(res, {
        statusCode: 200,
        code: "ADMIN_HOMEPAGE_FETCHED",
        message: "Homepage merchandising state retrieved successfully.",
        data: state,
      });
    } catch (error) {
      next(error);
    }
  }

  async saveHomepageDraft(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const state = await storefrontService.saveHomepageDraft(req.body);
      sendSuccess(res, {
        statusCode: 200,
        code: "HOMEPAGE_DRAFT_SAVED",
        message: "Homepage draft saved successfully.",
        data: state,
      });
    } catch (error) {
      next(error);
    }
  }

  async publishHomepage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const state = await storefrontService.publishHomepage(req.user?.email, req.body?.note);
      if (req.user) {
        await auditLogService
          .log(
            { id: req.user.id, email: req.user.email, role: req.user.role },
            "HOMEPAGE_PUBLISHED",
            "homepage",
            `v${state.publishedVersion}`,
            { version: state.publishedVersion, note: req.body?.note }
          )
          .catch(() => {});
      }
      sendSuccess(res, {
        statusCode: 200,
        code: "HOMEPAGE_PUBLISHED",
        message: `Homepage published as v${state.publishedVersion}.`,
        data: state,
      });
    } catch (error) {
      next(error);
    }
  }

  async rollbackHomepage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const state = await storefrontService.rollbackHomepage(
        req.params["versionId"]!,
        req.user?.email
      );
      if (req.user) {
        await auditLogService
          .log(
            { id: req.user.id, email: req.user.email, role: req.user.role },
            "HOMEPAGE_ROLLED_BACK",
            "homepage",
            req.params["versionId"]!,
            { newPublishedVersion: state.publishedVersion }
          )
          .catch(() => {});
      }
      sendSuccess(res, {
        statusCode: 200,
        code: "HOMEPAGE_ROLLED_BACK",
        message: `Homepage rolled back and published as v${state.publishedVersion}.`,
        data: state,
      });
    } catch (error) {
      next(error);
    }
  }

  // ==========================================
  // Admin Flash Sales & Campaigns & Analytics
  // ==========================================

  async listFlashSales(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await merchandisingService.listFlashSales();
      sendSuccess(res, {
        statusCode: 200,
        code: "FLASH_SALES_FETCHED",
        message: "Flash sales retrieved successfully.",
        data: items,
      });
    } catch (error) {
      next(error);
    }
  }

  async createFlashSale(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const created = await merchandisingService.createFlashSale(req.body, req.user?.id);
      sendSuccess(res, {
        statusCode: 201,
        code: "FLASH_SALE_CREATED",
        message: "Flash sale created successfully.",
        data: created,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateFlashSale(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await merchandisingService.updateFlashSale(req.params["id"]!, req.body);
      sendSuccess(res, {
        statusCode: 200,
        code: "FLASH_SALE_UPDATED",
        message: "Flash sale updated successfully.",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }

  async activateFlashSale(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await merchandisingService.setFlashSaleStatus(req.params["id"]!, "active");
      sendSuccess(res, {
        statusCode: 200,
        code: "FLASH_SALE_ACTIVATED",
        message: "Flash sale activated.",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }

  async pauseFlashSale(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await merchandisingService.setFlashSaleStatus(req.params["id"]!, "paused");
      sendSuccess(res, {
        statusCode: 200,
        code: "FLASH_SALE_PAUSED",
        message: "Flash sale paused.",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteFlashSale(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await merchandisingService.deleteFlashSale(req.params["id"]!);
      sendSuccess(res, {
        statusCode: 200,
        code: "FLASH_SALE_DELETED",
        message: "Flash sale deleted.",
        data: { deleted: true },
      });
    } catch (error) {
      next(error);
    }
  }

  async listCampaigns(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const items = await merchandisingService.listCampaigns();
      sendSuccess(res, {
        statusCode: 200,
        code: "CAMPAIGNS_FETCHED",
        message: "Campaigns retrieved successfully.",
        data: items,
      });
    } catch (error) {
      next(error);
    }
  }

  async createCampaign(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const created = await merchandisingService.createCampaign(req.body, req.user?.id);
      sendSuccess(res, {
        statusCode: 201,
        code: "CAMPAIGN_CREATED",
        message: "Campaign created successfully.",
        data: created,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateCampaign(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await merchandisingService.updateCampaign(req.params["id"]!, req.body);
      sendSuccess(res, {
        statusCode: 200,
        code: "CAMPAIGN_UPDATED",
        message: "Campaign updated successfully.",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }

  async publishCampaign(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await merchandisingService.setCampaignStatus(req.params["id"]!, "active");
      sendSuccess(res, {
        statusCode: 200,
        code: "CAMPAIGN_PUBLISHED",
        message: "Campaign published.",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }

  async pauseCampaign(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await merchandisingService.setCampaignStatus(req.params["id"]!, "paused");
      sendSuccess(res, {
        statusCode: 200,
        code: "CAMPAIGN_PAUSED",
        message: "Campaign paused.",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }

  async archiveCampaign(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const updated = await merchandisingService.setCampaignStatus(req.params["id"]!, "archived");
      sendSuccess(res, {
        statusCode: 200,
        code: "CAMPAIGN_ARCHIVED",
        message: "Campaign archived.",
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  }

  async getHomepageAnalytics(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const windowDays = req.query.windowDays ? Number(req.query.windowDays) : 30;
      const summary = await merchandisingService.getAnalyticsSummary(windowDays);
      sendSuccess(res, {
        statusCode: 200,
        code: "HOMEPAGE_ANALYTICS_FETCHED",
        message: "Homepage analytics retrieved successfully.",
        data: summary,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const storefrontController = new StorefrontController();
