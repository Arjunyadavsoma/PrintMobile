/**
 * Cross-version test runner for the compiled pure-logic test suite.
 *
 * `node --test` supports glob arguments only on Node 21+, and directory
 * arguments behave inconsistently across versions. This helper collects
 * the compiled test files explicitly and passes them as individual
 * arguments, which works on every Node version we support (>= 18).
 */
import {spawnSync} from 'node:child_process';
import {readdirSync, statSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const testRoot = join(repoRoot, 'build-test', 'tests');

function collectTestFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...collectTestFiles(full));
    } else if (/\.test\.js$/.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

const files = collectTestFiles(testRoot);
if (files.length === 0) {
  console.error('No compiled test files found under build-test/tests. Did `tsc -p tsconfig.test.json` run?');
  process.exit(1);
}

const result = spawnSync(process.execPath, ['--test', ...files], {stdio: 'inherit'});
process.exit(result.status ?? 1);
