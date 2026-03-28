// lib/rate-limit.ts
// Simple in-memory rate limiter for login protection
// For production scale, consider Redis-based solution

interface RateLimitRecord {
    count: number;
    firstAttempt: number;
}

// Store attempts per IP
const ipAttempts = new Map<string, RateLimitRecord>();

// Configuration
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5; // Max attempts per window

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

    // First attempt or window expired
    if (!record || (now - record.firstAttempt) > WINDOW_MS) {
        ipAttempts.set(ip, { count: 1, firstAttempt: now });
        return { allowed: true, remaining: MAX_ATTEMPTS - 1 };
    }

    // Within window but under limit
    if (record.count < MAX_ATTEMPTS) {
        record.count++;
        return { allowed: true, remaining: MAX_ATTEMPTS - record.count };
    }

    // Rate limited
    const retryAfterSeconds = Math.ceil(
        (WINDOW_MS - (now - record.firstAttempt)) / 1000
    );

    return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds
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
        if (now - record.firstAttempt > WINDOW_MS) {
            ipAttempts.delete(ip);
        }
    }
}, 60 * 1000); // Cleanup every minute
