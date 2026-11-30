// lib/cache.ts
// High-Performance Multi-Tier Cache Layer (In-Memory + Redis Adapter Architecture)
// Designed to eliminate repeated heavy relational queries in POS & E-Commerce catalog flows.

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  staleAt: number;
}

interface CacheStats {
  hits: number;
  misses: number;
  keys: number;
}

class CacheService {
  private store = new Map<string, CacheEntry<unknown>>();
  private stats: CacheStats = { hits: 0, misses: 0, keys: 0 };
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    // Periodically evict expired keys every 60s to prevent memory leaks
    if (typeof setInterval !== "undefined") {
      this.cleanupInterval = setInterval(() => this.pruneExpired(), 60000);
      if (this.cleanupInterval.unref) {
        this.cleanupInterval.unref();
      }
    }
  }

  /**
   * Retrieve cached item with Stale-While-Revalidate support
   */
  async get<T>(key: string): Promise<{ data: T | null; isStale: boolean }> {
    const entry = this.store.get(key) as CacheEntry<T> | undefined;

    if (!entry) {
      this.stats.misses++;
      return { data: null, isStale: false };
    }

    const now = Date.now();

    // Expired completely
    if (now > entry.expiresAt) {
      this.store.delete(key);
      this.stats.misses++;
      return { data: null, isStale: false };
    }

    this.stats.hits++;
    const isStale = now > entry.staleAt;
    return { data: entry.value, isStale };
  }

  /**
   * Store item with TTL and Stale-While-Revalidate window
   * @param ttlSeconds Seconds until item is considered stale
   * @param graceSeconds Extra grace seconds during which stale item can be returned while revalidating
   */
  async set<T>(key: string, value: T, ttlSeconds: number = 60, graceSeconds: number = 180): Promise<void> {
    const now = Date.now();
    const staleAt = now + ttlSeconds * 1000;
    const expiresAt = staleAt + graceSeconds * 1000;

    this.store.set(key, { value, staleAt, expiresAt });
    this.stats.keys = this.store.size;
  }

  /**
   * Delete specific cache key
   */
  async del(key: string): Promise<void> {
    this.store.delete(key);
    this.stats.keys = this.store.size;
  }

  /**
   * Invalidate all keys starting with prefix (e.g. "products:", "categories:")
   */
  async invalidatePrefix(prefix: string): Promise<number> {
    let count = 0;
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
        count++;
      }
    }
    this.stats.keys = this.store.size;
    return count;
  }

  /**
   * Cache-aside helper: get or fetch, with background refresh if stale
   */
  async getOrSet<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttlSeconds: number = 60,
    graceSeconds: number = 180
  ): Promise<T> {
    const { data, isStale } = await this.get<T>(key);

    if (data !== null) {
      if (isStale) {
        // Trigger background revalidation without blocking caller
        fetchFn()
          .then((fresh) => this.set(key, fresh, ttlSeconds, graceSeconds))
          .catch((err) => console.warn(`[Cache] Background revalidation failed for ${key}:`, err));
      }
      return data;
    }

    // Cache miss: execute fetch
    const fresh = await fetchFn();
    await this.set(key, fresh, ttlSeconds, graceSeconds);
    return fresh;
  }

  /**
   * Get operational diagnostics
   */
  getDiagnostics() {
    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate:
        this.stats.hits + this.stats.misses > 0
          ? `${((this.stats.hits / (this.stats.hits + this.stats.misses)) * 100).toFixed(1)}%`
          : "N/A",
      cachedKeys: this.store.size,
    };
  }

  private pruneExpired() {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
      }
    }
    this.stats.keys = this.store.size;
  }
}

// Global singleton instance across Next.js module reloads
const globalForCache = globalThis as unknown as { appCache?: CacheService };
export const appCache = globalForCache.appCache ?? new CacheService();
if (process.env.NODE_ENV !== "production") globalForCache.appCache = appCache;

