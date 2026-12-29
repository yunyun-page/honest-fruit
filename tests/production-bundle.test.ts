import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPARISON_GROUPS } from '../src/data/group-meta';
import { withProductionBuild } from './helpers/astro-build';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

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

const COMPARE_ONLY_SELECTORS = [
  '.compare-shell',
  '.compare-bar',
  '.verdict-head',
  '.metric-card',
  '.flag-card',
  '.debunk-card',
  '.update-toast',
];

const HOME_ONLY_SELECTORS = [
  '.home-search',
  '.compare-dock',
  '.shortcut-chip',
];

const METHODOLOGY_ONLY_SELECTORS = [
  '.std-grid',
  '.log-table',
  '.log-card',
];

function extractLocalStylesheets(html: string): string[] {
  const matches = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="(\/_astro\/[^"]+\.css)"[^>]*>/g)];
  return matches.map((match) => match[1]);
}

function extractCompareStylesheetsFromServer(serverEntry: string): string[] {
  const routeMatches = [...serverEntry.matchAll(/["']?route["']?\s*:\s*["']\/compare\/\[pair\]["']/g)];
  assert.ok(routeMatches.length > 0, 'dist/server/entry.mjs must contain /compare/[pair] route metadata');

  for (const routeMatch of routeMatches) {
    const routeIndex = routeMatch.index!;
    const beforeRoute = serverEntry.slice(0, routeIndex);
    const stylesMatches = [...beforeRoute.matchAll(/["']?styles["']?\s*:\s*\[/g)];
    if (stylesMatches.length === 0) continue;
    const stylesIndex = stylesMatches[stylesMatches.length - 1].index!;
    const routeSlice = serverEntry.slice(stylesIndex, routeIndex);
    const srcs = [...routeSlice.matchAll(/["']?src["']?\s*:\s*["']([^"']+\.css)["']/g)].map(
      (match) => `/${match[1].replace(/^\//, '')}`,
    );
    if (srcs.length > 0) return srcs;
  }

  return [];
}

function loadRouteCss(outDir: string, hrefs: string[]): { totalBytes: number; css: string } {
  let totalBytes = 0;
  let css = '';
  for (const href of hrefs) {
    const filePath = path.join(outDir, 'client', href.replace(/^\//, ''));
    const buf = readFileSync(filePath);
    totalBytes += buf.length;
    css += buf.toString('utf8');
  }
  return { totalBytes, css };
}

test('프로덕션 번들 통합 회귀: 크기·minify·세션·엣지 캐시·Zod 제외·청크 분리·CSS 분할', () => {
  withProductionBuild(() => {
    const outDir = path.join(rootDir, 'dist');
    const serverDir = path.join(outDir, 'server');
    const chunksDir = path.join(serverDir, 'chunks');
    const allServerFiles = collectFiles(serverDir);
    const mjsFiles = allServerFiles.filter((file) => file.endsWith('.mjs'));
    const jsFiles = allServerFiles.filter((file) => file.endsWith('.mjs') || file.endsWith('.js'));
    assert.ok(mjsFiles.length > 0, 'dist/server/ must contain built .mjs chunks');

    // 1) #27: 총 서버 번들 크기 <= 700 KB, minify 상태, sourcemap 없음
    let totalBytes = 0;
    let totalLines = 0;
    for (const file of mjsFiles) {
      totalBytes += statSync(file).size;
      totalLines += readFileSync(file, 'utf8').split('\n').length;
    }
    assert.ok(
      totalBytes <= MAX_SERVER_BUNDLE_BYTES,
      `dist/server/**/*.mjs total size (${(totalBytes / 1024).toFixed(1)} KB) exceeds 700 KB`,
    );
    const avgBytesPerLine = totalBytes / totalLines;
    assert.ok(
      avgBytesPerLine >= 1000,
      `dist/server/**/*.mjs appears unminified (${avgBytesPerLine.toFixed(1)} bytes/line)`,
    );

    const entryContent = readFileSync(path.join(serverDir, 'entry.mjs'), 'utf8');
    const entryBytesPerLine = Buffer.byteLength(entryContent, 'utf8') / entryContent.split('\n').length;
    assert.ok(
      entryBytesPerLine >= 1000,
      `dist/server/entry.mjs appears unminified (${entryBytesPerLine.toFixed(1)} bytes/line)`,
    );
    assert.equal(entryContent.includes('//#region'), false, 'entry.mjs must not contain //#region comments');

    const mapFiles = allServerFiles.filter((file) => file.endsWith('.map'));
    assert.deepEqual(mapFiles, [], 'dist/server/ must not emit sourcemaps');

    // 2) #27 + Edge Cache: wrangler.json에 SESSION KV 없음, Worker cache 활성화
    const wranglerConfig = JSON.parse(readFileSync(path.join(serverDir, 'wrangler.json'), 'utf8')) as {
      kv_namespaces?: Array<{ binding?: string }>;
      previews?: { kv_namespaces?: Array<{ binding?: string }> };
      cache?: { enabled?: boolean; cross_version_cache?: boolean };
    };
    assert.equal((wranglerConfig.kv_namespaces ?? []).some((ns) => ns.binding === 'SESSION'), false);
    assert.equal((wranglerConfig.previews?.kv_namespaces ?? []).some((ns) => ns.binding === 'SESSION'), false);
    assert.equal(wranglerConfig.cache?.enabled, true, 'wrangler cache.enabled must be true');
    assert.equal(wranglerConfig.cache?.cross_version_cache, false, 'wrangler cache.cross_version_cache must be false');

    const sessionDriverChunks = mjsFiles.filter((file) =>
      /_virtual_astro_session-driver_[^/]+\.mjs$/.test(file.split(path.sep).join('/')),
    );
    for (const file of sessionDriverChunks) {
      assert.ok(statSync(file).size <= 256);
      assert.doesNotMatch(readFileSync(file, 'utf8'), /cloudflare-kv-binding|\bSESSION\b/);
    }

    // 3) #9: 서버 청크에 zod 런타임 미포함, measured.ts 번들 존재 확인
    const measuredChunks = jsFiles.filter((file) => /source_name\s*:\s*["'`]/.test(readFileSync(file, 'utf8')));
    assert.ok(measuredChunks.length > 0, 'dist/server/ must contain bundled measured.ts source data');

    const zodPattern = /\bzod\b|ZodError|\$Zod|zod\/v4|DeviceSchema/i;
    for (const file of jsFiles) {
      const posixFile = file.split(path.sep).join('/');
      const match = zodPattern.exec(readFileSync(file, 'utf8'));
      assert.equal(match, null, `${posixFile} must not include zod/DeviceSchema runtime code (matched: ${match?.[0]})`);
    }

    // 4) #28: compare 엔트리 청크 < 100 KiB 및 16개 동적 그룹 청크 분리
    const chunkFiles = readdirSync(chunksDir).filter((file) => file.endsWith('.mjs'));
    const pairChunkName = chunkFiles.find((file) => /^_pair__[^/]+\.mjs$/.test(file));
    assert.ok(pairChunkName, 'dist/server/chunks/ must contain _pair__*.mjs');

    const pairChunkPath = path.join(chunksDir, pairChunkName);
    const pairChunkSize = statSync(pairChunkPath).size;
    assert.ok(
      pairChunkSize < 102_400,
      `compare entry chunk ${pairChunkName} must be under 100 KiB (actual: ${pairChunkSize} bytes)`,
    );

    const pairContent = readFileSync(pairChunkPath, 'utf8');
    for (const group of COMPARISON_GROUPS) {
      const groupChunks = chunkFiles.filter((file) => file.startsWith(`${group}_`) && file.endsWith('.mjs'));
      assert.ok(groupChunks.length > 0, `dist/server/chunks/ must emit a separate chunk for group "${group}"`);
      const hasDynamicImport = groupChunks.some((chunkFile) =>
        pairContent.includes(`import("./${chunkFile}")`)
        || pairContent.includes(`import('./${chunkFile}')`)
        || pairContent.includes(`import(\`./${chunkFile}\`)`),
      );
      assert.ok(hasDynamicImport, `${pairChunkName} must dynamically import chunk for group "${group}"`);
    }

    // 5) #26: 라우트별 CSS 청크 분할, 캐스케이드 순서, 셀렉터 격리, 용량 예산
    const astroDir = path.join(outDir, 'client/_astro');
    const cssFiles = readdirSync(astroDir).filter((file) => file.endsWith('.css'));
    assert.ok(cssFiles.length >= 4, `dist/client/_astro/ must emit distinct base + route CSS chunks (found: ${cssFiles.join(', ')})`);

    const homeLinks = extractLocalStylesheets(readFileSync(path.join(outDir, 'client/index.html'), 'utf8'));
    const methodLinks = extractLocalStylesheets(readFileSync(path.join(outDir, 'client/methodology/index.html'), 'utf8'));
    const notFoundLinks = extractLocalStylesheets(readFileSync(path.join(outDir, 'client/404.html'), 'utf8'));
    const compareLinks = extractCompareStylesheetsFromServer(entryContent);

    assert.equal(notFoundLinks.length, 1, `/404 must link only base CSS (found: ${notFoundLinks.join(', ')})`);
    assert.equal(homeLinks.length, 2, `/ must link base + home CSS (found: ${homeLinks.join(', ')})`);
    assert.equal(methodLinks.length, 2, `/methodology must link base + methodology CSS (found: ${methodLinks.join(', ')})`);
    assert.ok(compareLinks.length >= 1, `/compare/[pair] must link external CSS (found: ${compareLinks.join(', ')})`);

    const baseHref = notFoundLinks[0];
    assert.equal(homeLinks[0], baseHref, '/ must load shared base CSS before home CSS');
    assert.equal(methodLinks[0], baseHref, '/methodology must load shared base CSS before methodology CSS');
    assert.notEqual(homeLinks[1], methodLinks[1], '/ and /methodology must emit distinct route CSS chunks');

    const notFoundBundle = loadRouteCss(outDir, notFoundLinks);
    const homeBundle = loadRouteCss(outDir, homeLinks);
    const methodBundle = loadRouteCss(outDir, methodLinks);
    const compareBundle = loadRouteCss(outDir, compareLinks);

    for (const selector of [...COMPARE_ONLY_SELECTORS, ...HOME_ONLY_SELECTORS, ...METHODOLOGY_ONLY_SELECTORS]) {
      assert.equal(notFoundBundle.css.includes(selector), false, `/404 CSS must not include ${selector}`);
    }
    for (const selector of [...COMPARE_ONLY_SELECTORS, ...METHODOLOGY_ONLY_SELECTORS]) {
      assert.equal(homeBundle.css.includes(selector), false, `/ CSS must not include ${selector}`);
    }
    for (const selector of HOME_ONLY_SELECTORS) {
      assert.equal(homeBundle.css.includes(selector), true, `/ CSS must include ${selector}`);
    }
    for (const selector of [...COMPARE_ONLY_SELECTORS, ...HOME_ONLY_SELECTORS]) {
      assert.equal(methodBundle.css.includes(selector), false, `/methodology CSS must not include ${selector}`);
    }
    for (const selector of METHODOLOGY_ONLY_SELECTORS) {
      assert.equal(methodBundle.css.includes(selector), true, `/methodology CSS must include ${selector}`);
    }
    for (const selector of [...HOME_ONLY_SELECTORS, ...METHODOLOGY_ONLY_SELECTORS]) {
      assert.equal(compareBundle.css.includes(selector), false, `/compare/[pair] CSS must not include ${selector}`);
    }
    for (const selector of COMPARE_ONLY_SELECTORS) {
      assert.equal(compareBundle.css.includes(selector), true, `/compare/[pair] CSS must include ${selector}`);
    }
    assert.ok(
      compareBundle.css.indexOf('--color-background') < compareBundle.css.indexOf('.compare-shell'),
      '/compare/[pair] CSS must place base tokens before compare rules',
    );

    assert.ok(notFoundBundle.totalBytes <= 18_000, `/404 CSS exceeded budget: ${notFoundBundle.totalBytes} B`);
    assert.ok(methodBundle.totalBytes <= 22_000, `/methodology CSS exceeded budget: ${methodBundle.totalBytes} B`);
    assert.ok(homeBundle.totalBytes <= 29_000, `/ CSS exceeded budget: ${homeBundle.totalBytes} B`);
    assert.ok(compareBundle.totalBytes <= 42_000, `/compare/[pair] CSS exceeded budget: ${compareBundle.totalBytes} B`);
  });
});
