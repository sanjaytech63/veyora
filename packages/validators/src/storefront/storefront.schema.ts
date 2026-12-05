import { z } from "zod";
import { nonBase64MediaUrlSchema, optionalNonBase64MediaUrlSchema } from "../products/media-url";
import { discountConfigSchema } from "../products/create-product.schema";

export const homepageSectionTypeSchema = z.enum([
  "hero",
  "categories",
  "products",
  "promotional-banner",
  "trust-benefits",
  "announcement-bar",
  "featured-collections",
  "featured-brands",
  "deals",
  "flash-sale",
  "new-arrivals",
  "recommended-products",
  "top-selling",
  "recently-viewed",
]);

export const storefrontProductFilterSchema = z.enum([
  "featured",
  "trending",
  "bestseller",
  "new-arrivals",
  "sale",
  "deals",
  "top-selling",
  "recommended",
]);

export const sectionSelectionModeSchema = z.enum([
  "auto",
  "manual",
  "category",
  "collection",
  "campaign",
]);

export const announcementBarConfigSchema = z.object({
  enabled: z.boolean().default(true),
  text: z.string().trim().max(240).default(""),
  linkLabel: z.string().trim().max(60).optional(),
  linkUrl: z.string().trim().max(255).optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
});

export const heroSlideSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(160),
  subtitle: z.string().trim().max(160).optional(),
  description: z.string().trim().max(500).optional(),
  desktopImage: nonBase64MediaUrlSchema,
  mobileImage: optionalNonBase64MediaUrlSchema,
  altText: z.string().trim().min(1, "Alt text is required").max(200),
  scriptTag: z.string().trim().max(120).optional(),
  ctaLabel: z.string().trim().max(60).optional(),
  ctaUrl: z.string().trim().max(255).optional(),
  campaignId: z.string().trim().optional(),
  position: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  startDate: z.string().datetime().nullable().optional(),
  endDate: z.string().datetime().nullable().optional(),
});

export const createHeroSlideSchema = heroSlideSchema;
export const updateHeroSlideSchema = heroSlideSchema.partial();

export const promotionalBannerSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(160),
  subtitle: z.string().trim().max(160).optional(),
  description: z.string().trim().max(500).optional(),
  desktopImage: nonBase64MediaUrlSchema,
  mobileImage: optionalNonBase64MediaUrlSchema,
  altText: z.string().trim().min(1, "Alt text is required").max(200),
  ctaLabel: z.string().trim().max(60).optional(),
  ctaUrl: z.string().trim().max(255).optional(),
  offerText: z.string().trim().max(120).optional(),
  badgeText: z.string().trim().max(60).optional(),
  discount: discountConfigSchema.optional(),
  targetProductIds: z.array(z.string().trim()).optional(),
  targetCategoryId: z.string().trim().optional(),
  position: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  startDate: z.string().datetime().nullable().optional(),
  endDate: z.string().datetime().nullable().optional(),
});

export const createPromotionalBannerSchema = promotionalBannerSchema;
export const updatePromotionalBannerSchema = promotionalBannerSchema.partial();

export const homepageSectionConfigSchema = z.object({
  id: z.string().trim().min(1),
  type: homepageSectionTypeSchema,
  eyebrow: z.string().trim().max(80).optional(),
  title: z.string().trim().max(160).optional(),
  subtitle: z.string().trim().max(250).optional(),
  viewAllHref: z.string().trim().max(255).optional(),
  productFilter: storefrontProductFilterSchema.optional(),
  selectionMode: sectionSelectionModeSchema.optional(),
  productIds: z.array(z.string().trim()).max(50).optional(),
  categoryIds: z.array(z.string().trim()).max(30).optional(),
  collectionIds: z.array(z.string().trim()).max(30).optional(),
  brandIds: z.array(z.string().trim()).max(30).optional(),
  excludedProductIds: z.array(z.string().trim()).max(50).optional(),
  minDiscountPercent: z.coerce.number().min(0).max(95).optional(),
  rankingWindowDays: z.union([z.literal(7), z.literal(30), z.literal(90), z.literal(0)]).optional(),
  flashSaleId: z.string().trim().optional(),
  campaignId: z.string().trim().optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  deduplicateAdjacent: z.boolean().optional(),
  limit: z.coerce.number().int().min(1).max(24).optional(),
  position: z.coerce.number().int().min(0),
  isActive: z.boolean().default(true),
});

