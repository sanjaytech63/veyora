import { randomUUID } from "node:crypto";
import { RedisService } from "../../../database/redis";
import { logger } from "../../../config/logger";
import { env } from "../../../config/env";

type CacheNamespace = "catalog" | "storefront" | "search" | "suggestions";

const RELEASE_LOCK_LUA = `
if redis.call("get", KEYS[1]) == ARGV[1] then
  return redis.call("del", KEYS[1])
else
  return 0
end
`;

export class CatalogCacheService {
  private static readonly PREFIX = "veyora:cache:";
  private static readonly DEFAULT_TTL = 120; // 2 minutes
  private static readonly MAX_PAYLOAD_BYTES = 512 * 1024; // 512 KB
  private static readonly LOCK_TTL_MS = 5000;
  private static readonly LOCK_WAIT_MS = 120;

  private readonly inFlight = new Map<string, Promise<unknown>>();
  private readonly localVersions: Record<CacheNamespace, number> = {
    catalog: 1,
    storefront: 1,
    search: 1,
    suggestions: 1,
  };
  private stats = {
    hits: 0,
    misses: 0,
    lockContentions: 0,
    oversizedSkips: 0,
  };

  /**
   * Safe getter for Redis client
   */
  private getClient() {
    try {
      if (env.NODE_ENV === "test") return null;
      return RedisService.getClient();
    } catch {
      return null;
    }
  }

  private resolveNamespace(key: string): CacheNamespace {
    if (key.startsWith("storefront:")) return "storefront";
    if (key.startsWith("search:")) return "search";
    if (key.startsWith("suggestions:")) return "suggestions";
    return "catalog";
  }

  private async getNamespaceVersion(ns: CacheNamespace): Promise<number> {
    const client = this.getClient();
    if (!client || !RedisService.connected) {
      return this.localVersions[ns];
    }

    try {
      const raw = await client.get(`${CatalogCacheService.PREFIX}ns:${ns}:version`);
      if (!raw) return this.localVersions[ns];
      const parsed = Number(raw);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : this.localVersions[ns];
    } catch {
      return this.localVersions[ns];
    }
  }

  private async buildVersionedKey(
    key: string
  ): Promise<{ ns: CacheNamespace; version: number; fullKey: string }> {
    const ns = this.resolveNamespace(key);
    const version = await this.getNamespaceVersion(ns);
    return {
      ns,
      version,
      fullKey: `${CatalogCacheService.PREFIX}${ns}:v${version}:${key}`,
    };
  }

  public getStats() {
    return { ...this.stats };
  }

  /**
   * Retrieve cached data by key
   */
  async get<T>(key: string): Promise<T | null> {
    const client = this.getClient();
    if (!client || !RedisService.connected) return null;

    try {
      const { fullKey } = await this.buildVersionedKey(key);
      const raw = await client.get(fullKey);
      if (!raw) {
        this.stats.misses++;
        return null;
      }
      this.stats.hits++;
      return JSON.parse(raw) as T;
    } catch (err: unknown) {
      logger.debug({ err, key }, "Cache get failed gracefully");
      return null;
    }
  }

  /**
   * Cache arbitrary data with TTL (enforces 512 KB max payload limit)
   */
  async set(
    key: string,
    data: unknown,
    ttlSeconds = CatalogCacheService.DEFAULT_TTL
  ): Promise<void> {
    const client = this.getClient();
    if (!client || !RedisService.connected) return;

    try {
      const serialized = JSON.stringify(data);
      if (serialized.length > CatalogCacheService.MAX_PAYLOAD_BYTES) {
        this.stats.oversizedSkips++;
        logger.debug({ key, bytes: serialized.length }, "Skipping cache set for oversized payload");
        return;
      }
      const { fullKey } = await this.buildVersionedKey(key);
      await client.set(fullKey, serialized, "EX", ttlSeconds);
    } catch (err: unknown) {
      logger.debug({ err, key }, "Cache set failed gracefully");
    }
  }

  /**
   * Stampede-protected read-through cache helper:
   * 1. In-process singleflight coalescing
   * 2. Redis distributed lock (SET NX PX) with bounded wait + recheck
   * 3. Version verification before writing back to Redis
   */
  async getOrSet<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttlSeconds = CatalogCacheService.DEFAULT_TTL
  ): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) return cached;

    const existingInFlight = this.inFlight.get(key) as Promise<T> | undefined;
    if (existingInFlight) {
      return existingInFlight;
    }

    const promise = (async () => {
      const client = this.getClient();
      if (!client || !RedisService.connected) {
        return fetcher();
      }

      const { ns, version: versionBefore, fullKey } = await this.buildVersionedKey(key);
      const lockKey = `${fullKey}:lock`;
      const lockToken = randomUUID();

      let acquired = false;
      try {
        const res = await client.set(
          lockKey,
          lockToken,
          "PX",
          CatalogCacheService.LOCK_TTL_MS,
          "NX"
        );
        acquired = res === "OK";
      } catch {
        acquired = false;
      }

      if (!acquired) {
        this.stats.lockContentions++;
        await new Promise((r) => setTimeout(r, CatalogCacheService.LOCK_WAIT_MS));
        const afterWait = await this.get<T>(key);
        if (afterWait !== null) return afterWait;
        return fetcher();
      }

      try {
        // Recheck cache after acquiring lock
        const rechecked = await this.get<T>(key);
        if (rechecked !== null) return rechecked;

        const fresh = await fetcher();
        const versionAfter = await this.getNamespaceVersion(ns);
        if (versionAfter === versionBefore) {
          await this.set(key, fresh, ttlSeconds);
        }
        return fresh;
      } finally {
        try {
          await client.eval(RELEASE_LOCK_LUA, 1, lockKey, lockToken);
        } catch {
          // Lock expires automatically via PX
        }
      }
    })();

    this.inFlight.set(key, promise);
    try {
      return await promise;
    } finally {
      this.inFlight.delete(key);
    }
  }

  /**
   * O(1) namespace invalidation via atomic INCR (replaces blocking SCAN loops)
   */
  async invalidatePattern(pattern: string): Promise<void> {
    const ns = this.resolveNamespace(pattern);
    this.localVersions[ns] += 1;

    const client = this.getClient();
    if (!client || !RedisService.connected) return;

    try {
      await client.incr(`${CatalogCacheService.PREFIX}ns:${ns}:version`);
    } catch (err: unknown) {
      logger.debug({ err, pattern }, "Cache namespace version increment failed gracefully");
    }
  }

  /**
   * Invalidate all search, catalog, and storefront cache namespaces in O(1)
   */
  async invalidateCatalogCache(): Promise<void> {
    await Promise.all([
      this.invalidatePattern("search:*"),
      this.invalidatePattern("catalog:*"),
      this.invalidatePattern("suggestions:*"),
      this.invalidatePattern("storefront:*"),
    ]);
  }
}

export const catalogCacheService = new CatalogCacheService();
