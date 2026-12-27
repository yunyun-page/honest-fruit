import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const astroBin = path.join(rootDir, 'node_modules/astro/bin/astro.mjs');
const distDir = path.join(rootDir, 'dist');
const chunksDir = path.join(distDir, 'server/chunks');
const stampFile = path.join(distDir, '.test-build-ppid');
const lockDir = path.join(os.tmpdir(), 'honest-fruit-astro-test-build.lock');

const sleepBuffer = new Int32Array(new SharedArrayBuffer(4));

function sleepMs(ms: number): void {
  Atomics.wait(sleepBuffer, 0, 0, ms);
}

function acquireLock(timeoutMs = 180_000): void {
  const deadline = Date.now() + timeoutMs;
  while (true) {
    try {
      mkdirSync(lockDir);
      return;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
        throw error;
      }
      // Remove stale lock if an earlier process crashed.
      try {
        const ageMs = Date.now() - statSync(lockDir).mtimeMs;
        if (ageMs > timeoutMs) {
          rmSync(lockDir, { recursive: true, force: true });
          continue;
        }
      } catch {
        // Lock was released concurrently; retry immediately.
        continue;
      }
      if (Date.now() >= deadline) {
        throw new Error(`Timed out waiting for Astro test build lock at ${lockDir}`);
      }
      sleepMs(100);
    }
  }
}

function releaseLock(): void {
  rmSync(lockDir, { recursive: true, force: true });
}

/**
 * Serializes `astro build` across parallel `node:test` worker processes so
 * concurrent builds never collide on `.wrangler` SQLite state or `dist/`.
 * Within the same test runner invocation (`process.ppid`), reuses the fresh
 * production build once produced.
 */
export function withProductionBuild<T>(fn: () => T): T {
  const entryFile = path.join(distDir, 'server/entry.mjs');
  if (
    process.env.HONEST_FRUIT_REUSE_DIST === '1'
    && existsSync(entryFile)
    && existsSync(chunksDir)
  ) {
    return fn();
  }

  acquireLock();
  try {
    const expectedStamp = String(process.ppid);
    const hasFreshBuild =
      existsSync(chunksDir) &&
      existsSync(stampFile) &&
      readFileSync(stampFile, 'utf8').trim() === expectedStamp;

    if (!hasFreshBuild) {
      execFileSync(process.execPath, [astroBin, 'build'], {
        cwd: rootDir,
        stdio: 'pipe',
      });
      writeFileSync(stampFile, `${expectedStamp}\n`, 'utf8');
    }

    return fn();
  } finally {
    releaseLock();
  }
}
