/**
 * Live-backend E2E runner (Phase 15).
 *
 * Runs ONLY the live tier, SERIALLY: the files share one SaaS instance, and
 * parallel logins trip the auth rate limiter (429) by design. Each file's
 * warm-up test compiles the next-dev routes it needs.
 *
 * Usage:
 *   LIVE_SAAS_BASE_URL=http://localhost:3000 npm run test:live
 * Bring-up (see docs/phase-15/05-customer-e2e.md): local PostgreSQL +
 *   seeded SaaS dev server + the two seed fixes (ownerUserId, paymentProvider).
 */
import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import {join} from 'node:path';

const base = process.env.LIVE_SAAS_BASE_URL;
if (!base) {
  console.error('LIVE_SAAS_BASE_URL is not set — nothing to run.');
  process.exit(1);
}

const dir = 'build-test/tests/live';
const files = readdirSync(dir)
  .filter(f => /\.live\.test\.js$/.test(f))
  .sort()
  .map(f => join(dir, f));

if (files.length === 0) {
  console.error('No compiled live tests found — run `npx tsc -p tsconfig.test.json` first.');
  process.exit(1);
}

const result = spawnSync(
  process.execPath,
  ['--test', '--test-concurrency=1', ...files],
  {stdio: 'inherit', env: {...process.env}},
);
process.exit(result.status ?? 1);
