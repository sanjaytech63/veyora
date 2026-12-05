import { Product, IProduct } from "../models/product.model";
import { Category } from "../models/category.model";
import { Brand } from "../models/brand.model";
import {
  CreateProductInput,
  UpdateProductInput,
  CloneProductInput,
  ProductQueryInput,
} from "@veyora/validators";
import {
  Product as ProductType,
  Category as CategoryType,
  Brand as BrandType,
  CatalogStats,
} from "@veyora/types";
import { ConflictError, NotFoundError, slugify, escapeRegex } from "@veyora/utils";
import mongoose from "mongoose";
import { catalogCacheService } from "./catalog-cache.service";

export interface PaginatedProducts {
  items: ProductType[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface PopulatedCategory {
  _id: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  description?: string;
  status: CategoryType["status"];
  order: number;
  createdAt?: Date;
  updatedAt?: Date;
}

interface PopulatedBrand {
  _id: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  description?: string;
  status: BrandType["status"];
  createdAt?: Date;
  updatedAt?: Date;
}

interface PopulatedProductDoc extends IProduct {
  categoryId: mongoose.Types.ObjectId & PopulatedCategory;
  brandId?: (mongoose.Types.ObjectId & PopulatedBrand) | null;
}

export class ProductService {
  private computeDiscountState(price: number, discount?: IProduct["discount"], now = new Date()) {
    if (!discount || !discount.isActive || !discount.value || discount.value <= 0) {
      return { hasActiveDiscount: false, effectivePrice: price };
    }
    if (discount.startDate && discount.startDate > now) {
      return { hasActiveDiscount: false, effectivePrice: price };
    }
    if (discount.endDate && discount.endDate < now) {
      return { hasActiveDiscount: false, effectivePrice: price };
    }

    const effectivePrice =
      discount.type === "percentage"
        ? Math.max(0, Math.round(price * (1 - Math.min(discount.value, 95) / 100)))
        : Math.max(0, Math.round(price - discount.value));

    return {
      hasActiveDiscount: effectivePrice < price,
      effectivePrice,
    };
  }

  private toProductDto(
    doc: IProduct,
    categoryDoc?: PopulatedCategory,
    brandDoc?: PopulatedBrand
  ): ProductType {
    const { hasActiveDiscount, effectivePrice } = this.computeDiscountState(
      doc.price,
      doc.discount
    );

    const resolvedCategoryId = categoryDoc?._id
      ? categoryDoc._id.toString()
      : typeof doc.categoryId === "object" && doc.categoryId !== null && "_id" in doc.categoryId
        ? String((doc.categoryId as { _id: unknown })._id)
        : String(doc.categoryId);

    const resolvedBrandId = brandDoc?._id
      ? brandDoc._id.toString()
      : doc.brandId
        ? typeof doc.brandId === "object" && "_id" in doc.brandId
          ? String((doc.brandId as { _id: unknown })._id)
          : String(doc.brandId)
        : undefined;

    return {
      id: doc._id.toString(),
      title: doc.title,
      slug: doc.slug,
      description: doc.description,
      price: doc.price,
      compareAtPrice: doc.compareAtPrice,
      costPrice: doc.costPrice,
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
      effectivePrice,
      hasActiveDiscount,
      sku: doc.sku,
      barcode: doc.barcode,
      stock: doc.stock,
      trackQuantity: doc.trackQuantity,
      status: doc.status,
      categoryId: resolvedCategoryId,
      category: categoryDoc
        ? {
            id: categoryDoc._id.toString(),
            name: categoryDoc.name,
            slug: categoryDoc.slug,
            description: categoryDoc.description || "",
            status: categoryDoc.status,
            order: categoryDoc.order,
            createdAt: categoryDoc.createdAt?.toISOString?.() || new Date().toISOString(),
            updatedAt: categoryDoc.updatedAt?.toISOString?.() || new Date().toISOString(),
          }
        : undefined,
      brandId: resolvedBrandId,
      brand: brandDoc
        ? {
            id: brandDoc._id.toString(),
            name: brandDoc.name,
            slug: brandDoc.slug,
            description: brandDoc.description || "",
            status: brandDoc.status,
            createdAt: brandDoc.createdAt?.toISOString?.() || new Date().toISOString(),
            updatedAt: brandDoc.updatedAt?.toISOString?.() || new Date().toISOString(),
          }
        : undefined,
      images: doc.images || [],
      variants: doc.variants || [],
      attributes: doc.attributes || [],
      seo: doc.seo,
      tags: doc.tags || [],
      averageRating: doc.averageRating || 0,
      reviewCount: doc.reviewCount || 0,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString(),
    };
  }

  async generateUniqueSlug(title: string, excludeId?: string): Promise<string> {
    const baseSlug = slugify(title) || `product-${Date.now()}`;
    let slug = baseSlug;
    let count = 1;

    while (true) {
      const existing = await Product.findOne({
        slug,
        ...(excludeId ? { _id: { $ne: excludeId } } : {}),
      });

      if (!existing) {
        return slug;
      }

      slug = `${baseSlug}-${count}`;
      count++;
    }
  }

  async ensureSkuUnique(sku: string, excludeId?: string): Promise<void> {
    const existing = await Product.findOne({
      sku: sku.toUpperCase().trim(),
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    });

    if (existing) {
      throw new ConflictError(
        `Product with SKU "${sku}" already exists.`,
        undefined,
        "SKU_CONFLICT"
      );
    }
  }

  async createProduct(input: CreateProductInput): Promise<ProductType> {
    const category = await Category.findById(input.categoryId);
    if (!category) {
      throw new NotFoundError("Category not found.", undefined, "CATEGORY_NOT_FOUND");
    }

    if (input.brandId) {
      const brand = await Brand.findById(input.brandId);
      if (!brand) {
        throw new NotFoundError("Brand not found.", undefined, "BRAND_NOT_FOUND");
      }
    }

    await this.ensureSkuUnique(input.sku);

    // Validate variant SKUs uniqueness
    if (input.variants && input.variants.length > 0) {
      const variantSkus = new Set<string>();
      for (const variant of input.variants) {
        const vSku = variant.sku.toUpperCase().trim();
        if (vSku === input.sku.toUpperCase().trim()) {
          throw new ConflictError(
            `Variant SKU "${vSku}" cannot match parent product SKU.`,
            undefined,
            "SKU_CONFLICT"
          );
        }
        if (variantSkus.has(vSku)) {
          throw new ConflictError(
            `Duplicate variant SKU "${vSku}" in product submission.`,
            undefined,
            "SKU_CONFLICT"
          );
        }
        variantSkus.add(vSku);
      }
    }

    const slug = input.slug
      ? await this.generateUniqueSlug(input.slug)
      : await this.generateUniqueSlug(input.title);

    const product = await Product.create({
      title: input.title.trim(),
      slug,
      description: input.description.trim(),
      price: input.price,
      compareAtPrice: input.compareAtPrice,
      costPrice: input.costPrice,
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
      sku: input.sku.toUpperCase().trim(),
      barcode: input.barcode?.trim() || "",
      stock: input.stock ?? 0,
      trackQuantity: input.trackQuantity ?? true,
      status: input.status || "draft",
      categoryId: new mongoose.Types.ObjectId(input.categoryId),
      brandId: input.brandId ? new mongoose.Types.ObjectId(input.brandId) : null,
      images: input.images || [],
      variants: (input.variants || []).map((v) => ({
        ...v,
        stock: v.stock ?? 0,
      })),
      attributes: input.attributes || [],
      seo: input.seo || {},
      tags: input.tags || [],
    });

    await catalogCacheService.invalidateCatalogCache();

    return this.toProductDto(product, category);
  }

  async updateProduct(id: string, input: UpdateProductInput): Promise<ProductType> {
    const product = await Product.findById(id);
    if (!product) {
      throw new NotFoundError("Product not found.", undefined, "PRODUCT_NOT_FOUND");
    }

    if (input.categoryId && input.categoryId !== product.categoryId.toString()) {
      const category = await Category.findById(input.categoryId);
      if (!category) {
        throw new NotFoundError("Category not found.", undefined, "CATEGORY_NOT_FOUND");
      }
      product.categoryId = new mongoose.Types.ObjectId(input.categoryId);
    }

    if (input.brandId !== undefined) {
      if (input.brandId) {
        const brand = await Brand.findById(input.brandId);
        if (!brand) {
          throw new NotFoundError("Brand not found.", undefined, "BRAND_NOT_FOUND");
        }
        product.brandId = new mongoose.Types.ObjectId(input.brandId);
      } else {
        product.brandId = null;
      }
    }

    if (input.sku && input.sku.toUpperCase().trim() !== product.sku) {
      await this.ensureSkuUnique(input.sku, id);
      product.sku = input.sku.toUpperCase().trim();
    }

    if (input.slug && input.slug !== product.slug) {
      product.slug = await this.generateUniqueSlug(input.slug, id);
    } else if (input.title && !input.slug && input.title !== product.title) {
      product.slug = await this.generateUniqueSlug(input.title, id);
    }

    if (input.title !== undefined) product.title = input.title.trim();
    if (input.description !== undefined) product.description = input.description.trim();
    if (input.price !== undefined) product.price = input.price;
    if (input.compareAtPrice !== undefined) product.compareAtPrice = input.compareAtPrice;
    if (input.costPrice !== undefined) product.costPrice = input.costPrice;
    if (input.discount !== undefined) {
      product.discount = {
        isActive: Boolean(input.discount.isActive),
        type: input.discount.type || "percentage",
        value: input.discount.value || 0,
        label: input.discount.label || "",
        startDate: input.discount.startDate ? new Date(input.discount.startDate) : null,
        endDate: input.discount.endDate ? new Date(input.discount.endDate) : null,
      };
    }
    if (input.barcode !== undefined) product.barcode = input.barcode.trim();
    if (input.stock !== undefined) product.stock = input.stock;
    if (input.trackQuantity !== undefined) product.trackQuantity = input.trackQuantity;
    if (input.status !== undefined) product.status = input.status;
    if (input.images !== undefined) product.images = input.images;
    if (input.variants !== undefined) {
      product.variants = input.variants.map((v) => ({
        ...v,
        stock: v.stock ?? 0,
      })) as unknown as IProduct["variants"];
    }
    if (input.attributes !== undefined) product.attributes = input.attributes;
    if (input.seo !== undefined) product.seo = input.seo;
    if (input.tags !== undefined) product.tags = input.tags;

    await product.save();

    await catalogCacheService.invalidateCatalogCache();

    const populated = (await Product.findById(product._id)
      .populate("categoryId")
      .populate("brandId")) as unknown as PopulatedProductDoc | null;

    return this.toProductDto(product, populated?.categoryId, populated?.brandId ?? undefined);
  }

  async deleteProduct(id: string, hardDelete = false): Promise<void> {
    const product = await Product.findById(id);
    if (!product) {
      throw new NotFoundError("Product not found.", undefined, "PRODUCT_NOT_FOUND");
    }

    if (hardDelete) {
      await Product.deleteOne({ _id: id });
    } else {
      product.status = "archived";
      await product.save();
    }

    await catalogCacheService.invalidateCatalogCache();
  }

  async getProductByIdOrSlug(idOrSlug: string, allowDraft = false): Promise<ProductType> {
    const isObjectId = mongoose.Types.ObjectId.isValid(idOrSlug);
    const query = isObjectId
      ? { $or: [{ _id: idOrSlug }, { slug: idOrSlug }] }
      : { slug: idOrSlug };

    const product = (await Product.findOne(query)
      .populate("categoryId")
      .populate("brandId")) as unknown as PopulatedProductDoc | null;

    if (!product) {
      throw new NotFoundError("Product not found.", undefined, "PRODUCT_NOT_FOUND");
    }

    if (!allowDraft && product.status !== "active") {
      throw new NotFoundError(
        "Product not found or not published.",
        undefined,
        "PRODUCT_NOT_FOUND"
      );
    }

    return this.toProductDto(product, product.categoryId, product.brandId ?? undefined);
  }

  async getProducts(query: ProductQueryInput, allowDraft = false): Promise<PaginatedProducts> {
    const cacheKey = !allowDraft ? `catalog:products:${JSON.stringify(query)}` : null;
    if (cacheKey) {
      const cached = await catalogCacheService.get<PaginatedProducts>(cacheKey);
      if (cached) return cached;
    }

    const filter: Record<string, unknown> = {};

    if (!allowDraft) {
      filter["status"] = "active";
    } else if (query.status) {
      filter["status"] = query.status;
    }

    if (query.categoryId) {
      filter["categoryId"] = query.categoryId;
    }

    if (query.brandId) {
      filter["brandId"] = query.brandId;
    }

    if (query.tag) {
      filter["tags"] = query.tag;
    }

    if (query.minRating) {
      filter["averageRating"] = { $gte: query.minRating };
    }

    const andConditions: Record<string, unknown>[] = [];

    if (query.inStock) {
      andConditions.push({
        $or: [{ trackQuantity: false }, { stock: { $gt: 0 } }, { "variants.stock": { $gt: 0 } }],
      });
    }

    if (query.size) {
      andConditions.push({
        "variants.size": { $regex: `^${escapeRegex(query.size)}$`, $options: "i" },
      });
    }

    if (query.color) {
      andConditions.push({
        "variants.color": { $regex: escapeRegex(query.color), $options: "i" },
      });
    }

    if (query.fabric) {
      const safeFabric = escapeRegex(query.fabric);
      andConditions.push({
        $or: [
          {
            attributes: {
              $elemMatch: {
                name: { $regex: "^fabric$", $options: "i" },
                value: { $regex: safeFabric, $options: "i" },
              },
            },
          },
          { tags: { $regex: safeFabric, $options: "i" } },
        ],
      });
    }

    if (query.occasion) {
      const safeOccasion = escapeRegex(query.occasion);
      andConditions.push({
        $or: [
          {
            attributes: {
              $elemMatch: {
                name: { $regex: "^occasion$", $options: "i" },
                value: { $regex: safeOccasion, $options: "i" },
              },
            },
          },
          { tags: { $regex: safeOccasion, $options: "i" } },
        ],
      });
    }

    if (query.minDiscount !== undefined && query.minDiscount > 0) {
      const now = new Date();
      andConditions.push({
        $or: [
          {
            "discount.isActive": true,
            "discount.value": { $gt: 0 },
            $or: [{ "discount.startDate": null }, { "discount.startDate": { $lte: now } }],
          },
          {
            compareAtPrice: { $gt: 0 },
          },
        ],
      });
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      const priceFilter: Record<string, number> = {};
      if (query.minPrice !== undefined) priceFilter["$gte"] = query.minPrice;
      if (query.maxPrice !== undefined) priceFilter["$lte"] = query.maxPrice;
      filter["price"] = priceFilter;
    }

    const searchTerm = query.search || query.q;
    if (searchTerm) {
      const safeSearch = escapeRegex(searchTerm);
      andConditions.push({
        $or: [
          { title: { $regex: safeSearch, $options: "i" } },
          { description: { $regex: safeSearch, $options: "i" } },
          { sku: { $regex: safeSearch, $options: "i" } },
          { tags: { $regex: safeSearch, $options: "i" } },
        ],
      });
    }

    if (andConditions.length > 0) {
      filter["$and"] = andConditions;
    }

    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    const sortField = query.sortBy || "createdAt";
    const sortOrder = query.sortOrder === "asc" ? 1 : -1;
    const sortOptions: Record<string, 1 | -1> = { [sortField]: sortOrder };

    const [products, total] = await Promise.all([
      Product.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .populate("categoryId")
        .populate("brandId") as unknown as Promise<PopulatedProductDoc[]>,
      Product.countDocuments(filter),
    ]);

    let mappedItems = products.map((p) => {
      const dto = this.toProductDto(p, p.categoryId, p.brandId ?? undefined);
      if (allowDraft) return dto;

      const primaryImage = dto.images?.find((img) => img.isPrimary) ?? dto.images?.[0];
      return {
        ...dto,
        description:
          dto.description && dto.description.length > 200
            ? `${dto.description.slice(0, 197)}...`
            : dto.description,
        images: primaryImage ? [primaryImage] : [],
        variants: (dto.variants || []).map((v) => ({ ...v, image: undefined })),
        seo: undefined,
      };
    });
    let finalTotal = total;

    if (query.minDiscount !== undefined && query.minDiscount > 0) {
      const minPct = query.minDiscount;
      mappedItems = mappedItems.filter((item) => {
        const effective = item.effectivePrice ?? item.price;
        const base =
          item.hasActiveDiscount && effective < item.price
            ? item.price
            : item.compareAtPrice && item.compareAtPrice > item.price
              ? item.compareAtPrice
              : item.price;
        const pct = base > 0 ? Math.round(((base - effective) / base) * 100) : 0;
        return pct >= minPct && (item.hasActiveDiscount || (item.compareAtPrice ?? 0) > item.price);
      });
      finalTotal = mappedItems.length;
    }

    const result = {
      items: mappedItems,
      total: finalTotal,
      page,
      limit,
      totalPages: Math.ceil(finalTotal / limit) || 1,
    };

    if (cacheKey) {
      await catalogCacheService.set(cacheKey, result, 120);
    }

    return result;
  }

  async getProductFacets(): Promise<{
    sizes: string[];
    colors: string[];
    fabrics: string[];
    occasions: string[];
    priceRange: { min: number; max: number };
  }> {
    const cacheKey = "catalog:products:facets";
    const cached = await catalogCacheService.get<{
      sizes: string[];
      colors: string[];
      fabrics: string[];
      occasions: string[];
      priceRange: { min: number; max: number };
    }>(cacheKey);
    if (cached) return cached;

    const docs = await Product.find({ status: "active" })
      .select("price variants.size variants.color attributes")
      .lean()
      .exec();

    const sizes = new Set<string>();
    const colors = new Set<string>();
    const fabrics = new Set<string>();
    const occasions = new Set<string>();
    let minPrice = Infinity;
    let maxPrice = 0;

    for (const doc of docs) {
      if (typeof doc.price === "number") {
        if (doc.price < minPrice) minPrice = doc.price;
        if (doc.price > maxPrice) maxPrice = doc.price;
      }
      for (const v of doc.variants || []) {
        if (v.size?.trim()) sizes.add(v.size.trim());
        if (v.color?.trim()) colors.add(v.color.trim());
      }
      for (const attr of doc.attributes || []) {
        const key = attr.name?.trim().toLowerCase();
        const val = attr.value?.trim();
        if (!val) continue;
        if (key === "fabric") fabrics.add(val);
        if (key === "occasion") occasions.add(val);
      }
    }

    const result = {
      sizes: Array.from(sizes),
      colors: Array.from(colors),
      fabrics: Array.from(fabrics),
      occasions: Array.from(occasions),
      priceRange: {
        min: minPrice === Infinity ? 0 : Math.floor(minPrice),
        max: maxPrice === 0 ? 10000 : Math.ceil(maxPrice),
      },
    };

    await catalogCacheService.set(cacheKey, result, 180);
    return result;
  }

  async getCatalogStats(): Promise<CatalogStats> {
    const [
      totalProducts,
      activeProducts,
      draftProducts,
      archivedProducts,
      totalCategories,
      totalBrands,
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ status: "active" }),
      Product.countDocuments({ status: "draft" }),
      Product.countDocuments({ status: "archived" }),
      Category.countDocuments(),
      Brand.countDocuments(),
    ]);

