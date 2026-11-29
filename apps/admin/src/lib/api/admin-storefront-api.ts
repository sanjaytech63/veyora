import { apiClient } from "./api-client";
import type {
  HeroSlide,
  PromotionalBanner,
  StorefrontHomepageData,
  HomepageSectionConfig,
  TrustBenefit,
} from "@veyora/types";
import type {
  CreateHeroSlideInput,
  UpdateHeroSlideInput,
  CreatePromotionalBannerInput,
  UpdatePromotionalBannerInput,
  UpdateHomepageConfigInput,
} from "@veyora/validators";

export const adminStorefrontApi = {
  getHomepage: () => apiClient.get<StorefrontHomepageData>("/storefront/homepage"),

  updateHomepageConfig: (data: UpdateHomepageConfigInput) =>
    apiClient.put<{ sections: HomepageSectionConfig[]; trustBenefits: TrustBenefit[] }>(
      "/admin/storefront/homepage",
      data
    ),

  // Hero Slides
  listHeroSlides: () => apiClient.get<HeroSlide[]>("/admin/storefront/hero-slides"),

  createHeroSlide: (data: CreateHeroSlideInput) =>
    apiClient.post<HeroSlide>("/admin/storefront/hero-slides", data),

  updateHeroSlide: (id: string, data: UpdateHeroSlideInput) =>
    apiClient.put<HeroSlide>(`/admin/storefront/hero-slides/${id}`, data),

  deleteHeroSlide: (id: string) =>
    apiClient.delete<{ deleted: boolean }>(`/admin/storefront/hero-slides/${id}`),

  // Promotional Banners
  listPromotionalBanners: () =>
    apiClient.get<PromotionalBanner[]>("/admin/storefront/promotional-banners"),

  createPromotionalBanner: (data: CreatePromotionalBannerInput) =>
    apiClient.post<PromotionalBanner>("/admin/storefront/promotional-banners", data),

  updatePromotionalBanner: (id: string, data: UpdatePromotionalBannerInput) =>
    apiClient.put<PromotionalBanner>(`/admin/storefront/promotional-banners/${id}`, data),

  deletePromotionalBanner: (id: string) =>
    apiClient.delete<{ deleted: boolean }>(`/admin/storefront/promotional-banners/${id}`),
};
