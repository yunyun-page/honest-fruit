import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const astroBin = path.join(rootDir, 'node_modules/astro/bin/astro.mjs');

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
  const marker = '"route":"/compare/[pair]"';
  const routeIndex = serverEntry.indexOf(marker);
  assert.notEqual(routeIndex, -1, 'dist/server/entry.mjs must contain /compare/[pair] route metadata');

  const stylesIndex = serverEntry.lastIndexOf('"styles":[', routeIndex);
  assert.notEqual(stylesIndex, -1, '/compare/[pair] route entry must include styles array');

  const routeSlice = serverEntry.slice(stylesIndex, routeIndex);
  const matches = [...routeSlice.matchAll(/"src":"([^"]+\.css)"/g)];
  return matches.map((match) => `/${match[1].replace(/^\//, '')}`);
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

test('CSS 분할 회귀: 라우트별 CSS 청크를 생성하고 /·/methodology·/404에 비교 전용 CSS가 포함되지 않는다', () => {
  const outDir = mkdtempSync(path.join(os.tmpdir(), 'honest-fruit-css-split-'));
  try {
    execFileSync(process.execPath, [astroBin, 'build', '--outDir', outDir], {
      cwd: rootDir,
      stdio: 'pipe',
    });

    const astroDir = path.join(outDir, 'client/_astro');
    const cssFiles = readdirSync(astroDir).filter((file) => file.endsWith('.css'));
    assert.ok(
      cssFiles.length >= 4,
      `dist/client/_astro/ must emit distinct base + route CSS chunks (found: ${cssFiles.join(', ')})`,
    );

    const homeLinks = extractLocalStylesheets(readFileSync(path.join(outDir, 'client/index.html'), 'utf8'));
    const methodLinks = extractLocalStylesheets(readFileSync(path.join(outDir, 'client/methodology/index.html'), 'utf8'));
    const notFoundLinks = extractLocalStylesheets(readFileSync(path.join(outDir, 'client/404.html'), 'utf8'));
    const compareLinks = extractCompareStylesheetsFromServer(
      readFileSync(path.join(outDir, 'server/entry.mjs'), 'utf8'),
    );

    assert.equal(notFoundLinks.length, 1, `/404 must link only base CSS (found: ${notFoundLinks.join(', ')})`);
    assert.equal(homeLinks.length, 2, `/ must link base + home CSS (found: ${homeLinks.join(', ')})`);
    assert.equal(methodLinks.length, 2, `/methodology must link base + methodology CSS (found: ${methodLinks.join(', ')})`);
    assert.ok(compareLinks.length >= 1, `/compare/[pair] must link external CSS (found: ${compareLinks.join(', ')})`);

    // 공통 base.css가 라우트 전용 CSS보다 먼저 로드되어 캐스케이드 순서를 유지해야 한다.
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
      compareBundle.css.indexOf('--mono-paper') < compareBundle.css.indexOf('.compare-shell'),
      '/compare/[pair] CSS must place base tokens before compare rules',
    );

    // 분할 전 단일 번들(50,641 B) 대비 각 라우트 총 CSS 크기 상한 회귀 방지.
    assert.ok(notFoundBundle.totalBytes <= 18_000, `/404 CSS exceeded budget: ${notFoundBundle.totalBytes} B`);
    assert.ok(methodBundle.totalBytes <= 22_000, `/methodology CSS exceeded budget: ${methodBundle.totalBytes} B`);
    assert.ok(homeBundle.totalBytes <= 29_000, `/ CSS exceeded budget: ${homeBundle.totalBytes} B`);
    assert.ok(compareBundle.totalBytes <= 42_000, `/compare/[pair] CSS exceeded budget: ${compareBundle.totalBytes} B`);
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});
