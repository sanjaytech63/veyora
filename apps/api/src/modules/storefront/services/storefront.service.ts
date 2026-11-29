import { HeroSlide, IHeroSlide } from "../models/hero-slide.model";
import { PromotionalBanner, IPromotionalBanner } from "../models/promotional-banner.model";
import { HomepageConfig } from "../models/homepage-config.model";
import { Category } from "../../catalog/models/category.model";
import { Product } from "../../catalog/models/product.model";
import { catalogCacheService } from "../../catalog/services/catalog-cache.service";
import { productService } from "../../catalog/services/product.service";
import { SystemService } from "../../system/system.service";
import { NotFoundError } from "@veyora/utils";
import type {
  HeroSlide as HeroSlideDto,
  PromotionalBanner as PromotionalBannerDto,
  StorefrontCategory,
  StorefrontHomepageData,
  HomepageSectionConfig,
  TrustBenefit,
  Product as ProductDto,
  StorefrontProductFilter,
} from "@veyora/types";
import type {
  CreateHeroSlideInput,
  UpdateHeroSlideInput,
  CreatePromotionalBannerInput,
  UpdatePromotionalBannerInput,
  UpdateHomepageConfigInput,
} from "@veyora/validators";

const DEFAULT_SECTIONS: HomepageSectionConfig[] = [
  { id: "hero", type: "hero", position: 0, isActive: true },
  {
    id: "categories",
    type: "categories",
    eyebrow: "SHOP BY CATEGORY",
    title: "Explore Our Collections",
    viewAllHref: "/categories",
    position: 1,
    isActive: true,
  },
  {
    id: "trending",
    type: "products",
    eyebrow: "TRENDING NOW",
    title: "Popular Picks",
    productFilter: "trending",
    limit: 8,
    position: 2,
    isActive: true,
  },
  {
    id: "promotional-banner",
    type: "promotional-banner",
    position: 3,
    isActive: true,
  },
  {
    id: "best-sellers",
    type: "products",
    eyebrow: "BEST SELLERS",
    title: "Loved by Our Customers",
    viewAllHref: "/shop",
    productFilter: "bestseller",
    limit: 8,
    position: 4,
    isActive: true,
  },
];

