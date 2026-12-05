import { HeroSlide, IHeroSlide } from "../models/hero-slide.model";
import { PromotionalBanner, IPromotionalBanner } from "../models/promotional-banner.model";
import { HomepageConfig } from "../models/homepage-config.model";
import { HomepageVersion } from "../models/homepage-version.model";
import { Category } from "../../catalog/models/category.model";
import { Collection } from "../../catalog/models/collection.model";
import { Brand } from "../../catalog/models/brand.model";
import { Product } from "../../catalog/models/product.model";
import { catalogCacheService } from "../../catalog/services/catalog-cache.service";
import { productService } from "../../catalog/services/product.service";
import { SystemService } from "../../system/system.service";
import { merchandisingService } from "./merchandising.service";
import { NotFoundError } from "@veyora/utils";
import type {
  HeroSlide as HeroSlideDto,
  PromotionalBanner as PromotionalBannerDto,
  StorefrontCategory,
  StorefrontHomepageData,
  HomepageSectionConfig,
  HomepageAdminStateDto,
  TrustBenefit,
  Product as ProductDto,
  StorefrontProductFilter,
  Collection as CollectionDto,
  Brand as BrandDto,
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
    section: HomepageSectionConfig,
    previouslyShownIds: string[] = []
  ): Promise<ProductDto[]> {
    const filter: StorefrontProductFilter =
      section.productFilter ||
      (section.type === "deals"
        ? "deals"
        : section.type === "new-arrivals"
          ? "new-arrivals"
          : section.type === "top-selling"
            ? "top-selling"
            : section.type === "recommended-products"
              ? "recommended"
              : "featured");

    const limit = section.limit || 8;
    const excludedProductIds = [
      ...(section.excludedProductIds || []),
      ...(section.deduplicateAdjacent ? previouslyShownIds : []),
    ];

    if (filter === "deals" || filter === "sale") {
      return merchandisingService.getDealsProducts({
        limit,
        categoryIds: section.categoryIds,
        minDiscountPercent: section.minDiscountPercent,
        productIds: section.selectionMode === "manual" ? section.productIds : undefined,
        excludedProductIds,
      });
    }

    if (filter === "new-arrivals") {
      return merchandisingService.getNewArrivalsProducts({
        limit,
        categoryIds: section.categoryIds,
        productIds: section.selectionMode === "manual" ? section.productIds : undefined,
        excludedProductIds,
      });
    }

    if (filter === "top-selling" || filter === "bestseller") {
      return merchandisingService.getTopSellingProducts({
        limit,
        windowDays: section.rankingWindowDays ?? 30,
        categoryIds: section.categoryIds,
        excludedProductIds,
      });
    }

    if (filter === "recommended") {
      return merchandisingService.getRecommendedProducts({
        limit,
        categoryId: section.categoryIds?.[0],
        excludedProductIds,
      });
    }

    if (filter === "featured") {
      const tagged = await productService.getProducts(
        { status: "active", tag: "featured", limit, page: 1 },
        false
      );
      if (tagged.items.length > 0) return tagged.items;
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

  private compactProductForCard(product: ProductDto): ProductDto {
    const primaryImage = product.images?.find((img) => img.isPrimary) ?? product.images?.[0];

    return {
      ...product,
      description:
        product.description && product.description.length > 200
          ? `${product.description.slice(0, 197)}...`
          : product.description,
      images: primaryImage ? [primaryImage] : [],
      variants: (product.variants || []).map((v) => ({
        ...v,
        image: undefined,
      })),
      seo: undefined,
    };
  }

  private isWithinSchedule(
    startsAt?: string | null,
    endsAt?: string | null,
    now = new Date()
  ): boolean {
    if (startsAt && new Date(startsAt) > now) return false;
    if (endsAt && new Date(endsAt) < now) return false;
    return true;
  }

  async getHomepageData(): Promise<StorefrontHomepageData> {
    return catalogCacheService.getOrSet(
      "storefront:homepage",
      async () => {
        const now = new Date();
        const [
          configDoc,
          heroSlides,
          categories,
          promotionalBanners,
          storeSettings,
          activeFlashSale,
          collectionDocs,
          brandDocs,
        ] = await Promise.all([
          HomepageConfig.findOne({ key: "default" }).lean().exec(),
          this.getActiveHeroSlides(now),
          this.getStorefrontCategories(),
          this.getActivePromotionalBanners(now),
          SystemService.getSettings().catch(() => undefined),
          merchandisingService.getActiveFlashSale(now).catch(() => null),
          Collection.find({ status: "active" }).sort({ createdAt: -1 }).limit(8).lean().exec(),
          Brand.find({ status: "active" }).limit(12).lean().exec(),
        ]);

        const sections: HomepageSectionConfig[] = (
          configDoc?.sections && configDoc.sections.length > 0
            ? configDoc.sections
            : DEFAULT_SECTIONS
        )
          .filter((s) => s.isActive && this.isWithinSchedule(s.startsAt, s.endsAt, now))
          .sort((a, b) => a.position - b.position);

        const trustBenefits: TrustBenefit[] = (configDoc?.trustBenefits || [])
          .filter((b) => b.isActive)
          .sort((a, b) => a.position - b.position);

        const productSectionTypes = new Set([
          "products",
          "deals",
          "new-arrivals",
          "top-selling",
          "recommended-products",
        ]);
        const productSectionConfigs = sections.filter((s) => productSectionTypes.has(s.type));
        const productSections: Record<string, ProductDto[]> = {};
        let previouslyShownIds: string[] = [];

        for (const section of productSectionConfigs) {
          const items = await this.getProductsForSection(section, previouslyShownIds);
          productSections[section.id] = items.map((item) => this.compactProductForCard(item));
          previouslyShownIds = items.map((i) => i.id);
        }

        const featuredCollections: CollectionDto[] = collectionDocs.map((c) => ({
          id: c._id.toString(),
          name: c.name,
          slug: c.slug,
          tagline: c.tagline || "",
          description: c.description || "",
          season: c.season || "",
          image: c.image || "",
          status: c.status,
          productIds: (c.productIds || []).map((id) => id.toString()),
          createdAt: c.createdAt?.toISOString?.() || now.toISOString(),
          updatedAt: c.updatedAt?.toISOString?.() || now.toISOString(),
        }));

        const featuredBrands: BrandDto[] = brandDocs.map((b) => ({
          id: b._id.toString(),
          name: b.name,
          slug: b.slug,
          description: b.description || "",
          logo: b.logo || "",
          status: b.status,
          createdAt: b.createdAt?.toISOString?.() || now.toISOString(),
          updatedAt: b.updatedAt?.toISOString?.() || now.toISOString(),
        }));

        const announcement =
          configDoc?.announcement &&
          configDoc.announcement.enabled &&
          configDoc.announcement.text &&
          this.isWithinSchedule(configDoc.announcement.startsAt, configDoc.announcement.endsAt, now)
            ? configDoc.announcement
            : undefined;

        const payload: StorefrontHomepageData = {
          sections,
          heroSlides,
          categories,
          featuredCollections,
          featuredBrands,
          promotionalBanners,
          trustBenefits,
          announcement,
          activeFlashSale,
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

        return payload;
      },
      60
    );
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
          draftSections: input.sections,
          ...(input.trustBenefits
            ? { trustBenefits: input.trustBenefits, draftTrustBenefits: input.trustBenefits }
            : {}),
          ...(input.announcement
            ? { announcement: input.announcement, draftAnnouncement: input.announcement }
            : {}),
        },
      },
      { new: true, upsert: true, runValidators: true }
    );
    await catalogCacheService.invalidatePattern("storefront:*");
    return {
      sections: doc.sections,
      trustBenefits: doc.trustBenefits,
      announcement: doc.announcement,
    };
  }

  async getAdminHomepageState(): Promise<HomepageAdminStateDto> {
    const [doc, versions] = await Promise.all([
      HomepageConfig.findOne({ key: "default" }).lean().exec(),
      HomepageVersion.find({ homepageKey: "default" })
        .sort({ version: -1 })
        .limit(15)
        .lean()
        .exec(),
    ]);

    const publishedSections =
      doc?.sections && doc.sections.length > 0 ? doc.sections : DEFAULT_SECTIONS;
    const draftSections =
      doc?.draftSections && doc.draftSections.length > 0 ? doc.draftSections : publishedSections;
    const publishedTrustBenefits = doc?.trustBenefits || [];
    const draftTrustBenefits =
      doc?.draftTrustBenefits && doc.draftTrustBenefits.length > 0
        ? doc.draftTrustBenefits
        : publishedTrustBenefits;

    const hasUnpublishedDraft =
      JSON.stringify(publishedSections) !== JSON.stringify(draftSections) ||
      JSON.stringify(publishedTrustBenefits) !== JSON.stringify(draftTrustBenefits) ||
      JSON.stringify(doc?.announcement || null) !==
        JSON.stringify(doc?.draftAnnouncement || doc?.announcement || null);

    return {
      publishedVersion: doc?.publishedVersion ?? 1,
      lastPublishedAt: doc?.publishedAt ? doc.publishedAt.toISOString() : undefined,
      hasUnpublishedDraft,
      publishedSections,
      draftSections,
      publishedTrustBenefits,
      draftTrustBenefits,
      publishedAnnouncement: doc?.announcement,
      draftAnnouncement: doc?.draftAnnouncement || doc?.announcement,
      versions: versions.map((v) => ({
        id: v._id.toString(),
        version: v.version,
        sections: v.sections,
        trustBenefits: v.trustBenefits,
        announcement: v.announcement,
        publishedBy: v.publishedBy || undefined,
        publishedAt: v.publishedAt.toISOString(),
        note: v.note || undefined,
      })),
    };
  }

  async saveHomepageDraft(input: UpdateHomepageConfigInput): Promise<HomepageAdminStateDto> {
    await HomepageConfig.findOneAndUpdate(
      { key: "default" },
      {
        $set: {
          draftSections: input.sections,
          ...(input.trustBenefits ? { draftTrustBenefits: input.trustBenefits } : {}),
          ...(input.announcement ? { draftAnnouncement: input.announcement } : {}),
        },
        $setOnInsert: {
          sections: DEFAULT_SECTIONS,
          trustBenefits: [],
        },
      },
      { new: true, upsert: true, runValidators: true }
    );
    return this.getAdminHomepageState();
  }

  async publishHomepage(actorEmail?: string, note?: string): Promise<HomepageAdminStateDto> {
    const doc = await HomepageConfig.findOne({ key: "default" });
    const nextSections =
      doc?.draftSections && doc.draftSections.length > 0
        ? doc.draftSections
        : doc?.sections && doc.sections.length > 0
          ? doc.sections
          : DEFAULT_SECTIONS;
    const nextBenefits =
      doc?.draftTrustBenefits && doc.draftTrustBenefits.length > 0
        ? doc.draftTrustBenefits
        : doc?.trustBenefits || [];
    const nextAnnouncement = doc?.draftAnnouncement || doc?.announcement;
    const nextVersion = (doc?.publishedVersion ?? 0) + 1;
    const now = new Date();

    await HomepageConfig.findOneAndUpdate(
      { key: "default" },
      {
        $set: {
          sections: nextSections,
          draftSections: nextSections,
          trustBenefits: nextBenefits,
          draftTrustBenefits: nextBenefits,
          ...(nextAnnouncement
            ? { announcement: nextAnnouncement, draftAnnouncement: nextAnnouncement }
            : {}),
          publishedVersion: nextVersion,
          publishedAt: now,
          publishedBy: actorEmail || "admin",
        },
      },
      { new: true, upsert: true }
    );

    await HomepageVersion.create({
      homepageKey: "default",
      version: nextVersion,
      sections: nextSections,
      trustBenefits: nextBenefits,
      announcement: nextAnnouncement,
      publishedBy: actorEmail || "admin",
      publishedAt: now,
      note: note || `Published version v${nextVersion}`,
    });

    await catalogCacheService.invalidatePattern("storefront:*");
    return this.getAdminHomepageState();
  }

  async rollbackHomepage(versionId: string, actorEmail?: string): Promise<HomepageAdminStateDto> {
    const versionDoc = await HomepageVersion.findById(versionId).lean();
    if (!versionDoc) {
      throw new NotFoundError("Homepage version not found.", undefined, "VERSION_NOT_FOUND");
    }

    const current = await HomepageConfig.findOne({ key: "default" }).lean();
    const nextVersion = (current?.publishedVersion ?? 0) + 1;
    const now = new Date();

    await HomepageConfig.findOneAndUpdate(
      { key: "default" },
      {
        $set: {
          sections: versionDoc.sections,
          draftSections: versionDoc.sections,
          trustBenefits: versionDoc.trustBenefits || [],
          draftTrustBenefits: versionDoc.trustBenefits || [],
          ...(versionDoc.announcement
            ? { announcement: versionDoc.announcement, draftAnnouncement: versionDoc.announcement }
            : {}),
          publishedVersion: nextVersion,
          publishedAt: now,
          publishedBy: actorEmail || "admin",
        },
      },
      { new: true, upsert: true }
    );

    await HomepageVersion.create({
      homepageKey: "default",
      version: nextVersion,
      sections: versionDoc.sections,
      trustBenefits: versionDoc.trustBenefits || [],
      announcement: versionDoc.announcement,
      publishedBy: actorEmail || "admin",
      publishedAt: now,
      note: `Rollback to v${versionDoc.version}`,
    });

    await catalogCacheService.invalidatePattern("storefront:*");
    return this.getAdminHomepageState();
  }
}

export const storefrontService = new StorefrontService();
