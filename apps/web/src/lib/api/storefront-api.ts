import { apiClient } from "./api-client";
import type {
  HeroSlide,
  PromotionalBanner,
  StorefrontCategory,
  StorefrontHomepageData,
} from "@veyora/types";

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
};
