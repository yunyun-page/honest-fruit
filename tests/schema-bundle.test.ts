import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { models } from '../src/data/models';
import { DeviceSchema } from '../src/schemas/device';
import { withProductionBuild } from './helpers/astro-build';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function collectJsFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...collectJsFiles(fullPath));
    } else if (entry.endsWith('.mjs') || entry.endsWith('.js')) {
      files.push(fullPath);
    }
  }
  return files;
}

test('스키마 회귀: 모든 정적 모델이 DeviceSchema.safeParse를 통과하고 객체 형태가 동일하다', () => {
  assert.ok(models.length > 0, 'models must not be empty');
  for (const model of models) {
    const parsed = DeviceSchema.safeParse(model);
    assert.equal(
      parsed.success,
      true,
      `${model.id}: ${parsed.success ? '' : parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ')}`,
    );
    if (parsed.success) {
      assert.deepEqual(parsed.data, model, `${model.id}: parsed output must match static model`);
    }
  }
});

test('서버 번들 회귀: 프로덕션 dist/server/ 청크에 zod 런타임 코드가 포함되지 않는다', () => {
  withProductionBuild(() => {
    const serverDir = path.join(rootDir, 'dist/server');
    const jsFiles = collectJsFiles(serverDir);
    assert.ok(jsFiles.length > 0, 'dist/server/ must contain built JS chunks');

    const measuredChunks = jsFiles.filter((file) => /source_name\s*:\s*["'`]/.test(readFileSync(file, 'utf8')));
    assert.ok(measuredChunks.length > 0, 'dist/server/ must contain bundled measured.ts source data');

    // Windows/POSIX 양쪽에서 청크 경로가 일관되게 표기되도록 구분자를 정규화한다.
    const posixFiles = jsFiles.map((file) => file.split(path.sep).join('/'));
    const zodPattern = /\bzod\b|ZodError|\$Zod|zod\/v4|DeviceSchema/i;
    for (let i = 0; i < jsFiles.length; i++) {
      const content = readFileSync(jsFiles[i], 'utf8');
      const match = zodPattern.exec(content);
      assert.equal(
        match,
        null,
        `${posixFiles[i]} must not include zod/DeviceSchema runtime code (matched: ${match?.[0]})`,
      );
    }
  });
});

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

test('CSS 분할 회귀: 라우트별 CSS 청크를 생성하고 /·/methodology·/404에 비교 전용 CSS가 포함되지 않는다', () => {
  withProductionBuild(() => {
    const outDir = path.join(rootDir, 'dist');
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
  });
});
