import type { Brand, Category, Collection, DiscountConfig, Product } from "./catalog";

export type HomepageSectionType =
  | "hero"
  | "categories"
  | "products"
  | "promotional-banner"
  | "trust-benefits"
  | "announcement-bar"
  | "featured-collections"
  | "featured-brands"
  | "deals"
  | "flash-sale"
  | "new-arrivals"
  | "recommended-products"
  | "top-selling"
  | "recently-viewed";

export type StorefrontProductFilter =
  | "featured"
  | "trending"
  | "bestseller"
  | "new-arrivals"
  | "sale"
  | "deals"
  | "top-selling"
  | "recommended";

export type SectionSelectionMode = "auto" | "manual" | "category" | "collection" | "campaign";

export interface AnnouncementBarConfig {
  enabled: boolean;
  text: string;
  linkLabel?: string;
  linkUrl?: string;
  startsAt?: string | null;
  endsAt?: string | null;
}

export interface HomepageSectionConfig {
  id: string;
  type: HomepageSectionType;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  viewAllHref?: string;
  productFilter?: StorefrontProductFilter;
  selectionMode?: SectionSelectionMode;
  productIds?: string[];
  categoryIds?: string[];
  collectionIds?: string[];
  brandIds?: string[];
  excludedProductIds?: string[];
  minDiscountPercent?: number;
  rankingWindowDays?: 7 | 30 | 90 | 0;
  flashSaleId?: string;
  campaignId?: string;
  startsAt?: string | null;
  endsAt?: string | null;
  deduplicateAdjacent?: boolean;
  limit?: number;
  position: number;
  isActive: boolean;
}

export interface HeroSlide {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  desktopImage: string;
  mobileImage?: string;
  altText: string;
  scriptTag?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  campaignId?: string;
  position: number;
  isActive: boolean;
  startDate?: string | null;
  endDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PromotionalBanner {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  desktopImage: string;
  mobileImage?: string;
  altText: string;
  ctaLabel?: string;
  ctaUrl?: string;
  offerText?: string;
  badgeText?: string;
  discount?: DiscountConfig;
  targetProductIds?: string[];
  targetCategoryId?: string;
  position: number;
  isActive: boolean;
  startDate?: string | null;
  endDate?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TrustBenefit {
  id: string;
  title: string;
  subtitle: string;
  icon: "truck" | "rotate-ccw" | "shield-check" | "gem" | "sparkles" | "ruler";
  position: number;
  isActive: boolean;
}

export type FlashSaleStatus = "draft" | "scheduled" | "active" | "paused" | "completed";

export interface FlashSaleProductRule {
  productId: string;
  saleType: "percentage" | "fixed";
  saleValue: number;
  maxQuantityPerCustomer?: number;
  campaignStockLimit?: number;
}

export interface FlashSaleDto {
  id: string;
  name: string;
  slug: string;
  description?: string;
  bannerImage?: string;
  startsAt: string;
  endsAt: string;
  status: FlashSaleStatus;
  products: FlashSaleProductRule[];
  resolvedProducts?: Product[];
  createdAt: string;
  updatedAt: string;
}

export type CampaignStatus = "draft" | "scheduled" | "active" | "paused" | "archived";

export interface CampaignDto {
  id: string;
  name: string;
  slug: string;
  description?: string;
  heroImage?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  startsAt: string;
  endsAt: string;
  status: CampaignStatus;
  productIds: string[];
  categoryIds: string[];
  discount?: DiscountConfig;
  createdAt: string;
  updatedAt: string;
}

export interface HomepageVersionDto {
  id: string;
  version: number;
  sections: HomepageSectionConfig[];
  trustBenefits: TrustBenefit[];
  announcement?: AnnouncementBarConfig;
  publishedBy?: string;
  publishedAt: string;
  note?: string;
}

export interface HomepageAdminStateDto {
  publishedVersion: number;
  lastPublishedAt?: string;
  hasUnpublishedDraft: boolean;
  publishedSections: HomepageSectionConfig[];
  draftSections: HomepageSectionConfig[];
  publishedTrustBenefits: TrustBenefit[];
  draftTrustBenefits: TrustBenefit[];
  publishedAnnouncement?: AnnouncementBarConfig;
  draftAnnouncement?: AnnouncementBarConfig;
  versions: HomepageVersionDto[];
}

export type HomepageAnalyticsEventType =
  | "homepage_view"
  | "section_impression"
  | "product_click"
  | "banner_click"
  | "add_to_cart"
  | "purchase";

export interface HomepageSectionAnalyticsRow {
  sectionId: string;
  sectionType: string;
  impressions: number;
  clicks: number;
  ctrPercent: number;
  addToCart: number;
}

export interface HomepageAnalyticsSummaryDto {
  windowDays: number;
  totalHomepageViews: number;
  totalSectionImpressions: number;
  totalClicks: number;
  overallCtrPercent: number;
  sections: HomepageSectionAnalyticsRow[];
}

export interface StorefrontCategory extends Category {
  productCount?: number;
}

export interface StorefrontPublicSettings {
  storeName: string;
  currency: string;
  freeShippingThreshold: number;
  enableExpress: boolean;
}

export interface StorefrontHomepageData {
  sections: HomepageSectionConfig[];
  heroSlides: HeroSlide[];
  categories: StorefrontCategory[];
  featuredCollections?: Collection[];
  featuredBrands?: Brand[];
  promotionalBanners: PromotionalBanner[];
  trustBenefits: TrustBenefit[];
  announcement?: AnnouncementBarConfig;
  activeFlashSale?: FlashSaleDto | null;
  productSections: Record<string, Product[]>;
  storeSettings?: StorefrontPublicSettings;
}
