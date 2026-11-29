import mongoose from "mongoose";
import type {
  CampaignDto,
  FlashSaleDto,
  HomepageAnalyticsSummaryDto,
  Product as ProductType,
} from "@veyora/types";
import type {
  CreateCampaignInput,
  CreateFlashSaleInput,
  RecordHomepageAnalyticsInput,
  UpdateCampaignInput,
  UpdateFlashSaleInput,
} from "@veyora/validators";
import { BadRequestError, NotFoundError, slugify } from "@veyora/utils";
import { Product } from "../../catalog/models/product.model";
import { productService } from "../../catalog/services/product.service";
import { catalogCacheService } from "../../catalog/services/catalog-cache.service";
import { Order } from "../../checkout/models/order.model";
import { Wishlist } from "../../wishlist/models/wishlist.model";
import { FlashSale, type IFlashSale } from "../models/flash-sale.model";
import { Campaign, type ICampaign } from "../models/campaign.model";
import { RecentlyViewed } from "../models/recently-viewed.model";
import { HomepageAnalyticsEvent } from "../models/homepage-analytics.model";

export class MerchandisingService {
  private toFlashSaleDto(doc: IFlashSale, resolvedProducts?: ProductType[]): FlashSaleDto {
    return {
      id: doc._id.toString(),
      name: doc.name,
      slug: doc.slug,
      description: doc.description || "",
      bannerImage: doc.bannerImage || "",
      startsAt: doc.startsAt.toISOString(),
      endsAt: doc.endsAt.toISOString(),
      status: doc.status,
      products: (doc.products || []).map((p) => ({
        productId: p.productId,
        saleType: p.saleType,
        saleValue: p.saleValue,
        maxQuantityPerCustomer: p.maxQuantityPerCustomer,
        campaignStockLimit: p.campaignStockLimit,
      })),
      ...(resolvedProducts ? { resolvedProducts } : {}),
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }

  private toCampaignDto(doc: ICampaign): CampaignDto {
    return {
      id: doc._id.toString(),
      name: doc.name,
      slug: doc.slug,
      description: doc.description || "",
      heroImage: doc.heroImage || "",
      ctaLabel: doc.ctaLabel || "",
      ctaUrl: doc.ctaUrl || "",
      startsAt: doc.startsAt.toISOString(),
      endsAt: doc.endsAt.toISOString(),
      status: doc.status,
      productIds: doc.productIds || [],
      categoryIds: doc.categoryIds || [],
      discount: doc.discount,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }

  private applyFlashSalePricing(
    product: ProductType,
    rule: { saleType: "percentage" | "fixed"; saleValue: number },
    sale: IFlashSale
  ): ProductType {
    const effectivePrice =
      rule.saleType === "percentage"
        ? Math.max(0, Math.round(product.price * (1 - Math.min(rule.saleValue, 95) / 100)))
        : Math.max(0, Math.round(product.price - rule.saleValue));

    if (effectivePrice >= product.price) {
      return product;
    }

    return {
      ...product,
      effectivePrice,
      hasActiveDiscount: true,
      discount: {
        isActive: true,
        type: rule.saleType,
        value: rule.saleValue,
        label: sale.name,
        startDate: sale.startsAt.toISOString(),
        endDate: sale.endsAt.toISOString(),
      },
    };
  }

  private async fetchProductsByIds(ids: string[], limit: number): Promise<ProductType[]> {
    const validIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (validIds.length === 0) return [];

    const result = await productService.getProducts(
      { page: 1, limit: Math.max(limit, validIds.length), status: "active" },
      false
    );
    const byId = new Map(result.items.map((item) => [item.id, item]));
    return validIds
      .map((id) => byId.get(id))
      .filter((item): item is ProductType => Boolean(item))
      .filter(
        (item) => item.stock > 0 || !item.trackQuantity || item.variants.some((v) => v.stock > 0)
      )
      .slice(0, limit);
  }

  public async getDealsProducts(options?: {
    limit?: number;
    categoryIds?: string[];
    minDiscountPercent?: number;
    productIds?: string[];
    excludedProductIds?: string[];
  }): Promise<ProductType[]> {
    const limit = options?.limit ?? 8;
    const excluded = new Set(options?.excludedProductIds || []);

    if (options?.productIds?.length) {
      const manual = await this.fetchProductsByIds(options.productIds, limit);
      return manual.filter((p) => !excluded.has(p.id));
    }

    const canonical = await productService.getProducts(
      {
        page: 1,
        limit: Math.max(limit * 4, 32),
        status: "active",
        sortBy: "createdAt",
        sortOrder: "desc",
      },
      false
    );

    const minPct = options?.minDiscountPercent ?? 0;
    return canonical.items
      .filter((item) => {
        if (excluded.has(item.id)) return false;
        if (options?.categoryIds?.length && !options.categoryIds.includes(item.categoryId)) {
          return false;
        }
        const hasStock =
          !item.trackQuantity || item.stock > 0 || item.variants.some((v) => v.stock > 0);
        if (!hasStock) return false;
        const effective = item.effectivePrice ?? item.price;
        const base =
          item.hasActiveDiscount && effective < item.price
            ? item.price
            : item.compareAtPrice && item.compareAtPrice > item.price
              ? item.compareAtPrice
              : item.price;
        const pct = base > 0 ? Math.round(((base - effective) / base) * 100) : 0;
        return pct >= minPct && (item.hasActiveDiscount || (item.compareAtPrice ?? 0) > item.price);
      })
      .slice(0, limit);
  }

  public async getNewArrivalsProducts(options?: {
    limit?: number;
    categoryIds?: string[];
    productIds?: string[];
    excludedProductIds?: string[];
  }): Promise<ProductType[]> {
    const limit = options?.limit ?? 8;
    const excluded = new Set(options?.excludedProductIds || []);

    if (options?.productIds?.length) {
      const manual = await this.fetchProductsByIds(options.productIds, limit);
      return manual.filter((p) => !excluded.has(p.id));
    }

    const res = await productService.getProducts(
      {
        page: 1,
        limit: limit * 2,
        sortBy: "createdAt",
        sortOrder: "desc",
        inStock: true,
      },
      false
    );

    return res.items
      .filter((item) => {
        if (excluded.has(item.id)) return false;
        if (options?.categoryIds?.length && !options.categoryIds.includes(item.categoryId)) {
          return false;
        }
        return true;
      })
      .slice(0, limit);
  }

  public async getTopSellingProducts(options?: {
    limit?: number;
    windowDays?: number;
    categoryIds?: string[];
    excludedProductIds?: string[];
  }): Promise<ProductType[]> {
    const limit = options?.limit ?? 8;
    const windowDays = options?.windowDays ?? 30;
    const excluded = new Set(options?.excludedProductIds || []);
    const cacheKey = `storefront:top-selling:${windowDays}`;

    let rankedProductIds = await catalogCacheService.get<string[]>(cacheKey);

    if (!rankedProductIds) {
      const matchStage: Record<string, unknown> = {
        status: { $in: ["confirmed", "processing", "shipped", "delivered"] },
      };
      if (windowDays > 0) {
        matchStage.createdAt = {
          $gte: new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000),
        };
      }

      const agg = await Order.aggregate<{ _id: mongoose.Types.ObjectId; unitsSold: number }>([
        { $match: matchStage },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.productId",
            unitsSold: { $sum: "$items.quantity" },
          },
        },
        { $sort: { unitsSold: -1 } },
        { $limit: 40 },
      ]);

      rankedProductIds = agg.map((row) => row._id.toString());
      await catalogCacheService.set(cacheKey, rankedProductIds, 300);
    }

