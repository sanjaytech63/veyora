# Veyora Dynamic Homepage & Merchandising Engine Architecture

## 1. Overview

Veyora's storefront homepage is 100% backend-driven through `StorefrontService` and `MerchandisingService`. Authorized Admin users manage section order, visibility, scheduling, Flash Sales, Marketing Campaigns, and Announcement Bars from `/storefront` in `apps/admin` using a **Draft -> Publish -> Version History -> Rollback** workflow without requiring code changes or frontend redeployment.

## 2. Section Registry (`HomepageSectionType`)

Defined in `packages/types/src/storefront.ts` and validated by `packages/validators/src/storefront/storefront.schema.ts`:

| Type                   | Purpose                                                | Web Component              |
| ---------------------- | ------------------------------------------------------ | -------------------------- |
| `hero`                 | Main campaign hero carousel                            | `HeroCarousel`             |
| `categories`           | Shop by category discovery                             | `CategoryCarousel`         |
| `featured-collections` | Seasonal / curated collections grid                    | `StorefrontHomepageClient` |
| `featured-brands`      | Featured ateliers / brands strip                       | `StorefrontHomepageClient` |
| `flash-sale`           | Time-bound flash sale with live countdown              | `FlashSaleSection`         |
| `deals`                | Active discounted products                             | `ProductCarouselSection`   |
| `new-arrivals`         | Newly published active products                        | `ProductCarouselSection`   |
| `top-selling`          | Order-volume ranked best sellers (7d/30d/90d/all-time) | `ProductCarouselSection`   |
| `recommended-products` | User/contextual rule-based recommendations             | `ProductCarouselSection`   |
| `recently-viewed`      | Privacy-isolated customer/guest history                | `RecentlyViewedSection`    |
| `promotional-banner`   | Mid-page promo banners + trust benefits                | `PromoBannerSection`       |
| `products`             | Custom configurable product carousel                   | `ProductCarouselSection`   |
| `announcement-bar`     | Top promotional announcement bar                       | `StorefrontHomepageClient` |
| `trust-benefits`       | Value proposition strip                                | `PromoBannerSection`       |

## 3. Database Models (`apps/api/src/modules/storefront/models/`)

- `HomepageConfig`: Stores both live (`sections`, `trustBenefits`, `announcement`) and isolated draft (`draftSections`, `draftTrustBenefits`, `draftAnnouncement`) configurations, plus `publishedVersion`, `publishedAt`, and `publishedBy`.
- `HomepageVersion`: Immutable snapshots created on each publish or rollback (`homepageKey`, `version` unique index).
- `FlashSale`: Time-windowed flash sale campaigns (`startsAt`, `endsAt`, `status`, `products[]` with `saleType`, `saleValue`, `maxQuantityPerCustomer`, `campaignStockLimit`).
- `Campaign`: Marketing campaigns (`startsAt`, `endsAt`, `status`, `productIds`, `categoryIds`, `discount`).
- `RecentlyViewed`: Per-user `userId` unique history capped at 20 items.
- `HomepageAnalyticsEvent`: `homepage_view`, `section_impression`, `product_click`, `banner_click`, `add_to_cart`, `purchase` events with a 90-day TTL index.

## 4. Public & Admin APIs

### Public Storefront APIs

- `GET /api/v1/storefront/homepage`: Single Redis-cached composition payload.
- `GET /api/v1/storefront/deals`
- `GET /api/v1/storefront/flash-sales/active` & `GET /api/v1/storefront/flash-sales/:slug`
- `GET /api/v1/storefront/products/new-arrivals`
- `GET /api/v1/storefront/products/top-selling`
- `GET /api/v1/storefront/products/recommended` (uses `optionalAuth` — never trusts client `userId`)
- `GET /api/v1/storefront/products/recently-viewed` & `POST /api/v1/storefront/products/recently-viewed`
- `POST /api/v1/storefront/analytics/events`

### Admin Merchandising APIs (RBAC Protected)

- `GET /api/v1/admin/homepage`
- `PUT /api/v1/admin/homepage/draft`
- `POST /api/v1/admin/homepage/publish` (creates version snapshot, invalidates `storefront:*` Redis cache, writes audit log)
- `POST /api/v1/admin/homepage/rollback/:versionId` (restores snapshot, invalidates cache, writes audit log)
- `GET /api/v1/admin/homepage/analytics?windowDays=7|30|90`
- `GET / POST / PATCH / DELETE /api/v1/admin/flash-sales` (+ `POST /:id/activate`, `POST /:id/pause`)
- `GET / POST / PATCH /api/v1/admin/campaigns` (+ `POST /:id/publish`, `POST /:id/pause`, `POST /:id/archive`)

## 5. Ranking, Recommendation Fallbacks & Caching

- **Top Selling**: Aggregates confirmed/processing/shipped/delivered `Order` items within `rankingWindowDays` (7/30/90/0) and caches results in Redis (`storefront:top-selling:<windowDays>`, 300s TTL) to avoid running `$unwind` aggregations on every homepage request.
- **Recommendations (Rule-Based)**:
  1. Authenticated signals (`RecentlyViewed`, `Wishlist`, last 3 `Order` categories, excluding already-purchased items).
  2. Contextual `categoryId` / `productId` fallback.
  3. Top-selling active in-stock fallback.
- **Cache Invalidation**: Publishing, rolling back, or mutating Hero Slides, Banners, Flash Sales, or Campaigns clears `storefront:*` keys in Redis via `catalogCacheService.invalidatePattern("storefront:*")`.
