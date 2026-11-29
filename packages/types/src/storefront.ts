import type { Category, DiscountConfig, Product } from "./catalog";

export type HomepageSectionType =
  "hero" | "categories" | "products" | "promotional-banner" | "trust-benefits";

export type StorefrontProductFilter =
  "featured" | "trending" | "bestseller" | "new-arrivals" | "sale";

export interface HomepageSectionConfig {
  id: string;
  type: HomepageSectionType;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  viewAllHref?: string;
  productFilter?: StorefrontProductFilter;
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
  promotionalBanners: PromotionalBanner[];
  trustBenefits: TrustBenefit[];
  productSections: Record<string, Product[]>;
  storeSettings?: StorefrontPublicSettings;
}