    const activePool = await productService.getProducts(
      { page: 1, limit: 48, inStock: true, sortBy: "rating", sortOrder: "desc" },
      false
    );

    const byId = new Map(activePool.items.map((p) => [p.id, p]));
    const ordered: ProductType[] = [];
    const seen = new Set<string>();

    for (const id of rankedProductIds) {
      const item = byId.get(id);
      if (
        item &&
        !seen.has(item.id) &&
        !excluded.has(item.id) &&
        (!options?.categoryIds?.length || options.categoryIds.includes(item.categoryId))
      ) {
        seen.add(item.id);
        ordered.push(item);
      }
    }

    // Fallback to top-rated active products if order history is sparse
    for (const item of activePool.items) {
      if (ordered.length >= limit) break;
      if (
        !seen.has(item.id) &&
        !excluded.has(item.id) &&
        (!options?.categoryIds?.length || options.categoryIds.includes(item.categoryId))
      ) {
        seen.add(item.id);
        ordered.push(item);
      }
    }

    return ordered.slice(0, limit);
  }

  public async getRecommendedProducts(options: {
    userId?: string;
    categoryId?: string;
    productId?: string;
    limit?: number;
    excludedProductIds?: string[];
  }): Promise<ProductType[]> {
    const limit = options.limit ?? 8;
    const excluded = new Set(options.excludedProductIds || []);
    if (options.productId) excluded.add(options.productId);

    const preferredCategoryIds: string[] = [];

    if (options.categoryId) {
      preferredCategoryIds.push(options.categoryId);
    }

    // Strategy B: Authenticated user signals (recently viewed, wishlist, recent orders)
    if (options.userId && mongoose.Types.ObjectId.isValid(options.userId)) {
      const [recentDoc, wishlistDoc, recentOrders] = await Promise.all([
        RecentlyViewed.findOne({ userId: options.userId }).lean(),
        Wishlist.findOne({ userId: options.userId }).lean(),
        Order.find({ userId: options.userId })
          .sort({ createdAt: -1 })
          .limit(3)
          .select("items.productId")
          .lean(),
      ]);

      const signalProductIds = [
        ...(recentDoc?.items?.slice(0, 6).map((i) => i.productId) || []),
        ...(wishlistDoc?.items?.slice(0, 6).map((i) => i.productId.toString()) || []),
      ];

      for (const ord of recentOrders) {
        for (const item of ord.items || []) {
          excluded.add(item.productId.toString());
        }
      }

      if (signalProductIds.length > 0) {
        const validIds = signalProductIds
          .filter((id) => mongoose.Types.ObjectId.isValid(id))
          .map((id) => new mongoose.Types.ObjectId(id));
        if (validIds.length > 0) {
          const signalProducts = await Product.find({ _id: { $in: validIds } })
            .select("categoryId")
            .lean();
          for (const sp of signalProducts) {
            preferredCategoryIds.push(sp.categoryId.toString());
          }
        }
      }
    }

    // Strategy C + Fallback: contextual categories -> top-selling -> active catalog
    if (preferredCategoryIds.length > 0) {
      const catPool = await this.getTopSellingProducts({
        limit,
        categoryIds: Array.from(new Set(preferredCategoryIds)),
        excludedProductIds: Array.from(excluded),
      });
      if (catPool.length >= limit) {
        return catPool.slice(0, limit);
      }
      const fallback = await this.getTopSellingProducts({
        limit,
        excludedProductIds: [...Array.from(excluded), ...catPool.map((p) => p.id)],
      });
      return [...catPool, ...fallback].slice(0, limit);
    }

    return this.getTopSellingProducts({
      limit,
      excludedProductIds: Array.from(excluded),
    });
  }

  // ==========================================
  // Flash Sales
  // ==========================================

  public async getActiveFlashSale(now = new Date()): Promise<FlashSaleDto | null> {
    const sale = await FlashSale.findOne({
      status: "active",
      startsAt: { $lte: now },
      endsAt: { $gte: now },
    })
      .sort({ startsAt: -1 })
      .exec();

    if (!sale) return null;

    const productIds = sale.products.map((p) => p.productId);
    const baseProducts = await this.fetchProductsByIds(productIds, 24);
    const ruleMap = new Map(sale.products.map((r) => [r.productId, r]));

    const resolvedProducts = baseProducts.map((prod) => {
      const rule = ruleMap.get(prod.id);
      return rule ? this.applyFlashSalePricing(prod, rule, sale) : prod;
    });

    return this.toFlashSaleDto(sale, resolvedProducts);
  }

  public async getFlashSaleBySlug(slug: string, now = new Date()): Promise<FlashSaleDto> {
    const sale = await FlashSale.findOne({
      slug: slug.toLowerCase().trim(),
      status: "active",
      startsAt: { $lte: now },
      endsAt: { $gte: now },
    }).exec();

    if (!sale) {
      throw new NotFoundError("Active flash sale not found.", undefined, "FLASH_SALE_NOT_FOUND");
    }

    const productIds = sale.products.map((p) => p.productId);
    const baseProducts = await this.fetchProductsByIds(productIds, 24);
    const ruleMap = new Map(sale.products.map((r) => [r.productId, r]));
    const resolvedProducts = baseProducts.map((prod) => {
      const rule = ruleMap.get(prod.id);
      return rule ? this.applyFlashSalePricing(prod, rule, sale) : prod;
    });

    return this.toFlashSaleDto(sale, resolvedProducts);
  }

  public async listFlashSales(): Promise<FlashSaleDto[]> {
    const docs = await FlashSale.find().sort({ createdAt: -1 }).exec();
    return docs.map((d) => this.toFlashSaleDto(d));
  }

  public async createFlashSale(
    input: CreateFlashSaleInput,
    actorId?: string
  ): Promise<FlashSaleDto> {
    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);
    if (endsAt <= startsAt) {
      throw new BadRequestError("Flash sale end time must be after start time.");
    }

    const slug = input.slug || `${slugify(input.name)}-${Date.now().toString(36)}`;
    const doc = await FlashSale.create({
      name: input.name.trim(),
      slug,
      description: input.description?.trim() || "",
      bannerImage: input.bannerImage?.trim() || "",
      startsAt,
      endsAt,
      status: input.status || "draft",
      products: input.products || [],
      createdBy: actorId && mongoose.Types.ObjectId.isValid(actorId) ? actorId : null,
    });

    await catalogCacheService.invalidateCatalogCache();
    return this.toFlashSaleDto(doc);
  }

  public async updateFlashSale(id: string, input: UpdateFlashSaleInput): Promise<FlashSaleDto> {
    const doc = await FlashSale.findById(id);
    if (!doc) {
      throw new NotFoundError("Flash sale not found.", undefined, "FLASH_SALE_NOT_FOUND");
    }

    const nextStart = input.startsAt ? new Date(input.startsAt) : doc.startsAt;
    const nextEnd = input.endsAt ? new Date(input.endsAt) : doc.endsAt;
    if (nextEnd <= nextStart) {
      throw new BadRequestError("Flash sale end time must be after start time.");
    }

    if (input.name !== undefined) doc.name = input.name.trim();
    if (input.slug !== undefined) doc.slug = input.slug.trim().toLowerCase();
    if (input.description !== undefined) doc.description = input.description.trim();
    if (input.bannerImage !== undefined) doc.bannerImage = input.bannerImage.trim();
    if (input.startsAt !== undefined) doc.startsAt = nextStart;
    if (input.endsAt !== undefined) doc.endsAt = nextEnd;
    if (input.status !== undefined) doc.status = input.status;
    if (input.products !== undefined) doc.products = input.products;

    await doc.save();
    await catalogCacheService.invalidateCatalogCache();
    return this.toFlashSaleDto(doc);
  }

  public async setFlashSaleStatus(id: string, status: "active" | "paused"): Promise<FlashSaleDto> {
    const doc = await FlashSale.findById(id);
    if (!doc) {
      throw new NotFoundError("Flash sale not found.", undefined, "FLASH_SALE_NOT_FOUND");
    }
    doc.status = status;
    await doc.save();
    await catalogCacheService.invalidateCatalogCache();
    return this.toFlashSaleDto(doc);
  }

  public async deleteFlashSale(id: string): Promise<void> {
    const doc = await FlashSale.findByIdAndDelete(id);
    if (!doc) {
      throw new NotFoundError("Flash sale not found.", undefined, "FLASH_SALE_NOT_FOUND");
    }
    await catalogCacheService.invalidateCatalogCache();
  }

  // ==========================================
  // Campaigns
  // ==========================================

  public async listCampaigns(): Promise<CampaignDto[]> {
    const docs = await Campaign.find().sort({ createdAt: -1 }).exec();
    return docs.map((d) => this.toCampaignDto(d));
  }

  public async createCampaign(input: CreateCampaignInput, actorId?: string): Promise<CampaignDto> {
    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);
    if (endsAt <= startsAt) {
      throw new BadRequestError("Campaign end time must be after start time.");
    }

    const slug = input.slug || `${slugify(input.name)}-${Date.now().toString(36)}`;
    const doc = await Campaign.create({
      name: input.name.trim(),
      slug,
      description: input.description?.trim() || "",
      heroImage: input.heroImage?.trim() || "",
      ctaLabel: input.ctaLabel?.trim() || "",
      ctaUrl: input.ctaUrl?.trim() || "",
      startsAt,
      endsAt,
      status: input.status || "draft",
      productIds: input.productIds || [],
      categoryIds: input.categoryIds || [],
      discount: input.discount,
      createdBy: actorId && mongoose.Types.ObjectId.isValid(actorId) ? actorId : null,
    });

    await catalogCacheService.invalidateCatalogCache();
    return this.toCampaignDto(doc);
  }

  public async updateCampaign(id: string, input: UpdateCampaignInput): Promise<CampaignDto> {
    const doc = await Campaign.findById(id);
    if (!doc) {
      throw new NotFoundError("Campaign not found.", undefined, "CAMPAIGN_NOT_FOUND");
    }

    const nextStart = input.startsAt ? new Date(input.startsAt) : doc.startsAt;
    const nextEnd = input.endsAt ? new Date(input.endsAt) : doc.endsAt;
    if (nextEnd <= nextStart) {
      throw new BadRequestError("Campaign end time must be after start time.");
    }

    if (input.name !== undefined) doc.name = input.name.trim();
    if (input.slug !== undefined) doc.slug = input.slug.trim().toLowerCase();
    if (input.description !== undefined) doc.description = input.description.trim();
    if (input.heroImage !== undefined) doc.heroImage = input.heroImage.trim();
    if (input.ctaLabel !== undefined) doc.ctaLabel = input.ctaLabel.trim();
    if (input.ctaUrl !== undefined) doc.ctaUrl = input.ctaUrl.trim();
    if (input.startsAt !== undefined) doc.startsAt = nextStart;
    if (input.endsAt !== undefined) doc.endsAt = nextEnd;
    if (input.status !== undefined) doc.status = input.status;
    if (input.productIds !== undefined) doc.productIds = input.productIds;
    if (input.categoryIds !== undefined) doc.categoryIds = input.categoryIds;
    if (input.discount !== undefined) doc.discount = input.discount;

    await doc.save();
    await catalogCacheService.invalidateCatalogCache();
    return this.toCampaignDto(doc);
  }

  public async setCampaignStatus(
    id: string,
    status: "active" | "paused" | "archived"
  ): Promise<CampaignDto> {
    const doc = await Campaign.findById(id);
    if (!doc) {
      throw new NotFoundError("Campaign not found.", undefined, "CAMPAIGN_NOT_FOUND");
    }
    doc.status = status;
    await doc.save();
    await catalogCacheService.invalidateCatalogCache();
    return this.toCampaignDto(doc);
  }

  public async deleteCampaign(id: string): Promise<void> {
    const doc = await Campaign.findByIdAndDelete(id);
    if (!doc) {
      throw new NotFoundError("Campaign not found.", undefined, "CAMPAIGN_NOT_FOUND");
    }
    await catalogCacheService.invalidateCatalogCache();
  }

  // ==========================================
  // Recently Viewed (Authenticated User Isolation)
  // ==========================================

  public async recordRecentlyViewed(userId: string, productId: string): Promise<void> {
    if (!mongoose.Types.ObjectId.isValid(userId)) return;

    const existing = await RecentlyViewed.findOne({ userId });
    const now = new Date();

    if (!existing) {
      await RecentlyViewed.create({
        userId,
        items: [{ productId, viewedAt: now }],
      });
      return;
    }

    const filtered = existing.items.filter((item) => item.productId !== productId);
    existing.items = [{ productId, viewedAt: now }, ...filtered].slice(0, 20);
    await existing.save();
  }

  public async getRecentlyViewedProducts(userId: string, limit = 8): Promise<ProductType[]> {
    if (!mongoose.Types.ObjectId.isValid(userId)) return [];
    const doc = await RecentlyViewed.findOne({ userId }).lean();
    if (!doc || !doc.items?.length) return [];

    const ids = doc.items.slice(0, 20).map((i) => i.productId);
    return this.fetchProductsByIds(ids, limit);
  }

  // ==========================================
  // Homepage Analytics
  // ==========================================

  public async recordAnalyticsEvent(input: RecordHomepageAnalyticsInput): Promise<void> {
    if (mongoose.connection.readyState !== 1) return;
    await HomepageAnalyticsEvent.create({
      eventType: input.eventType,
      sectionId: input.sectionId,
      sectionType: input.sectionType,
      productId: input.productId,
      campaignId: input.campaignId,
      sessionKey: input.sessionKey,
      createdAt: new Date(),
    });
  }

  public async getAnalyticsSummary(windowDays = 30): Promise<HomepageAnalyticsSummaryDto> {
    const safeWindow = [7, 30, 90].includes(windowDays) ? windowDays : 30;
    const since = new Date(Date.now() - safeWindow * 24 * 60 * 60 * 1000);

    const [totalHomepageViews, sectionAgg] = await Promise.all([
      HomepageAnalyticsEvent.countDocuments({
        eventType: "homepage_view",
        createdAt: { $gte: since },
      }),
      HomepageAnalyticsEvent.aggregate<{
        _id: { sectionId: string; sectionType: string };
        impressions: number;
        clicks: number;
        addToCart: number;
      }>([
        {
          $match: {
            createdAt: { $gte: since },
            sectionId: { $exists: true, $ne: "" },
          },
        },
        {
          $group: {
            _id: {
              sectionId: "$sectionId",
              sectionType: { $ifNull: ["$sectionType", "unknown"] },
            },
            impressions: {
              $sum: { $cond: [{ $eq: ["$eventType", "section_impression"] }, 1, 0] },
            },
            clicks: {
              $sum: {
                $cond: [{ $in: ["$eventType", ["product_click", "banner_click"]] }, 1, 0],
              },
            },
            addToCart: {
              $sum: { $cond: [{ $eq: ["$eventType", "add_to_cart"] }, 1, 0] },
            },
          },
        },
        { $sort: { impressions: -1, clicks: -1 } },
      ]),
    ]);

    let totalSectionImpressions = 0;
    let totalClicks = 0;

    const sections = sectionAgg.map((row) => {
      totalSectionImpressions += row.impressions;
      totalClicks += row.clicks;
      const ctrPercent =
        row.impressions > 0 ? Math.round((row.clicks / row.impressions) * 1000) / 10 : 0;

      return {
        sectionId: row._id.sectionId,
        sectionType: row._id.sectionType,
        impressions: row.impressions,
        clicks: row.clicks,
        ctrPercent,
        addToCart: row.addToCart,
      };
    });

    const overallCtrPercent =
      totalSectionImpressions > 0
        ? Math.round((totalClicks / totalSectionImpressions) * 1000) / 10
        : 0;

    return {
      windowDays: safeWindow,
      totalHomepageViews,
      totalSectionImpressions,
      totalClicks,
      overallCtrPercent,
      sections,
    };
  }
}

export const merchandisingService = new MerchandisingService();
