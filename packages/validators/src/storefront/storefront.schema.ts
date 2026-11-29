import { z } from "zod";
import { discountConfigSchema } from "../products/create-product.schema";

export const homepageSectionTypeSchema = z.enum([
  "hero",
  "categories",
  "products",
  "promotional-banner",
  "trust-benefits",
]);

export const storefrontProductFilterSchema = z.enum([
  "featured",
  "trending",
  "bestseller",
  "new-arrivals",
  "sale",
]);

export const heroSlideSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(160),
  subtitle: z.string().trim().max(160).optional(),
  description: z.string().trim().max(500).optional(),
  desktopImage: z.string().trim().min(1, "Desktop image URL is required"),
  mobileImage: z.string().trim().optional(),
  altText: z.string().trim().min(1, "Alt text is required").max(200),
  scriptTag: z.string().trim().max(120).optional(),
  ctaLabel: z.string().trim().max(60).optional(),
  ctaUrl: z.string().trim().max(255).optional(),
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
  desktopImage: z.string().trim().min(1, "Desktop image URL is required"),
  mobileImage: z.string().trim().optional(),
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
});

export type CreateHeroSlideInput = z.infer<typeof createHeroSlideSchema>;
export type UpdateHeroSlideInput = z.infer<typeof updateHeroSlideSchema>;
export type CreatePromotionalBannerInput = z.infer<typeof createPromotionalBannerSchema>;
export type UpdatePromotionalBannerInput = z.infer<typeof updatePromotionalBannerSchema>;
export type UpdateHomepageConfigInput = z.infer<typeof updateHomepageConfigSchema>;
