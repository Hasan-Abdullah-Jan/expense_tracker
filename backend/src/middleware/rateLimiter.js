import { rateLimit } from 'express-rate-limit';

/**
 * Slows down scripts that flood the API. The limit is generous because a whole
 * classroom can share one public address. Counts are kept per server instance.
 */
export function createRateLimiter({ limit = 600, windowMs = 60_000 } = {}) {
  return rateLimit({
    limit,
    windowMs,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many requests. Please wait a minute and try again.' },
  });
}

export const rateLimiter = createRateLimiter();
