/**
 * Lightweight In-Memory Token Bucket Rate Limiter
 */
class RateLimiter {
  constructor(windowMs = 60000, maxRequests = 30) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
    this.hits = new Map();

    // Periodic cleanup of old IP buckets
    setInterval(() => {
      const now = Date.now();
      for (const [key, data] of this.hits.entries()) {
        if (now - data.resetTime > this.windowMs) {
          this.hits.delete(key);
        }
      }
    }, windowMs).unref();
  }

  check(ip, key = 'global') {
    const bucketKey = `${key}:${ip}`;
    const now = Date.now();
    let record = this.hits.get(bucketKey);

    if (!record || now > record.resetTime) {
      record = { count: 1, resetTime: now + this.windowMs };
      this.hits.set(bucketKey, record);
      return { allowed: true, remaining: this.maxRequests - 1 };
    }

    record.count++;
    if (record.count > this.maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        retryAfter: Math.ceil((record.resetTime - now) / 1000)
      };
    }

    return { allowed: true, remaining: this.maxRequests - record.count };
  }
}

// 10 login attempts per 5 minutes
const loginLimiter = new RateLimiter(5 * 60 * 1000, 10);
// 40 hold attempts per minute
const holdLimiter = new RateLimiter(60 * 1000, 40);

module.exports = {
  loginLimiter,
  holdLimiter
};
