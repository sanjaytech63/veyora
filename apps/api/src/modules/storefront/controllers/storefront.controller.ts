import { Request, Response, NextFunction } from "express";
import { storefrontService } from "../services/storefront.service";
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
}

export const storefrontController = new StorefrontController();
