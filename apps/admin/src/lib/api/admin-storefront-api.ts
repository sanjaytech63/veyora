import { apiClient } from "./api-client";
import type {
  HeroSlide,
  PromotionalBanner,
  StorefrontHomepageData,
  HomepageSectionConfig,
  HomepageAdminStateDto,
  HomepageAnalyticsSummaryDto,
  FlashSaleDto,
  CampaignDto,
  TrustBenefit,
} from "@veyora/types";
import type {
  CreateHeroSlideInput,
  UpdateHeroSlideInput,
  CreatePromotionalBannerInput,
  UpdatePromotionalBannerInput,
  UpdateHomepageConfigInput,
  CreateFlashSaleInput,
  UpdateFlashSaleInput,
  CreateCampaignInput,
  UpdateCampaignInput,
} from "@veyora/validators";

export const adminStorefrontApi = {
  getHomepage: () => apiClient.get<StorefrontHomepageData>("/storefront/homepage"),

  updateHomepageConfig: (data: UpdateHomepageConfigInput) =>
    apiClient.put<{ sections: HomepageSectionConfig[]; trustBenefits: TrustBenefit[] }>(
      "/admin/storefront/homepage",
      data
    ),

  // Admin Draft / Publish / Rollback & Analytics
  getAdminHomepageState: () => apiClient.get<HomepageAdminStateDto>("/admin/homepage"),

  saveHomepageDraft: (data: UpdateHomepageConfigInput) =>
    apiClient.put<HomepageAdminStateDto>("/admin/homepage/draft", data),

  publishHomepage: (note?: string) =>
    apiClient.post<HomepageAdminStateDto>("/admin/homepage/publish", { note }),

  rollbackHomepage: (versionId: string) =>
    apiClient.post<HomepageAdminStateDto>(`/admin/homepage/rollback/${versionId}`),

  getHomepageAnalytics: (windowDays = 30) =>
    apiClient.get<HomepageAnalyticsSummaryDto>("/admin/homepage/analytics", {
      params: { windowDays },
    }),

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

  // Flash Sales
  listFlashSales: () => apiClient.get<FlashSaleDto[]>("/admin/flash-sales"),

  createFlashSale: (data: CreateFlashSaleInput) =>
    apiClient.post<FlashSaleDto>("/admin/flash-sales", data),

  updateFlashSale: (id: string, data: UpdateFlashSaleInput) =>
    apiClient.patch<FlashSaleDto>(`/admin/flash-sales/${id}`, data),

  activateFlashSale: (id: string) =>
    apiClient.post<FlashSaleDto>(`/admin/flash-sales/${id}/activate`),

  pauseFlashSale: (id: string) => apiClient.post<FlashSaleDto>(`/admin/flash-sales/${id}/pause`),

  deleteFlashSale: (id: string) =>
    apiClient.delete<{ deleted: boolean }>(`/admin/flash-sales/${id}`),

  // Campaigns
  listCampaigns: () => apiClient.get<CampaignDto[]>("/admin/campaigns"),

  createCampaign: (data: CreateCampaignInput) =>
    apiClient.post<CampaignDto>("/admin/campaigns", data),

  updateCampaign: (id: string, data: UpdateCampaignInput) =>
    apiClient.patch<CampaignDto>(`/admin/campaigns/${id}`, data),

  publishCampaign: (id: string) => apiClient.post<CampaignDto>(`/admin/campaigns/${id}/publish`),

  pauseCampaign: (id: string) => apiClient.post<CampaignDto>(`/admin/campaigns/${id}/pause`),

  archiveCampaign: (id: string) => apiClient.post<CampaignDto>(`/admin/campaigns/${id}/archive`),
};
