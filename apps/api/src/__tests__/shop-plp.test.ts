import { describe, expect, it, vi, beforeEach } from "vitest";
import request from "supertest";
import { productQuerySchema } from "@veyora/validators";

const { mockGetProducts, mockGetProductFacets } = vi.hoisted(() => ({
  mockGetProducts: vi.fn(),
  mockGetProductFacets: vi.fn(),
}));

vi.mock("../modules/catalog/services/product.service", () => ({
  productService: {
    getProducts: mockGetProducts,
    getProductFacets: mockGetProductFacets,
  },
}));

import { createApp } from "../app";

describe("Shop PLP Product Query & Facets API", () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates extended Shop PLP filter params in productQuerySchema", () => {
    const parsed = productQuerySchema.parse({
      page: "1",
      limit: "12",
      search: "kurti",
      size: "M",
      color: "Ruby",
      fabric: "Cotton",
      occasion: "Festive",
      minPrice: "500",
      maxPrice: "3000",
      minDiscount: "20",
      inStock: "true",
      sortBy: "price",
      sortOrder: "asc",
    });

    expect(parsed.size).toBe("M");
    expect(parsed.color).toBe("Ruby");
    expect(parsed.fabric).toBe("Cotton");
    expect(parsed.occasion).toBe("Festive");
    expect(parsed.minDiscount).toBe(20);
    expect(parsed.inStock).toBe(true);
  });

  it("GET /api/v1/products/facets returns catalog filter facets", async () => {
    mockGetProductFacets.mockResolvedValue({
      sizes: ["S", "M", "L"],
      colors: ["Ruby", "Ivory"],
      fabrics: ["Silk", "Cotton"],
      occasions: ["Festive"],
      priceRange: { min: 799, max: 4999 },
    });

    const res = await request(app).get("/api/v1/products/facets");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.code).toBe("PRODUCT_FACETS_FETCHED");
    expect(res.body.data.sizes).toEqual(["S", "M", "L"]);
  });

  it("GET /api/v1/products forwards extended filters to productService.getProducts", async () => {
    mockGetProducts.mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      limit: 12,
      totalPages: 1,
    });

    const res = await request(app).get(
      "/api/v1/products?size=M&color=Ruby&fabric=Cotton&minDiscount=20&inStock=true"
    );

    expect(res.status).toBe(200);
    expect(mockGetProducts).toHaveBeenCalledWith(
      expect.objectContaining({
        size: "M",
        color: "Ruby",
        fabric: "Cotton",
        minDiscount: 20,
        inStock: true,
      }),
      false
    );
  });
});
