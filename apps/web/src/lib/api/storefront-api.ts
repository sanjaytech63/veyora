import { apiClient } from "./api-client";
import type {
  FlashSaleDto,
  HeroSlide,
  Product,
  PromotionalBanner,
  StorefrontCategory,
  StorefrontHomepageData,
} from "@veyora/types";
import type { RecordHomepageAnalyticsInput } from "@veyora/validators";

export const storefrontApi = {
  getHomepage: async (signal?: AbortSignal): Promise<StorefrontHomepageData> => {
    return apiClient.get<StorefrontHomepageData>("/storefront/homepage", { signal });
  },

  getHeroSlides: async (signal?: AbortSignal): Promise<HeroSlide[]> => {
    const data = await apiClient.get<HeroSlide[]>("/storefront/hero-slides", { signal });
    return Array.isArray(data) ? data : [];
  },

  getCategories: async (signal?: AbortSignal): Promise<StorefrontCategory[]> => {
    const data = await apiClient.get<StorefrontCategory[]>("/storefront/categories", { signal });
    return Array.isArray(data) ? data : [];
  },

  getPromotionalBanners: async (signal?: AbortSignal): Promise<PromotionalBanner[]> => {
    const data = await apiClient.get<PromotionalBanner[]>("/storefront/promotional-banners", {
      signal,
    });
    return Array.isArray(data) ? data : [];
  },

  getActiveFlashSale: async (signal?: AbortSignal): Promise<FlashSaleDto | null> => {
    return apiClient.get<FlashSaleDto | null>("/storefront/flash-sales/active", { signal });
  },

  getRecommendedProducts: async (
    params?: { categoryId?: string; productId?: string; limit?: number },
    signal?: AbortSignal
  ): Promise<Product[]> => {
    const data = await apiClient.get<Product[]>("/storefront/products/recommended", {
      params,
      signal,
    });
    return Array.isArray(data) ? data : [];
  },

  getRecentlyViewedProducts: async (limit = 8, signal?: AbortSignal): Promise<Product[]> => {
    const data = await apiClient.get<Product[]>("/storefront/products/recently-viewed", {
      params: { limit },
      signal,
    });
    return Array.isArray(data) ? data : [];
  },

  recordRecentlyViewed: async (productId: string): Promise<void> => {
    await apiClient.post("/storefront/products/recently-viewed", { productId }).catch(() => {});
  },

  recordAnalyticsEvent: async (payload: RecordHomepageAnalyticsInput): Promise<void> => {
    await apiClient.post("/storefront/analytics/events", payload).catch(() => {});
  },
};
