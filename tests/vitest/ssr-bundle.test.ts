import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const astroBin = path.join(rootDir, 'node_modules/astro/bin/astro.mjs');

/** Cloudflare Worker 서버 번들(dist/server/**\/*.mjs) 최대 허용 용량(700 KB). */
const MAX_SERVER_BUNDLE_BYTES = 700 * 1024;

function collectFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...collectFiles(fullPath));
    } else {
      files.push(fullPath);
    }
  }
  return files;
}

describe('서버 번들 크기·압축·세션 회귀', () => {
  it('dist/server/**/*.mjs가 700 KB 이하로 압축되고 SESSION KV 바인딩이 제거된다', () => {
    const outDir = mkdtempSync(path.join(os.tmpdir(), 'honest-fruit-ssr-bundle-'));

    try {
      execFileSync(process.execPath, [astroBin, 'build', '--outDir', outDir], {
        cwd: rootDir,
        stdio: 'pipe',
      });

      const serverDir = path.join(outDir, 'server');
      const allServerFiles = collectFiles(serverDir);
      const mjsFiles = allServerFiles.filter((file) => file.endsWith('.mjs'));
      expect(mjsFiles.length).toBeGreaterThan(0);

      // 1) 총 번들 크기 <= 700 KB 및 압축 상태 확인
      let totalBytes = 0;
      let totalLines = 0;
      for (const file of mjsFiles) {
        const size = statSync(file).size;
        const content = readFileSync(file, 'utf8');
        totalBytes += size;
        totalLines += content.split('\n').length;
      }

      expect(
        totalBytes,
        `dist/server/**/*.mjs total size (${(totalBytes / 1024).toFixed(1)} KB) exceeds 700 KB`,
      ).toBeLessThanOrEqual(MAX_SERVER_BUNDLE_BYTES);

      const avgBytesPerLine = totalBytes / totalLines;
      expect(
        avgBytesPerLine,
        `dist/server/**/*.mjs appears unminified (${avgBytesPerLine.toFixed(1)} bytes/line)`,
      ).toBeGreaterThanOrEqual(1000);

      const entryPath = path.join(serverDir, 'entry.mjs');
      const entryContent = readFileSync(entryPath, 'utf8');
      const entryBytesPerLine = Buffer.byteLength(entryContent, 'utf8') / entryContent.split('\n').length;
      expect(
        entryBytesPerLine,
        `dist/server/entry.mjs appears unminified (${entryBytesPerLine.toFixed(1)} bytes/line)`,
      ).toBeGreaterThanOrEqual(1000);
      expect(entryContent).not.toContain('//#region');

      // 2) wrangler.json에서 미사용 SESSION KV 바인딩 제거 확인
      const wranglerPath = path.join(serverDir, 'wrangler.json');
      const wranglerConfig = JSON.parse(readFileSync(wranglerPath, 'utf8')) as {
        kv_namespaces?: Array<{ binding?: string }>;
        previews?: { kv_namespaces?: Array<{ binding?: string }> };
      };

      expect(
        (wranglerConfig.kv_namespaces ?? []).some((ns) => ns.binding === 'SESSION'),
      ).toBe(false);
      expect(
        (wranglerConfig.previews?.kv_namespaces ?? []).some((ns) => ns.binding === 'SESSION'),
      ).toBe(false);

      // 3) Cloudflare KV 세션 드라이버 미포함 확인 (session: false 시 null 스텁만 허용)
      const sessionDriverChunks = mjsFiles.filter((file) =>
        /_virtual_astro_session-driver_[^/]+\.mjs$/.test(file.split(path.sep).join('/')),
      );
      for (const file of sessionDriverChunks) {
        const size = statSync(file).size;
        const content = readFileSync(file, 'utf8');
        expect(size).toBeLessThanOrEqual(256);
        expect(content).not.toMatch(/cloudflare-kv-binding|\bSESSION\b/);
      }

      // 4) sourcemap: false 유지 확인
      const mapFiles = allServerFiles.filter((file) => file.endsWith('.map'));
      expect(mapFiles).toEqual([]);
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  });
});
