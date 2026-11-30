export interface RateLimitState {
  limit: number;
  remaining: number;
  resetTimeMs: number; // Unix epoch timestamp in milliseconds
  retryAfterSeconds?: number;
  isRateLimited: boolean;
  authenticated: boolean;
}

export class GitHubRateLimitError extends Error {
  resetTimeMs: number;
  minutesRemaining: number;
  statusCode: number;

  constructor(message: string, resetTimeMs: number, minutesRemaining: number, statusCode: number = 429) {
    super(message);
    this.name = 'GitHubRateLimitError';
    this.resetTimeMs = resetTimeMs;
    this.minutesRemaining = minutesRemaining;
    this.statusCode = statusCode;
  }
}

// In-memory rate limit tracking state
let currentRateLimitState: RateLimitState = {
  limit: process.env.GITHUB_TOKEN?.trim() ? 5000 : 60,
  remaining: process.env.GITHUB_TOKEN?.trim() ? 5000 : 60,
  resetTimeMs: 0,
  isRateLimited: false,
  authenticated: Boolean(process.env.GITHUB_TOKEN?.trim()),
};

/**
 * Returns GitHub API headers, including optional Bearer token if GITHUB_TOKEN is set.
 * Never exposes the token string to the client.
 */
export function getGitHubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'User-Agent': 'AICareerIntelligence/1.0',
    Accept: 'application/vnd.github.v3+json',
  };

  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
}

/**
 * Reads X-RateLimit-Remaining, X-RateLimit-Reset, and Retry-After headers from a GitHub API response
 * and updates the internal rate-limit tracker.
 */
export function updateRateLimitFromHeaders(
  headers: Headers | Record<string, string | null | undefined>,
  status: number
): RateLimitState {
  const getHeader = (name: string): string | null => {
    if (typeof (headers as any).get === 'function') {
      return (headers as Headers).get(name);
    }
    const record = headers as Record<string, string | null | undefined>;
    return record[name] || record[name.toLowerCase()] || null;
  };

  const limitStr = getHeader('x-ratelimit-limit');
  const remainingStr = getHeader('x-ratelimit-remaining');
  const resetStr = getHeader('x-ratelimit-reset');
  const retryAfterStr = getHeader('retry-after');

  const defaultLimit = process.env.GITHUB_TOKEN?.trim() ? 5000 : 60;
  const limit = limitStr ? parseInt(limitStr, 10) : defaultLimit;
  const remaining = remainingStr !== null ? parseInt(remainingStr, 10) : 0;

  let resetTimeMs = resetStr ? parseInt(resetStr, 10) * 1000 : Date.now() + 60 * 60 * 1000;
  let retryAfterSeconds: number | undefined;

  if (retryAfterStr) {
    const parsedRetry = parseInt(retryAfterStr, 10);
    if (!isNaN(parsedRetry)) {
      retryAfterSeconds = parsedRetry;
      resetTimeMs = Math.max(resetTimeMs, Date.now() + retryAfterSeconds * 1000);
    }
  }

  const isRateLimited = status === 403 || status === 429 || (remainingStr !== null && remaining === 0);

  currentRateLimitState = {
    limit,
    remaining,
    resetTimeMs,
    retryAfterSeconds,
    isRateLimited,
    authenticated: Boolean(process.env.GITHUB_TOKEN?.trim()),
  };

  return { ...currentRateLimitState };
}

/**
 * Formats the reset time into a user-friendly message with human-readable countdown.
 */
export function formatRateLimitResetMessage(resetTimeMs: number): {
  message: string;
  minutesRemaining: number;
  secondsRemaining: number;
  resetTimeString: string;
} {
  const now = Date.now();
  const diffMs = Math.max(0, resetTimeMs - now);
  const secondsRemaining = Math.ceil(diffMs / 1000);
  const minutesRemaining = Math.max(1, Math.ceil(secondsRemaining / 60));

  const resetDate = new Date(resetTimeMs);
  const resetTimeString = resetDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const timeLabel =
    minutesRemaining > 1 ? `${minutesRemaining} minutes` : `${secondsRemaining} seconds`;

  const authNotice = !process.env.GITHUB_TOKEN?.trim()
    ? ' (Unauthenticated limit: 60 req/hr. Set GITHUB_TOKEN in backend environment to increase quota to 5,000 req/hr).'
    : '';

  const message = `GitHub API rate limit exceeded. You can try again in ${timeLabel} (at ${resetTimeString})${authNotice}`;

  return {
    message,
    minutesRemaining,
    secondsRemaining,
    resetTimeString,
  };
}

/**
 * Checks whether the service is currently within an active GitHub API rate-limited window.
 */
export function isCurrentlyRateLimited(): boolean {
  if (!currentRateLimitState.isRateLimited) {
    return false;
  }
  // Check if reset time has elapsed
  if (Date.now() >= currentRateLimitState.resetTimeMs) {
    currentRateLimitState.isRateLimited = false;
    currentRateLimitState.remaining = currentRateLimitState.limit;
    return false;
  }
  return true;
}

/**
 * Returns current rate-limit tracking status.
 */
export function getRateLimitStatus(): RateLimitState {
  // If active window expired, auto-clear
  if (currentRateLimitState.isRateLimited && Date.now() >= currentRateLimitState.resetTimeMs) {
    currentRateLimitState.isRateLimited = false;
    currentRateLimitState.remaining = currentRateLimitState.limit;
  }
  return { ...currentRateLimitState };
}

/**
 * Test helper to simulate rate-limit state in unit tests.
 */
export function setRateLimitStateForTesting(state: Partial<RateLimitState>): void {
  currentRateLimitState = {
    ...currentRateLimitState,
    ...state,
  };
}

/**
 * Test helper to reset rate-limit state.
 */
export function resetRateLimitStateForTesting(): void {
  currentRateLimitState = {
    limit: process.env.GITHUB_TOKEN?.trim() ? 5000 : 60,
    remaining: process.env.GITHUB_TOKEN?.trim() ? 5000 : 60,
    resetTimeMs: 0,
    isRateLimited: false,
    authenticated: Boolean(process.env.GITHUB_TOKEN?.trim()),
  };
}
