import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

const {
  mockGetHomepageData,
  mockGetActiveHeroSlides,
  mockGetStorefrontCategories,
  mockGetActivePromotionalBanners,
  mockGetDealsProducts,
  mockGetActiveFlashSale,
  mockGetNewArrivalsProducts,
  mockGetTopSellingProducts,
  mockGetRecommendedProducts,
  mockRecordAnalyticsEvent,
} = vi.hoisted(() => ({
  mockGetHomepageData: vi.fn(),
  mockGetActiveHeroSlides: vi.fn(),
  mockGetStorefrontCategories: vi.fn(),
  mockGetActivePromotionalBanners: vi.fn(),
  mockGetDealsProducts: vi.fn(),
  mockGetActiveFlashSale: vi.fn(),
  mockGetNewArrivalsProducts: vi.fn(),
  mockGetTopSellingProducts: vi.fn(),
  mockGetRecommendedProducts: vi.fn(),
  mockRecordAnalyticsEvent: vi.fn(),
}));

vi.mock("../modules/storefront/services/storefront.service", () => ({
  storefrontService: {
    getHomepageData: mockGetHomepageData,
    getActiveHeroSlides: mockGetActiveHeroSlides,
    getStorefrontCategories: mockGetStorefrontCategories,
    getActivePromotionalBanners: mockGetActivePromotionalBanners,
  },
}));

vi.mock("../modules/storefront/services/merchandising.service", () => ({
  merchandisingService: {
    getDealsProducts: mockGetDealsProducts,
    getActiveFlashSale: mockGetActiveFlashSale,
    getNewArrivalsProducts: mockGetNewArrivalsProducts,
    getTopSellingProducts: mockGetTopSellingProducts,
    getRecommendedProducts: mockGetRecommendedProducts,
    recordAnalyticsEvent: mockRecordAnalyticsEvent,
  },
}));

import { createApp } from "../app";

describe("Storefront API endpoints", () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /api/v1/storefront/homepage returns structured homepage data", async () => {
    const payload = {
      sections: [{ id: "hero", type: "hero", position: 0, isActive: true }],
      heroSlides: [
        {
          id: "slide-1",
          title: "Ethnic Wear For Every You",
          desktopImage: "/veyora-kurti-primary.jpg",
          altText: "Ethnic Wear",
          position: 0,
          isActive: true,
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      categories: [],
      promotionalBanners: [],
      trustBenefits: [],
      productSections: {},
    };
    mockGetHomepageData.mockResolvedValue(payload);

    const res = await request(app).get("/api/v1/storefront/homepage");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.code).toBe("STOREFRONT_HOMEPAGE_FETCHED");
    expect(res.body.data).toEqual(payload);
  });

  it("GET /api/v1/storefront/hero-slides returns active slides", async () => {
    mockGetActiveHeroSlides.mockResolvedValue([]);

    const res = await request(app).get("/api/v1/storefront/hero-slides");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.code).toBe("HERO_SLIDES_FETCHED");
    expect(res.body.data).toEqual([]);
  });

  it("GET /api/v1/storefront/categories returns active categories with product counts", async () => {
    mockGetStorefrontCategories.mockResolvedValue([]);

    const res = await request(app).get("/api/v1/storefront/categories");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.code).toBe("STOREFRONT_CATEGORIES_FETCHED");
    expect(res.body.data).toEqual([]);
  });

  it("GET /api/v1/storefront/promotional-banners returns active banners", async () => {
    mockGetActivePromotionalBanners.mockResolvedValue([]);

    const res = await request(app).get("/api/v1/storefront/promotional-banners");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.code).toBe("PROMOTIONAL_BANNERS_FETCHED");
    expect(res.body.data).toEqual([]);
  });

  it("protects admin storefront endpoints from unauthenticated requests", async () => {
    const slideRes = await request(app)
      .post("/api/v1/admin/storefront/hero-slides")
      .send({ title: "Test", desktopImage: "/img.jpg", altText: "Test" });

    const bannerRes = await request(app)
      .post("/api/v1/admin/storefront/promotional-banners")
      .send({ title: "Test", desktopImage: "/img.jpg", altText: "Test" });

    expect(slideRes.status).toBe(401);
    expect(bannerRes.status).toBe(401);
  });

  it("GET /api/v1/storefront/deals, flash-sales/active, new-arrivals, top-selling, recommended return 200", async () => {
    mockGetDealsProducts.mockResolvedValue([]);
    mockGetActiveFlashSale.mockResolvedValue(null);
    mockGetNewArrivalsProducts.mockResolvedValue([]);
    mockGetTopSellingProducts.mockResolvedValue([]);
    mockGetRecommendedProducts.mockResolvedValue([]);

    const [deals, flash, arrivals, topSelling, recommended] = await Promise.all([
      request(app).get("/api/v1/storefront/deals"),
      request(app).get("/api/v1/storefront/flash-sales/active"),
      request(app).get("/api/v1/storefront/products/new-arrivals"),
      request(app).get("/api/v1/storefront/products/top-selling"),
      request(app).get("/api/v1/storefront/products/recommended"),
    ]);

    expect(deals.status).toBe(200);
    expect(flash.status).toBe(200);
    expect(arrivals.status).toBe(200);
    expect(topSelling.status).toBe(200);
    expect(recommended.status).toBe(200);
  });

  it("POST /api/v1/storefront/analytics/events accepts valid analytics event", async () => {
    mockRecordAnalyticsEvent.mockResolvedValue(undefined);
    const res = await request(app)
      .post("/api/v1/storefront/analytics/events")
      .send({ eventType: "homepage_view" });

    expect(res.status).toBe(202);
    expect(res.body.data.accepted).toBe(true);
  });

  it("protects admin homepage draft, publish, rollback, flash-sales, campaigns, and analytics endpoints", async () => {
    const [homepageRes, publishRes, flashRes, campaignRes, analyticsRes] = await Promise.all([
      request(app).get("/api/v1/admin/homepage"),
      request(app).post("/api/v1/admin/homepage/publish").send({}),
      request(app).post("/api/v1/admin/flash-sales").send({ name: "Test" }),
      request(app).post("/api/v1/admin/campaigns").send({ name: "Test" }),
      request(app).get("/api/v1/admin/homepage/analytics"),
    ]);

    expect(homepageRes.status).toBe(401);
    expect(publishRes.status).toBe(401);
    expect(flashRes.status).toBe(401);
    expect(campaignRes.status).toBe(401);
    expect(analyticsRes.status).toBe(401);
  });
});