export const trustBenefitSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1).max(100),
  subtitle: z.string().trim().min(1).max(160),
  icon: z.enum(["truck", "rotate-ccw", "shield-check", "gem", "sparkles", "ruler"]),
  position: z.coerce.number().int().min(0),
  isActive: z.boolean().default(true),
});

export const updateHomepageConfigSchema = z.object({
  sections: z.array(homepageSectionConfigSchema).min(1),
  trustBenefits: z.array(trustBenefitSchema).optional(),
  announcement: announcementBarConfigSchema.optional(),
});

export const publishHomepageSchema = z.object({
  note: z.string().trim().max(200).optional(),
});

export const flashSaleProductRuleSchema = z.object({
  productId: z.string().trim().min(1),
  saleType: z.enum(["percentage", "fixed"]).default("percentage"),
  saleValue: z.coerce.number().min(1, "Sale value must be greater than 0"),
  maxQuantityPerCustomer: z.coerce.number().int().min(1).optional(),
  campaignStockLimit: z.coerce.number().int().min(1).optional(),
});

export const createFlashSaleSchema = z.object({
  name: z.string().trim().min(2, "Flash sale name is required").max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  description: z.string().trim().max(500).optional(),
  bannerImage: optionalNonBase64MediaUrlSchema,
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  status: z.enum(["draft", "scheduled", "active", "paused", "completed"]).default("draft"),
  products: z.array(flashSaleProductRuleSchema).default([]),
});

export const updateFlashSaleSchema = createFlashSaleSchema.partial();

export const createCampaignSchema = z.object({
  name: z.string().trim().min(2, "Campaign name is required").max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  description: z.string().trim().max(500).optional(),
  heroImage: optionalNonBase64MediaUrlSchema,
  ctaLabel: z.string().trim().max(60).optional(),
  ctaUrl: z.string().trim().max(255).optional(),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  status: z.enum(["draft", "scheduled", "active", "paused", "archived"]).default("draft"),
  productIds: z.array(z.string().trim()).default([]),
  categoryIds: z.array(z.string().trim()).default([]),
  discount: discountConfigSchema.optional(),
});

export const updateCampaignSchema = createCampaignSchema.partial();

export const recordRecentlyViewedSchema = z.object({
  productId: z.string().trim().min(1),
});

export const recordHomepageAnalyticsSchema = z.object({
  eventType: z.enum([
    "homepage_view",
    "section_impression",
    "product_click",
    "banner_click",
    "add_to_cart",
    "purchase",
  ]),
  sectionId: z.string().trim().max(120).optional(),
  sectionType: z.string().trim().max(80).optional(),
  productId: z.string().trim().max(80).optional(),
  campaignId: z.string().trim().max(80).optional(),
  sessionKey: z.string().trim().max(120).optional(),
});

export type CreateHeroSlideInput = z.infer<typeof createHeroSlideSchema>;
export type UpdateHeroSlideInput = z.infer<typeof updateHeroSlideSchema>;
export type CreatePromotionalBannerInput = z.infer<typeof createPromotionalBannerSchema>;
export type UpdatePromotionalBannerInput = z.infer<typeof updatePromotionalBannerSchema>;
export type UpdateHomepageConfigInput = z.infer<typeof updateHomepageConfigSchema>;
export type CreateFlashSaleInput = z.infer<typeof createFlashSaleSchema>;
export type UpdateFlashSaleInput = z.infer<typeof updateFlashSaleSchema>;
export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;
export type UpdateCampaignInput = z.infer<typeof updateCampaignSchema>;
export type RecordHomepageAnalyticsInput = z.infer<typeof recordHomepageAnalyticsSchema>;