export class StorefrontService {
  private toHeroSlideDto(doc: IHeroSlide): HeroSlideDto {
    return {
      id: doc._id.toString(),
      title: doc.title,
      subtitle: doc.subtitle || undefined,
      description: doc.description || undefined,
      desktopImage: doc.desktopImage,
      mobileImage: doc.mobileImage || undefined,
      altText: doc.altText,
      scriptTag: doc.scriptTag || undefined,
      ctaLabel: doc.ctaLabel || undefined,
      ctaUrl: doc.ctaUrl || undefined,
      position: doc.position,
      isActive: doc.isActive,
      startDate: doc.startDate ? doc.startDate.toISOString() : null,
      endDate: doc.endDate ? doc.endDate.toISOString() : null,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }

  private toPromotionalBannerDto(doc: IPromotionalBanner): PromotionalBannerDto {
    return {
      id: doc._id.toString(),
      title: doc.title,
      subtitle: doc.subtitle || undefined,
      description: doc.description || undefined,
      desktopImage: doc.desktopImage,
      mobileImage: doc.mobileImage || undefined,
      altText: doc.altText,
      ctaLabel: doc.ctaLabel || undefined,
      ctaUrl: doc.ctaUrl || undefined,
      offerText: doc.offerText || undefined,
      badgeText: doc.badgeText || undefined,
      discount: doc.discount
        ? {
            isActive: Boolean(doc.discount.isActive),
            type: doc.discount.type || "percentage",
            value: doc.discount.value || 0,
            label: doc.discount.label || undefined,
            startDate: doc.discount.startDate ? doc.discount.startDate.toISOString() : null,
            endDate: doc.discount.endDate ? doc.discount.endDate.toISOString() : null,
          }
        : undefined,
      targetProductIds: doc.targetProductIds || [],
      targetCategoryId: doc.targetCategoryId || undefined,
      position: doc.position,
      isActive: doc.isActive,
      startDate: doc.startDate ? doc.startDate.toISOString() : null,
      endDate: doc.endDate ? doc.endDate.toISOString() : null,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }

  private buildScheduleFilter(now: Date) {
    return {
      isActive: true,
      $and: [
        { $or: [{ startDate: null }, { startDate: { $lte: now } }] },
        { $or: [{ endDate: null }, { endDate: { $gte: now } }] },
      ],
    };
  }

  async getActiveHeroSlides(now = new Date()): Promise<HeroSlideDto[]> {
    const cacheKey = "storefront:hero-slides";
    const cached = await catalogCacheService.get<HeroSlideDto[]>(cacheKey);
    if (cached) return cached;

    const docs = await HeroSlide.find(this.buildScheduleFilter(now))
      .sort({ position: 1, createdAt: -1 })
      .exec();

    const result = docs.map((d) => this.toHeroSlideDto(d));
    await catalogCacheService.set(cacheKey, result, 120);
    return result;
  }

  async getActivePromotionalBanners(now = new Date()): Promise<PromotionalBannerDto[]> {
    const cacheKey = "storefront:promotional-banners";
    const cached = await catalogCacheService.get<PromotionalBannerDto[]>(cacheKey);
    if (cached) return cached;

    const docs = await PromotionalBanner.find(this.buildScheduleFilter(now))
      .sort({ position: 1, createdAt: -1 })
      .exec();

    const result = docs.map((d) => this.toPromotionalBannerDto(d));
    await catalogCacheService.set(cacheKey, result, 120);
    return result;
  }

  async getStorefrontCategories(): Promise<StorefrontCategory[]> {
    const cacheKey = "storefront:categories";
    const cached = await catalogCacheService.get<StorefrontCategory[]>(cacheKey);
    if (cached) return cached;

    const [categories, productCounts] = await Promise.all([
      Category.find({ status: "active" }).sort({ order: 1, name: 1 }).lean().exec(),
      Product.aggregate<{ _id: unknown; count: number }>([
        { $match: { status: "active" } },
        { $group: { _id: "$categoryId", count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map<string, number>();
    for (const entry of productCounts) {
      if (entry._id) {
        countMap.set(String(entry._id), entry.count);
      }
    }

    const result: StorefrontCategory[] = categories.map((cat) => ({
      id: cat._id.toString(),
      name: cat.name,
      slug: cat.slug,
      description: cat.description || "",
      parentId: cat.parentId ? cat.parentId.toString() : null,
      image: cat.image || "",
      status: cat.status,
      order: cat.order,
      productCount: countMap.get(cat._id.toString()) ?? 0,
      createdAt: cat.createdAt.toISOString(),
      updatedAt: cat.updatedAt.toISOString(),
    }));

    await catalogCacheService.set(cacheKey, result, 180);
    return result;
  }

  private async getProductsForSection(
    filter: StorefrontProductFilter = "featured",
    limit = 8
  ): Promise<ProductDto[]> {
    if (filter === "featured") {
      const tagged = await productService.getProducts(
        { status: "active", tag: "featured", limit, page: 1 },
        false
      );
      if (tagged.items.length > 0) return tagged.items;
    }

    if (filter === "bestseller") {
      const result = await productService.getProducts(
        {
          status: "active",
          sortBy: "reviewCount",
          sortOrder: "desc",
          limit,
          page: 1,
        },
        false
      );
      return result.items;
    }

    if (filter === "trending") {
      const result = await productService.getProducts(
        {
          status: "active",
          sortBy: "averageRating",
          sortOrder: "desc",
          limit,
          page: 1,
        },
        false
      );
      return result.items;
    }

    if (filter === "sale") {
      const res = await productService.getProducts(
        { status: "active", limit: Math.max(limit * 2, 24), page: 1 },
        false
      );
      return res.items.filter((p) => p.hasActiveDiscount).slice(0, limit);
    }

    const result = await productService.getProducts(
      {
        status: "active",
        sortBy: "createdAt",
        sortOrder: "desc",
        limit,
        page: 1,
      },
      false
    );
    return result.items;
  }

  async getHomepageData(): Promise<StorefrontHomepageData> {
    const cacheKey = "storefront:homepage";
    const cached = await catalogCacheService.get<StorefrontHomepageData>(cacheKey);
    if (cached) return cached;

    const now = new Date();
    const [configDoc, heroSlides, categories, promotionalBanners, storeSettings] =
      await Promise.all([
        HomepageConfig.findOne({ key: "default" }).lean().exec(),
        this.getActiveHeroSlides(now),
        this.getStorefrontCategories(),
        this.getActivePromotionalBanners(now),
        SystemService.getSettings().catch(() => undefined),
      ]);

    const sections: HomepageSectionConfig[] = (
      configDoc?.sections && configDoc.sections.length > 0 ? configDoc.sections : DEFAULT_SECTIONS
    )
      .filter((s) => s.isActive)
      .sort((a, b) => a.position - b.position);

    const trustBenefits: TrustBenefit[] = (configDoc?.trustBenefits || [])
      .filter((b) => b.isActive)
      .sort((a, b) => a.position - b.position);

    const productSectionConfigs = sections.filter((s) => s.type === "products");
    const productEntries = await Promise.all(
      productSectionConfigs.map(async (section) => {
        const items = await this.getProductsForSection(
          section.productFilter || "featured",
          section.limit || 8
        );
        return [section.id, items] as const;
      })
    );

    const productSections: Record<string, ProductDto[]> = Object.fromEntries(productEntries);

    const payload: StorefrontHomepageData = {
      sections,
      heroSlides,
      categories,
      promotionalBanners,
      trustBenefits,
      productSections,
      storeSettings: storeSettings
        ? {
            storeName: storeSettings.storeName,
            currency: storeSettings.currency,
            freeShippingThreshold: storeSettings.freeShippingThreshold,
            enableExpress: storeSettings.enableExpress,
          }
        : undefined,
    };

    await catalogCacheService.set(cacheKey, payload, 120);
    return payload;
  }

  // Admin Operations
  async listAllHeroSlides(): Promise<HeroSlideDto[]> {
    const docs = await HeroSlide.find().sort({ position: 1, createdAt: -1 }).exec();
    return docs.map((d) => this.toHeroSlideDto(d));
  }

  async createHeroSlide(input: CreateHeroSlideInput): Promise<HeroSlideDto> {
    const doc = await HeroSlide.create({
      ...input,
      startDate: input.startDate ? new Date(input.startDate) : null,
      endDate: input.endDate ? new Date(input.endDate) : null,
    });
    await catalogCacheService.invalidatePattern("storefront:*");
    return this.toHeroSlideDto(doc);
  }

  async updateHeroSlide(id: string, input: UpdateHeroSlideInput): Promise<HeroSlideDto> {
    const updatePayload: Record<string, unknown> = { ...input };
    if (input.startDate !== undefined) {
      updatePayload.startDate = input.startDate ? new Date(input.startDate) : null;
    }
    if (input.endDate !== undefined) {
      updatePayload.endDate = input.endDate ? new Date(input.endDate) : null;
    }
    const doc = await HeroSlide.findByIdAndUpdate(id, updatePayload, {
      new: true,
      runValidators: true,
    });
    if (!doc) {
      throw new NotFoundError("Hero slide not found.", undefined, "HERO_SLIDE_NOT_FOUND");
    }
    await catalogCacheService.invalidatePattern("storefront:*");
    return this.toHeroSlideDto(doc);
  }

  async deleteHeroSlide(id: string): Promise<void> {
    const doc = await HeroSlide.findByIdAndDelete(id);
    if (!doc) {
      throw new NotFoundError("Hero slide not found.", undefined, "HERO_SLIDE_NOT_FOUND");
    }
    await catalogCacheService.invalidatePattern("storefront:*");
  }

  async listAllPromotionalBanners(): Promise<PromotionalBannerDto[]> {
    const docs = await PromotionalBanner.find().sort({ position: 1, createdAt: -1 }).exec();
    return docs.map((d) => this.toPromotionalBannerDto(d));
  }

  async createPromotionalBanner(
    input: CreatePromotionalBannerInput
  ): Promise<PromotionalBannerDto> {
    const doc = await PromotionalBanner.create({
      ...input,
      discount: input.discount
        ? {
            isActive: Boolean(input.discount.isActive),
            type: input.discount.type || "percentage",
            value: input.discount.value || 0,
            label: input.discount.label || "",
            startDate: input.discount.startDate ? new Date(input.discount.startDate) : null,
            endDate: input.discount.endDate ? new Date(input.discount.endDate) : null,
          }
        : undefined,
      startDate: input.startDate ? new Date(input.startDate) : null,
      endDate: input.endDate ? new Date(input.endDate) : null,
    });
    await catalogCacheService.invalidatePattern("storefront:*");
    return this.toPromotionalBannerDto(doc);
  }

  async updatePromotionalBanner(
    id: string,
    input: UpdatePromotionalBannerInput
  ): Promise<PromotionalBannerDto> {
    const updatePayload: Record<string, unknown> = { ...input };
    if (input.discount !== undefined) {
      updatePayload.discount = {
        isActive: Boolean(input.discount.isActive),
        type: input.discount.type || "percentage",
        value: input.discount.value || 0,
        label: input.discount.label || "",
        startDate: input.discount.startDate ? new Date(input.discount.startDate) : null,
        endDate: input.discount.endDate ? new Date(input.discount.endDate) : null,
      };
    }
    if (input.startDate !== undefined) {
      updatePayload.startDate = input.startDate ? new Date(input.startDate) : null;
    }
    if (input.endDate !== undefined) {
      updatePayload.endDate = input.endDate ? new Date(input.endDate) : null;
    }
    const doc = await PromotionalBanner.findByIdAndUpdate(id, updatePayload, {
      new: true,
      runValidators: true,
    });
    if (!doc) {
      throw new NotFoundError(
        "Promotional banner not found.",
        undefined,
        "PROMOTIONAL_BANNER_NOT_FOUND"
      );
    }
    await catalogCacheService.invalidatePattern("storefront:*");
    return this.toPromotionalBannerDto(doc);
  }

  async deletePromotionalBanner(id: string): Promise<void> {
    const doc = await PromotionalBanner.findByIdAndDelete(id);
    if (!doc) {
      throw new NotFoundError(
        "Promotional banner not found.",
        undefined,
        "PROMOTIONAL_BANNER_NOT_FOUND"
      );
    }
    await catalogCacheService.invalidatePattern("storefront:*");
  }

  async updateHomepageConfig(input: UpdateHomepageConfigInput) {
    const doc = await HomepageConfig.findOneAndUpdate(
      { key: "default" },
      {
        $set: {
          sections: input.sections,
          ...(input.trustBenefits ? { trustBenefits: input.trustBenefits } : {}),
        },
      },
      { new: true, upsert: true, runValidators: true }
    );
    await catalogCacheService.invalidatePattern("storefront:*");
    return {
      sections: doc.sections,
      trustBenefits: doc.trustBenefits,
    };
  }
}

export const storefrontService = new StorefrontService();