    return {
      totalProducts,
      activeProducts,
      draftProducts,
      archivedProducts,
      totalCategories,
      totalBrands,
    };
  }

  private async generateUniqueSku(baseSku: string): Promise<string> {
    const normalizedBase = baseSku.toUpperCase().trim() || `SKU-${Date.now()}`;
    let candidate = normalizedBase;
    let count = 2;

    while (true) {
      const existing = await Product.findOne({ sku: candidate });
      if (!existing) {
        return candidate;
      }
      candidate = `${normalizedBase}-${count}`;
      count++;
    }
  }

  async cloneProduct(sourceId: string, input: CloneProductInput): Promise<ProductType> {
    if (!mongoose.Types.ObjectId.isValid(sourceId)) {
      throw new NotFoundError("Product not found.", undefined, "PRODUCT_NOT_FOUND");
    }

    const source = await Product.findById(sourceId);
    if (!source) {
      throw new NotFoundError("Product not found.", undefined, "PRODUCT_NOT_FOUND");
    }

    const [categoryDoc, brandDoc] = await Promise.all([
      Category.findById(source.categoryId) as Promise<PopulatedCategory | null>,
      source.brandId
        ? (Brand.findById(source.brandId) as Promise<PopulatedBrand | null>)
        : Promise.resolve(null),
    ]);

    const title = input.title?.trim() || `${source.title} (Copy)`;
    const explicitSlug = input.slug?.trim().toLowerCase();
    const explicitSku = input.sku?.trim().toUpperCase();

    if (explicitSlug) {
      const existingSlug = await Product.findOne({ slug: explicitSlug });
      if (existingSlug) {
        throw new ConflictError(
          `Product with slug "${explicitSlug}" already exists.`,
          undefined,
          "SLUG_CONFLICT"
        );
      }
    }

    if (explicitSku) {
      await this.ensureSkuUnique(explicitSku);
    }

    const includeVariants = input.includeVariants ?? true;
    const includeImages = input.includeImages ?? true;
    const includeDiscount = input.includeDiscount ?? false;
    const copyStock = input.copyStock ?? false;
    const status = input.status ?? "draft";

    const images =
      includeImages && Array.isArray(source.images)
        ? source.images.map((img, index) => ({
            url: img.url,
            alt: img.alt || title,
            isPrimary: Boolean(img.isPrimary),
            order: typeof img.order === "number" ? img.order : index,
          }))
        : [];

    const discount =
      includeDiscount && source.discount
        ? {
            isActive: Boolean(source.discount.isActive),
            type: source.discount.type || "percentage",
            value: source.discount.value || 0,
            label: source.discount.label || "",
            startDate: source.discount.startDate ?? null,
            endDate: source.discount.endDate ?? null,
          }
        : {
            isActive: false,
            type: "percentage" as const,
            value: 0,
            label: "",
            startDate: null,
            endDate: null,
          };

    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const slug = explicitSlug || (await this.generateUniqueSlug(`${source.slug}-copy`));
      const sku = explicitSku || (await this.generateUniqueSku(`${source.sku}-COPY`));

      const usedSkus = new Set<string>([sku]);
      const variants =
        includeVariants && Array.isArray(source.variants)
          ? source.variants.map((v, index) => {
              const baseVarSku = `${v.sku}-COPY`.toUpperCase().trim();
              let candidateVarSku = baseVarSku;
              let suffix = 2;
              while (usedSkus.has(candidateVarSku)) {
                candidateVarSku = `${baseVarSku}-${suffix}`;
                suffix++;
              }
              if (candidateVarSku === sku) {
                candidateVarSku = `${sku}-V${index + 1}`;
              }
              usedSkus.add(candidateVarSku);

              return {
                size: v.size,
                color: v.color,
                sku: candidateVarSku,
                price: v.price,
                stock: copyStock ? (v.stock ?? 0) : 0,
                image: v.image,
              };
            })
          : [];

      const stock =
        variants.length > 0
          ? variants.reduce((sum, v) => sum + (v.stock ?? 0), 0)
          : copyStock
            ? (source.stock ?? 0)
            : 0;

      try {
        const cloned = await Product.create({
          title,
          slug,
          description: source.description,
          price: source.price,
          compareAtPrice: source.compareAtPrice,
          costPrice: source.costPrice,
          discount,
          sku,
          barcode: "",
          stock,
          trackQuantity: source.trackQuantity ?? true,
          status,
          categoryId: source.categoryId,
          brandId: source.brandId ?? null,
          images,
          variants,
          attributes: (source.attributes || []).map((a) => ({
            name: a.name,
            value: a.value,
          })),
          seo: source.seo
            ? {
                metaTitle: input.title ? title : source.seo.metaTitle || "",
                metaDescription: source.seo.metaDescription || "",
                keywords: [...(source.seo.keywords || [])],
              }
            : {},
          tags: [...(source.tags || [])],
          averageRating: 0,
          reviewCount: 0,
        });

        if (cloned.status === "active") {
          await catalogCacheService.invalidateCatalogCache();
        }

        return this.toProductDto(cloned, categoryDoc ?? undefined, brandDoc ?? undefined);
      } catch (err: unknown) {
        const isDuplicateKey =
          typeof err === "object" &&
          err !== null &&
          "code" in err &&
          (err as { code?: number }).code === 11000;

        if (!isDuplicateKey) {
          throw err;
        }
        if (explicitSlug || explicitSku || attempt === maxAttempts) {
          throw new ConflictError(
            "A product with the generated slug or SKU already exists.",
            undefined,
            "DUPLICATE_PRODUCT_IDENTIFIER"
          );
        }
      }
    }

    throw new ConflictError(
      "Unable to generate unique identifiers for cloned product.",
      undefined,
      "DUPLICATE_PRODUCT_IDENTIFIER"
    );
  }
}

export const productService = new ProductService();
