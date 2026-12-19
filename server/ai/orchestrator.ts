/**
 * Per-(key, model) cooldown pool with short exponential backoff and jitter.
 * Replaces the old 90s–45min global lockout that triggered premature
 * "AI service temporarily busy" banners across all users.
 */
export interface CooldownEntry {
  until: number;
  failures: number;
}

export class KeyCooldownPool {
  private readonly cooldowns = new Map<string, CooldownEntry>();
  private readonly baseCooldownMs: number;
  private readonly maxCooldownMs: number;
  private readonly nowFn: () => number;

  constructor(options?: {
    baseCooldownMs?: number;
    maxCooldownMs?: number;
    nowFn?: () => number;
  }) {
    this.baseCooldownMs = options?.baseCooldownMs ?? 8_000;
    this.maxCooldownMs = options?.maxCooldownMs ?? 30_000;
    this.nowFn = options?.nowFn ?? (() => Date.now());
  }

  private slotKey(keyId: string, model: string): string {
    return `${keyId}::${model}`;
  }

  public isAvailable(keyId: string, model: string): boolean {
    const entry = this.cooldowns.get(this.slotKey(keyId, model));
    if (!entry) return true;
    return this.nowFn() >= entry.until;
  }

  public markSuccess(keyId: string, model: string): void {
    this.cooldowns.delete(this.slotKey(keyId, model));
  }

  /**
   * Short per-slot cooldown on rate limits (429). Never locks out other models
   * or healthy keys, and caps TTS/text recovery well under a minute.
   */
  public markRateLimited(keyId: string, model: string, retryAfterMs?: number): number {
    const k = this.slotKey(keyId, model);
    const prev = this.cooldowns.get(k);
    const failures = (prev?.failures ?? 0) + 1;
    const expDelay = Math.min(
      this.maxCooldownMs,
      this.baseCooldownMs * Math.pow(1.8, failures - 1),
    );
    const jitter = Math.floor(Math.random() * 750);
    const delay =
      typeof retryAfterMs === 'number' && retryAfterMs > 0
        ? Math.min(this.maxCooldownMs, retryAfterMs)
        : Math.min(this.maxCooldownMs, expDelay + jitter);
    this.cooldowns.set(k, {
      until: this.nowFn() + delay,
      failures,
    });
    return delay;
  }

  /**
   * Short cooldown for transient server errors (500/503/timeout).
   */
  public markTransientError(keyId: string, model: string): number {
    const k = this.slotKey(keyId, model);
    const prev = this.cooldowns.get(k);
    const failures = (prev?.failures ?? 0) + 1;
    const delay = Math.min(12_000, 3_000 * failures);
    this.cooldowns.set(k, {
      until: this.nowFn() + delay,
      failures,
    });
    return delay;
  }

  public getStatusSummary(): { activeCooldowns: number } {
    const now = this.nowFn();
    let active = 0;
    for (const [k, v] of this.cooldowns.entries()) {
      if (v.until > now) active++;
      else this.cooldowns.delete(k);
    }
    return { activeCooldowns: active };
  }
}

export function classifyUpstreamError(error: unknown): {
  status: number;
  kind: 'rate_limit' | 'auth' | 'not_found' | 'bad_request' | 'timeout' | 'server' | 'unknown';
  message: string;
} {
  const err = error as { status?: number; code?: number; message?: string; name?: string } | null;
  const rawMessage = typeof err?.message === 'string' ? err.message : String(error ?? 'Unknown error');
  const status = typeof err?.status === 'number' ? err.status : typeof err?.code === 'number' ? err.code : 500;
  const lower = rawMessage.toLowerCase();

  if (err?.name === 'AbortError' || lower.includes('timeout') || lower.includes('timed out')) {
    return { status: 504, kind: 'timeout', message: rawMessage };
  }
  if (status === 429 || lower.includes('resource_exhausted') || lower.includes('quota') || lower.includes('rate limit')) {
    return { status: 429, kind: 'rate_limit', message: rawMessage };
  }
  if (status === 401 || status === 403 || lower.includes('api_key_invalid') || lower.includes('permission_denied')) {
    return { status: status === 401 ? 401 : 403, kind: 'auth', message: rawMessage };
  }
  if (status === 404 || lower.includes('not_found')) {
    return { status: 404, kind: 'not_found', message: rawMessage };
  }
  if (status === 400 || lower.includes('invalid_argument')) {
    return { status: 400, kind: 'bad_request', message: rawMessage };
  }
  if (status >= 500) {
    return { status, kind: 'server', message: rawMessage };
  }
  return { status: 500, kind: 'unknown', message: rawMessage };
}

/**
 * Simple bounded LRU cache for lessons and audio clips to eliminate duplicate
 * API calls for popular questions.
 */
export class BoundedLruCache<T> {
  private readonly map = new Map<string, { value: T; expiresAt: number }>();
  private readonly maxSize: number;
  private readonly ttlMs: number;

  constructor(maxSize = 40, ttlMs = 1000 * 60 * 30) {
    this.maxSize = maxSize;
    this.ttlMs = ttlMs;
  }

  public get(key: string): T | null {
    const entry = this.map.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.map.delete(key);
      return null;
    }
    // Refresh recency
    this.map.delete(key);
    this.map.set(key, entry);
    return entry.value;
  }

  public set(key: string, value: T): void {
    if (this.map.has(key)) this.map.delete(key);
    while (this.map.size >= this.maxSize) {
      const oldest = this.map.keys().next().value;
      if (oldest === undefined) break;
      this.map.delete(oldest);
    }
    this.map.set(key, {
      value,
      expiresAt: Date.now() + this.ttlMs,
    });
  }

  public size(): number {
    return this.map.size;
  }
}

export function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label = 'AI request'): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const err = new Error(`${label} timed out after ${timeoutMs}ms`);
      err.name = 'AbortError';
      reject(err);
    }, timeoutMs);
    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}
