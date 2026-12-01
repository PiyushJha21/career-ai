import assert from 'assert';
import express from 'express';
import cors from 'cors';
import http from 'http';
import { AddressInfo } from 'net';
import { createCorsOptions } from '../middleware/corsConfig';

async function withEphemeralServer(
  corsOrigin: string | undefined,
  nodeEnv: string | undefined,
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const app = express();
  app.use(cors(createCorsOptions(corsOrigin, nodeEnv)));
  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'online' });
  });

  const server = await new Promise<http.Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  try {
    const { port } = server.address() as AddressInfo;
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

async function runCorsTests() {
  console.log('================================================================');
  console.log('🛡️  Running Backend CORS Configuration Tests');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  async function test(name: string, fn: () => Promise<void>) {
    try {
      await fn();
      passed++;
      console.log(`  ✅ PASS: ${name}`);
    } catch (err: any) {
      failed++;
      console.error(`  ❌ FAIL: ${name} -> ${err.message}`);
    }
  }

  // 1. Allowed production origin (GET + OPTIONS preflight)
  await test('Production allows explicitly configured origin with credentials', async () => {
    const allowed = 'https://career-ai-frontend.onrender.com';
    await withEphemeralServer(allowed, 'production', async (baseUrl) => {
      const getRes = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: allowed },
      });
      assert.strictEqual(getRes.status, 200);
      assert.strictEqual(getRes.headers.get('access-control-allow-origin'), allowed);
      assert.strictEqual(getRes.headers.get('access-control-allow-credentials'), 'true');

      const preflightRes = await fetch(`${baseUrl}/api/health`, {
        method: 'OPTIONS',
        headers: {
          Origin: allowed,
          'Access-Control-Request-Method': 'POST',
        },
      });
      assert.strictEqual(preflightRes.headers.get('access-control-allow-origin'), allowed);
      assert.strictEqual(preflightRes.headers.get('access-control-allow-credentials'), 'true');
    });
  });

  // 2. Disallowed production origin
  await test('Production rejects origin not in allowlist', async () => {
    await withEphemeralServer('https://career-ai-frontend.onrender.com', 'production', async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://evil.example.com' },
      });
      assert.strictEqual(res.headers.get('access-control-allow-origin'), null);

      const preflightRes = await fetch(`${baseUrl}/api/health`, {
        method: 'OPTIONS',
        headers: {
          Origin: 'https://evil.example.com',
          'Access-Control-Request-Method': 'POST',
        },
      });
      assert.strictEqual(preflightRes.headers.get('access-control-allow-origin'), null);
    });
  });

  // 3. Missing production CORS_ORIGIN fails closed
  await test('Missing CORS_ORIGIN in production fails closed', async () => {
    await withEphemeralServer(undefined, 'production', async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://career-ai-frontend.onrender.com' },
      });
      assert.strictEqual(res.headers.get('access-control-allow-origin'), null);
    });
  });

  // 4. Blank/whitespace-only production CORS_ORIGIN fails closed
  await test('Blank CORS_ORIGIN in production fails closed', async () => {
    await withEphemeralServer('   ,  ', 'production', async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://career-ai-frontend.onrender.com' },
      });
      assert.strictEqual(res.headers.get('access-control-allow-origin'), null);
    });
  });

  // 5. Development localhost behavior (unset and explicit)
  await test('Development mode allows localhost when CORS_ORIGIN is unset or explicit', async () => {
    await withEphemeralServer(undefined, 'development', async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'http://localhost:3000' },
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.headers.get('access-control-allow-origin'), 'http://localhost:3000');
      assert.strictEqual(res.headers.get('access-control-allow-credentials'), 'true');
    });

    await withEphemeralServer('http://localhost:3000', 'development', async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'http://localhost:3000' },
      });
      assert.strictEqual(res.headers.get('access-control-allow-origin'), 'http://localhost:3000');
    });
  });

  // 6. Multiple comma-separated origins
  await test('Multiple comma-separated origins are allowed while unlisted origins are rejected', async () => {
    const origins = 'https://app1.example.com, https://app2.example.com';
    await withEphemeralServer(origins, 'production', async (baseUrl) => {
      const res1 = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://app1.example.com' },
      });
      assert.strictEqual(res1.headers.get('access-control-allow-origin'), 'https://app1.example.com');

      const res2 = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://app2.example.com' },
      });
      assert.strictEqual(res2.headers.get('access-control-allow-origin'), 'https://app2.example.com');

      const res3 = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://app3.example.com' },
      });
      assert.strictEqual(res3.headers.get('access-control-allow-origin'), null);
    });
  });

  // 7. Trailing slash normalization
  await test('Trailing slashes in CORS_ORIGIN are normalized to match browser Origin', async () => {
    await withEphemeralServer('https://career-ai-frontend.onrender.com///', 'production', async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://career-ai-frontend.onrender.com' },
      });
      assert.strictEqual(
        res.headers.get('access-control-allow-origin'),
        'https://career-ai-frontend.onrender.com'
      );
    });
  });

  // 8. Requests without Origin header (health checks / curl / server-to-server)
  await test('Requests without Origin header succeed even when production CORS_ORIGIN is unset', async () => {
    await withEphemeralServer(undefined, 'production', async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`);
      assert.strictEqual(res.status, 200);
      const body: any = await res.json();
      assert.strictEqual(body.status, 'online');
    });
  });

  console.log(`\n================================================================`);
  console.log(`🏁 CORS Test Results: ${passed} passed, ${failed} failed.`);
  console.log(`================================================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runCorsTests().catch((err) => {
  console.error('Fatal CORS test error:', err);
  process.exit(1);
});
