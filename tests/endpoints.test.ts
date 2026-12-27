import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GET as getModelsJson, prerender as modelsPrerender } from '../src/pages/models.json.ts';
import { GET as getSitemap } from '../src/pages/sitemap.xml.ts';
import { GET as getRobotsTxt, prerender as robotsPrerender } from '../src/pages/robots.txt.ts';
import { GET as getVersionJson, prerender as versionPrerender } from '../src/pages/version.json.ts';
import { models, defaultPairForModel } from '../src/data/models';
import { BUILD_VERSION } from '../src/data/compare-routing-index';
import { CHECKED_AT, SITE_FALLBACK_URL } from '../src/data/constants';

test('/models.json: 정적 프리렌더 설정을 유지하고 들여쓰기 없는 축소 JSON을 반환한다', async () => {
  assert.equal(modelsPrerender, true);

  const response = await getModelsJson({} as Parameters<typeof getModelsJson>[0]);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');

  const body = await response.text();
  const parsed = JSON.parse(body);

  assert.deepEqual(parsed, { checked_at: CHECKED_AT, models });
  assert.equal(body, JSON.stringify(parsed));
  assert.equal(body.includes('\n'), false);
});

test('/sitemap.xml: 홈·측정 기준과 모델별 기본 비교쌍만 중복 없이 포함한다', async () => {
  const site = new URL(`${SITE_FALLBACK_URL}/`);
  const response = await getSitemap({ site } as Parameters<typeof getSitemap>[0]);
  assert.equal(response.status, 200);

  const xml = await response.text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

  const expectedPaths = new Set(['/', '/methodology']);
  for (const model of models) {
    const pair = defaultPairForModel(model);
    if (pair) expectedPaths.add(`/compare/${pair[0].id}-vs-${pair[1].id}`);
  }

  assert.deepEqual(new Set(locs.map((loc) => new URL(loc).pathname)), expectedPaths);
  assert.equal(locs.length, expectedPaths.size);
  assert.equal(locs.every((loc) => loc.startsWith(`${SITE_FALLBACK_URL}/`)), true);
  assert.ok(xml.includes(`<lastmod>${CHECKED_AT}</lastmod>`));
});

test('/robots.txt: sitemap 절대 URL을 포함하고 정적 프리렌더를 유지한다', async () => {
  assert.equal(robotsPrerender, true);
  const response = await getRobotsTxt({ site: new URL(`${SITE_FALLBACK_URL}/`) } as Parameters<typeof getRobotsTxt>[0]);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'text/plain; charset=utf-8');
  const body = await response.text();
  assert.ok(body.includes(`Sitemap: ${SITE_FALLBACK_URL}/sitemap.xml`));
});

test('/version.json: BUILD_VERSION과 일치하고 정적 프리렌더를 유지한다', async () => {
  assert.equal(versionPrerender, true);
  const response = await getVersionJson({} as Parameters<typeof getVersionJson>[0]);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
  assert.deepEqual(await response.json(), { version: BUILD_VERSION });
});

test('기본 도메인 동기화: astro.config.mjs의 DEFAULT_SITE와 SITE_FALLBACK_URL이 같다', () => {
  const config = readFileSync(new URL('../astro.config.mjs', import.meta.url), 'utf8');
  const match = config.match(/const DEFAULT_SITE = '([^']+)'/);
  assert.equal(match?.[1], SITE_FALLBACK_URL);
});
