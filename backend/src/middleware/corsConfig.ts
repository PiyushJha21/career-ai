import { CorsOptions } from 'cors';

/**
 * Parses comma-separated CORS origins, trimming whitespace and trailing slashes.
 * In production, an unset or blank CORS_ORIGIN fails closed (empty allowlist).
 * Outside production, an unset CORS_ORIGIN defaults to ['*'] for local development.
 */
export function parseAllowedOrigins(corsOrigin?: string, nodeEnv?: string): string[] {
  if (corsOrigin !== undefined) {
    const parsed = corsOrigin
      .split(',')
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean);
    if (parsed.length > 0) {
      return parsed;
    }
    return nodeEnv === 'production' ? [] : ['*'];
  }

  return nodeEnv === 'production' ? [] : ['*'];
}

/**
 * Builds Express CORS options enforcing the configured origin allowlist with credentials.
 */
export function createCorsOptions(corsOrigin?: string, nodeEnv?: string): CorsOptions {
  const allowedOrigins = parseAllowedOrigins(corsOrigin, nodeEnv);

  return {
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, server-to-server) or matching allowed origins
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(null, false); // Reject origins not in the allowlist
      }
    },
    credentials: true,
  };
}
