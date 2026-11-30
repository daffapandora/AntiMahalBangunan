// lib/rate-limit.ts
// Simple in-memory rate limiter for login protection
// For production scale, consider Redis-based solution

interface RateLimitRecord {
    failedAttempts: number;
    firstAttempt: number;
    lockoutUntil?: number;
    lockoutCount: number;
}

// Store attempts per IP
const ipAttempts = new Map<string, RateLimitRecord>();

// Configuration
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 3; // Max failed attempts before lockout
const LOCKOUT_STEPS_MS = [2 * 60 * 1000, 5 * 60 * 1000, 10 * 60 * 1000];

/**
 * Check if an IP is allowed to make a request
 * @param ip - Client IP address
 * @returns Object with allowed status and optional retry time
 */
export function checkRateLimit(ip: string): {
    allowed: boolean;
    remaining: number;
    retryAfterSeconds?: number;
} {
    const now = Date.now();
    const record = ipAttempts.get(ip);

    if (!record) {
        ipAttempts.set(ip, {
            failedAttempts: 0,
            firstAttempt: now,
            lockoutCount: 0,
        });
        return { allowed: true, remaining: MAX_ATTEMPTS };
    }

    if (record.lockoutUntil && now < record.lockoutUntil) {
        return {
            allowed: false,
            remaining: 0,
            retryAfterSeconds: Math.ceil((record.lockoutUntil - now) / 1000),
        };
    }

    if ((now - record.firstAttempt) > WINDOW_MS) {
        record.firstAttempt = now;
        record.failedAttempts = 0;
    }

    return {
        allowed: true,
        remaining: Math.max(0, MAX_ATTEMPTS - record.failedAttempts),
    };
}

export function recordFailedAttempt(ip: string): {
    locked: boolean;
    remaining: number;
    retryAfterSeconds?: number;
} {
    const now = Date.now();
    const record = ipAttempts.get(ip) || {
        failedAttempts: 0,
        firstAttempt: now,
        lockoutCount: 0,
    };

    if ((now - record.firstAttempt) > WINDOW_MS) {
        record.firstAttempt = now;
        record.failedAttempts = 0;
    }

    record.failedAttempts += 1;

    if (record.failedAttempts >= MAX_ATTEMPTS) {
        const lockoutIndex = Math.min(record.lockoutCount, LOCKOUT_STEPS_MS.length - 1);
        const lockoutMs = LOCKOUT_STEPS_MS[lockoutIndex];
        record.lockoutUntil = now + lockoutMs;
        record.lockoutCount += 1;
        record.failedAttempts = 0;
        ipAttempts.set(ip, record);
        return {
            locked: true,
            remaining: 0,
            retryAfterSeconds: Math.ceil(lockoutMs / 1000),
        };
    }

    ipAttempts.set(ip, record);
    return {
        locked: false,
        remaining: Math.max(0, MAX_ATTEMPTS - record.failedAttempts),
    };
}

/**
 * Reset rate limit for an IP (call on successful login)
 * @param ip - Client IP address
 */
export function resetRateLimit(ip: string): void {
    ipAttempts.delete(ip);
}

/**
 * Get client IP from request headers
 * Works with proxies (Vercel, Cloudflare, etc.)
 */
export function getClientIp(headers: Headers): string {
    // Check common proxy headers
    const forwarded = headers.get('x-forwarded-for');
    if (forwarded) {
        return forwarded.split(',')[0].trim();
    }

    const realIp = headers.get('x-real-ip');
    if (realIp) {
        return realIp;
    }

    // Cloudflare
    const cfIp = headers.get('cf-connecting-ip');
    if (cfIp) {
        return cfIp;
    }

    // Fallback
    return 'unknown';
}

// Cleanup old entries periodically (prevent memory leak)
setInterval(() => {
    const now = Date.now();
    for (const [ip, record] of ipAttempts.entries()) {
        const isExpiredWindow = now - record.firstAttempt > WINDOW_MS;
        const isNotLocked = !record.lockoutUntil || now >= record.lockoutUntil;
        if (isExpiredWindow && isNotLocked) {
            ipAttempts.delete(ip);
        }
    }
}, 60 * 1000); // Cleanup every minute
