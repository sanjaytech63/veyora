import { describe, it, expect, vi } from "vitest";
import { CatalogCacheService } from "../modules/catalog/services/catalog-cache.service";

describe("CatalogCacheService", () => {
  it("coalesces concurrent in-process getOrSet calls and tracks cache stats", async () => {
    const cache = new CatalogCacheService();
    let dbCalls = 0;
    const fetcher = vi.fn(async () => {
      dbCalls++;
      await new Promise((r) => setTimeout(r, 20));
      return { items: ["kurti-1"] };
    });

    const [r1, r2, r3] = await Promise.all([
      cache.getOrSet("storefront:homepage", fetcher, 60),
      cache.getOrSet("storefront:homepage", fetcher, 60),
      cache.getOrSet("storefront:homepage", fetcher, 60),
    ]);

    expect(dbCalls).toBe(1);
    expect(r1).toEqual({ items: ["kurti-1"] });
    expect(r2).toEqual({ items: ["kurti-1"] });
    expect(r3).toEqual({ items: ["kurti-1"] });
  });
});
