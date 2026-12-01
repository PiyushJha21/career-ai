import { db } from '../db/database';
import {
  updateRateLimitFromHeaders,
  getRateLimitStatus,
  formatRateLimitResetMessage,
  isCurrentlyRateLimited,
  getGitHubHeaders,
  setRateLimitStateForTesting,
  resetRateLimitStateForTesting,
  GitHubRateLimitError,
} from '../ai/githubRateLimiter';
import {
  analyzeGitHubProfile,
  getCachedProfile,
  persistGitHubAnalysis,
} from '../ai/githubAnalyzer';
import crypto from 'crypto';

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, testName: string, details?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ PASS: ${testName}`);
  } else {
    console.error(`  ❌ FAIL: ${testName}${details ? ` -> ${details}` : ''}`);
    throw new Error(`Test assertion failed: ${testName}`);
  }
}

export async function runGitHubRateLimitTestSuite() {
  console.log('========================================================================================');
  console.log('🧪 RUNNING GITHUB API RATE-LIMIT HANDLING & CACHE FALLBACK SUITE');
  console.log('========================================================================================\n');

  // Create isolated test user
  const testUserId = crypto.randomUUID();
  const testEmail = `test.ratelimit.${Date.now()}@example.com`;
  db.prepare(`
    INSERT INTO users (id, name, email, password_hash)
    VALUES (?, ?, ?, 'test_password_hash')
  `).run(testUserId, 'RateLimit Test User', testEmail);

  try {
    // -------------------------------------------------------------------------------------------------
    // 1. Header Parsing (X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After)
    // -------------------------------------------------------------------------------------------------
    console.log('--- 1. Rate-Limit Header Parsing & State Tracking ---');

    resetRateLimitStateForTesting();

    const futureResetSec = Math.floor((Date.now() + 15 * 60 * 1000) / 1000);
    const mockHeaders = {
      'x-ratelimit-limit': '60',
      'x-ratelimit-remaining': '0',
      'x-ratelimit-reset': String(futureResetSec),
      'retry-after': '900',
    };

    const parsedState = updateRateLimitFromHeaders(mockHeaders, 403);

    assert(parsedState.isRateLimited === true, 'Rate limit detected from HTTP 403 & remaining = 0');
    assert(parsedState.remaining === 0, 'Remaining quota parsed as 0');
    assert(parsedState.limit === 60, 'Rate limit total parsed as 60');
    assert(parsedState.retryAfterSeconds === 900, 'Retry-After parsed as 900 seconds');
    assert(parsedState.resetTimeMs >= Date.now() + 890 * 1000, 'Reset timestamp computed accurately from headers');
    assert(isCurrentlyRateLimited() === true, 'isCurrentlyRateLimited returns true during cooldown');

    // -------------------------------------------------------------------------------------------------
    // 2. Reset-Time Human-Readable Messaging
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 2. Reset-Time Messaging & Countdown Formatting ---');

    const resetMsg = formatRateLimitResetMessage(Date.now() + 12 * 60 * 1000 + 30 * 1000);

    assert(resetMsg.minutesRemaining === 13, `Minutes remaining correctly calculated (Expected 13, got ${resetMsg.minutesRemaining})`);
    assert(resetMsg.message.includes('13 minutes'), 'Formatted message includes minutes countdown');
    assert(resetMsg.message.includes('at '), 'Formatted message includes local reset time');
    assert(
      resetMsg.message.includes('60 req/hr') || resetMsg.message.includes('GITHUB_TOKEN'),
      'Message includes clear explanation of unauthenticated quota vs token quota'
    );

    // Short duration (seconds)
    const shortResetMsg = formatRateLimitResetMessage(Date.now() + 45 * 1000);
    assert(shortResetMsg.secondsRemaining <= 45 && shortResetMsg.secondsRemaining > 0, 'Seconds remaining calculated for short durations');

    // -------------------------------------------------------------------------------------------------
    // 3. Authenticated vs Unauthenticated Headers
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 3. Authenticated vs Unauthenticated Request Headers ---');

    const originalToken = process.env.GITHUB_TOKEN;

    // Unauthenticated test
    delete process.env.GITHUB_TOKEN;
    const unauthHeaders = getGitHubHeaders();
    assert(!('Authorization' in unauthHeaders), 'Authorization header absent when GITHUB_TOKEN is not configured');
    assert(unauthHeaders['User-Agent'] === 'AICareerIntelligence/1.0', 'User-Agent header present');

    // Authenticated test
    process.env.GITHUB_TOKEN = 'ghp_test_secret_token_12345';
    const authHeaders = getGitHubHeaders();
    assert(authHeaders['Authorization'] === 'Bearer ghp_test_secret_token_12345', 'Bearer token applied when GITHUB_TOKEN is set');

    // Restore env
    if (originalToken) {
      process.env.GITHUB_TOKEN = originalToken;
    } else {
      delete process.env.GITHUB_TOKEN;
    }

    // -------------------------------------------------------------------------------------------------
    // 4. Cached Fallback in SQLite When Rate-Limited
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 4. Cached Fallback in SQLite When Rate-Limited ---');

    // First seed SQLite cache with valid evidence for this user
    await persistGitHubAnalysis(
      testUserId,
      {
        username: 'octocat',
        avatarUrl: 'https://avatars.githubusercontent.com/u/583231',
        profileUrl: 'https://github.com/octocat',
        totalRepos: 8,
        totalStars: 120,
        topLanguages: { JavaScript: 60, TypeScript: 40 },
        dataSource: 'Live GitHub REST API v3',
      },
      [
        { skillName: 'JavaScript', evidence: 'Primary language across 5 repos', confidence: 0.90 },
        { skillName: 'TypeScript', evidence: 'Production types in 3 repos', confidence: 0.85 },
      ]
    );

    const verifiedInDb = await getCachedProfile(testUserId, 'octocat');
    assert(!!verifiedInDb, 'Cached profile found in SQLite');
    assert(verifiedInDb?.evidences.length === 2, '2 evidences cached in SQLite');

    // Force active rate-limited state
    setRateLimitStateForTesting({
      isRateLimited: true,
      resetTimeMs: Date.now() + 25 * 60 * 1000,
      remaining: 0,
      limit: 60,
    });

    // Attempt analysis while rate-limited: MUST NOT crash, MUST return cached data!
    let rateLimitAnalysisResult: any = null;
    let rateLimitError: any = null;

    try {
      rateLimitAnalysisResult = await analyzeGitHubProfile(testUserId, 'octocat');
    } catch (err: any) {
      rateLimitError = err;
    }

    assert(rateLimitError === null, 'analyzeGitHubProfile does NOT throw when cached fallback is available');
    assert(rateLimitAnalysisResult?.isCached === true, 'Returned result is explicitly marked isCached: true');
    assert(rateLimitAnalysisResult?.isLive === false, 'Returned result is explicitly marked isLive: false (not treated as fresh)');
    assert(rateLimitAnalysisResult?.isRateLimited === true, 'Returned result is marked isRateLimited: true');
    assert(
      rateLimitAnalysisResult?.notice?.includes('rate limit'),
      'Notice informs user of active rate limit and reset time'
    );
    assert(rateLimitAnalysisResult?.evidences.length === 2, 'All cached evidence records returned intact');

    // -------------------------------------------------------------------------------------------------
    // 5. Rate-Limit Exception When NO Cache Exists
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 5. Clean Rate-Limit Error When NO Cache Exists ---');

    // New user with no cache
    const uncachedUserId = crypto.randomUUID();
    let uncachedError: any = null;

    try {
      await analyzeGitHubProfile(uncachedUserId, 'nonexistent_user_xyz');
    } catch (err: any) {
      uncachedError = err;
    }

    assert(uncachedError instanceof GitHubRateLimitError, 'Throws GitHubRateLimitError when no cache exists');
    assert(uncachedError?.statusCode === 429, 'Status code is 429');
    assert(uncachedError?.resetTimeMs > Date.now(), 'resetTimeMs provided in error object');
    assert(uncachedError?.minutesRemaining > 0, 'minutesRemaining provided in error object');

    // -------------------------------------------------------------------------------------------------
    // 6. Stop Outgoing Requests During Rate Limit Cooldown
    // -------------------------------------------------------------------------------------------------
    console.log('\n--- 6. Cooldown Guardrail (No Outgoing Calls During Cooldown) ---');

    assert(isCurrentlyRateLimited() === true, 'Cooldown guardrail is active');
    // Fast simulated expiry
    setRateLimitStateForTesting({
      resetTimeMs: Date.now() - 1000, // Expired
    });
    assert(isCurrentlyRateLimited() === false, 'Cooldown automatically expires once reset time has elapsed');

    console.log('\n========================================================================================');
    console.log(`🎉 ALL ${passedTests}/${totalTests} GITHUB RATE-LIMIT & CACHE TESTS PASSED!`);
    console.log('========================================================================================\n');
  } finally {
    // Cleanup test user and data
    resetRateLimitStateForTesting();
    db.prepare('DELETE FROM github_evidences WHERE github_profile_id IN (SELECT id FROM github_profiles WHERE user_id = ?)').run(testUserId);
    db.prepare('DELETE FROM github_profiles WHERE user_id = ?').run(testUserId);
    db.prepare('DELETE FROM user_skills WHERE user_id = ?').run(testUserId);
    db.prepare('DELETE FROM users WHERE id = ?').run(testUserId);
  }
}

if (require.main === module) {
  runGitHubRateLimitTestSuite().catch((err) => {
    console.error('Test execution failed:', err);
    process.exit(1);
  });
}
