import { describe, expect, it } from 'vitest';
import { COMPARISON_GROUPS, modelsById } from '../../src/data/models';
import { BUILD_VERSION } from '../../src/lib/version';
import { BASE_URL } from './global-setup';

const MAC_PAIR = '/compare/mbp-14-m6-vs-mbp-14-m5';
const MAC_REVERSED = '/compare/mbp-14-m5-vs-mbp-14-m6';
const SITE = 'https://honestfruit.yunyun.page';
const COMPARE_CACHE_CONTROL = 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800';

function expectCompareCacheControl(response: Response): void {
  const cacheControl = response.headers.get('cache-control') ?? '';
  expect(cacheControl).toContain('public');
  expect(cacheControl).toContain('max-age=300');
  expect(cacheControl).toContain('s-maxage=86400');
  expect(cacheControl).toContain('stale-while-revalidate=604800');
}

describe('비교 페이지 SSR', () => {
  it('대표쌍을 200으로 렌더링하고 두 모델명과 자동 요약을 포함한다', async () => {
    const response = await fetch(`${BASE_URL}${MAC_PAIR}`);
    expect(response.status).toBe(200);
    expectCompareCacheControl(response);
    const html = await response.text();
    expect(html).toContain(modelsById.get('mbp-14-m6')!.name);
    expect(html).toContain(modelsById.get('mbp-14-m5')!.name);
    expect(html).toContain('자동 요약');
  });

  it('렌더링된 HTML에 /version.json과 일치하는 data-build-version을 포함한다', async () => {
    const [pageRes, versionRes] = await Promise.all([
      fetch(`${BASE_URL}${MAC_PAIR}`),
      fetch(`${BASE_URL}/version.json`),
    ]);
    expect(pageRes.status).toBe(200);
    expect(versionRes.status).toBe(200);
    const html = await pageRes.text();
    const { version } = (await versionRes.json()) as { version: string };
    expect(version).toBe(BUILD_VERSION);
    expect(html).toContain(`data-build-version="${version}"`);
  });

  it('역순 URL도 서빙하되 canonical은 기본 순서를 가리킨다', async () => {
    const response = await fetch(`${BASE_URL}${MAC_REVERSED}`);
    expect(response.status).toBe(200);
    expectCompareCacheControl(response);
    const html = await response.text();
    expect(html).toContain(`<link rel="canonical" href="${SITE}${MAC_PAIR}"`);
  });

  it('없는 모델 쌍은 리다이렉트 없이 커스텀 404를 반환한다', async () => {
    const response = await fetch(`${BASE_URL}/compare/no-such-model-vs-mbp-14-m5`, { redirect: 'manual' });
    expect(response.status).toBe(404);
    const cacheControl = response.headers.get('cache-control') ?? '';
    expect(cacheControl).not.toBe(COMPARE_CACHE_CONTROL);
    expect(cacheControl).not.toContain('s-maxage=86400');
    expect(await response.text()).toContain('페이지를 찾을 수 없습니다');
  });

  it('추가 -vs- 세그먼트가 포함된 경로는 캐시 헤더 없이 404를 반환한다', async () => {
    for (const malformedPath of [
      '/compare/mbp-14-m6-vs-mbp-14-m4-vs-inert-probe-marker',
      '/compare/mbp-14-m6-vs-mbp-14-m4-vs-',
    ]) {
      const response = await fetch(`${BASE_URL}${malformedPath}`, { redirect: 'manual' });
      expect(response.status).toBe(404);
      const cacheControl = response.headers.get('cache-control') ?? '';
      expect(cacheControl).not.toBe(COMPARE_CACHE_CONTROL);
      expect(cacheControl).not.toContain('s-maxage=86400');
      const html = await response.text();
      expect(html).not.toContain('inert-probe-marker');
      expect(html).toContain('페이지를 찾을 수 없습니다');
    }
  });

  it('기본쌍이 아닌 유효한 비교 쌍은 검증된 모델 ID 기반의 정규화된 canonical URL을 반환한다', async () => {
    const expectedCanonical = `<link rel="canonical" href="${SITE}/compare/mbp-14-m6-vs-mbp-14-m4"`;
    for (const path of ['/compare/mbp-14-m6-vs-mbp-14-m4', '/compare/mbp-14-m6-vs-mbp-14-m4/']) {
      const response = await fetch(`${BASE_URL}${path}`, { redirect: 'manual' });
      expect(response.status).toBe(200);
      expectCompareCacheControl(response);
      const html = await response.text();
      expect(html).toContain(expectedCanonical);
    }
  });

  it('동일 모델 쌍은 리다이렉트 없이 커스텀 404를 반환한다', async () => {
    const response = await fetch(`${BASE_URL}/compare/mbp-14-m6-vs-mbp-14-m6`, { redirect: 'manual' });
    expect(response.status).toBe(404);
    expect(response.headers.get('location')).toBeNull();
    const cacheControl = response.headers.get('cache-control') ?? '';
    expect(cacheControl).not.toBe(COMPARE_CACHE_CONTROL);
    expect(cacheControl).not.toContain('s-maxage=86400');
    expect(await response.text()).toContain('페이지를 찾을 수 없습니다');
  });

  it('기본쌍 예외가 아닌 타 그룹 쌍은 리다이렉트 없이 커스텀 404를 반환한다', async () => {
    const response = await fetch(`${BASE_URL}/compare/mbp-14-m6-vs-iphone-17-pro`, { redirect: 'manual' });
    expect(response.status).toBe(404);
    expect(response.headers.get('location')).toBeNull();
    const cacheControl = response.headers.get('cache-control') ?? '';
    expect(cacheControl).not.toBe(COMPARE_CACHE_CONTROL);
    expect(cacheControl).not.toContain('s-maxage=86400');
    expect(await response.text()).toContain('페이지를 찾을 수 없습니다');
  });

  it('없는 경로는 커스텀 404를 반환한다', async () => {
    const response = await fetch(`${BASE_URL}/no-such-page`);
    expect(response.status).toBe(404);
    expect(await response.text()).toContain('페이지를 찾을 수 없습니다');
  });

  it('홈과 비교 페이지는 16개 그룹 아이콘을 인라인 SVG로 렌더링하고 /icons/groups/ 참조를 남기지 않는다', async () => {
    const [homeRes, compareRes] = await Promise.all([
      fetch(`${BASE_URL}/`),
      fetch(`${BASE_URL}${MAC_PAIR}`),
    ]);
    expect(homeRes.status).toBe(200);
    expect(compareRes.status).toBe(200);

    const [homeHtml, compareHtml] = await Promise.all([homeRes.text(), compareRes.text()]);
    expect(homeHtml).not.toContain('/icons/groups/');
    expect(compareHtml).not.toContain('/icons/groups/');

    const homeSvgs = homeHtml.match(/<svg\b[^>]*class="group-icon group-icon-lg"[^>]*>/g) ?? [];
    const compareSvgs = compareHtml.match(/<svg\b[^>]*class="group-icon"[^>]*>/g) ?? [];
    expect(homeSvgs).toHaveLength(COMPARISON_GROUPS.length);
    expect(compareSvgs).toHaveLength(COMPARISON_GROUPS.length);
  });

  it('외부 폰트 스타일시트를 비동기 print 미디어로 로드하고 noscript 폴백을 제공하며 인라인 onload를 쓰지 않는다', async () => {
    const response = await fetch(`${BASE_URL}${MAC_PAIR}`);
    expect(response.status).toBe(200);
    const html = await response.text();

    const pretendardUrl = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@5c41199ea0024a9e0b2cb31735265056e5472d76/dist/web/variable/pretendardvariable-dynamic-subset.css';
    const jetbrainsMonoUrl = 'https://cdn.jsdelivr.net/npm/@fontsource/jetbrains-mono@5.3.1/latin.css';

    // 두 외부 폰트 링크 모두 media="print" 및 data-async-font 속성을 가진다.
    const asyncLinkTags = html.match(/<link\b[^>]*data-async-font[^>]*>/g) ?? [];
    expect(asyncLinkTags).toHaveLength(2);
    for (const url of [pretendardUrl, jetbrainsMonoUrl]) {
      const matchingLink = asyncLinkTags.find((tag) => tag.includes(`href="${url}"`));
      expect(matchingLink).toBeDefined();
      expect(matchingLink).toContain('rel="stylesheet"');
      expect(matchingLink).toContain('media="print"');
    }

    // JS 비활성화 환경을 위한 <noscript> 폴백 링크를 포함한다.
    const noscriptMatch = html.match(/<noscript>([\s\S]*?)<\/noscript>/);
    expect(noscriptMatch).not.toBeNull();
    const noscriptHtml = noscriptMatch![1];
    expect(noscriptHtml).toContain(`<link rel="stylesheet" href="${pretendardUrl}"`);
    expect(noscriptHtml).toContain(`<link rel="stylesheet" href="${jetbrainsMonoUrl}"`);
    expect(noscriptHtml).not.toContain('media="print"');

    // 프로덕션 CSP 준수를 위해 인라인 onload 이벤트 핸들러를 사용하지 않는다.
    expect(html).not.toMatch(/\sonload\s*=/i);
  });

  it('비교 페이지 HTML은 data-predecessors를 포함하지 않고 옵션에 data-predecessor를 유지한다', async () => {
    const response = await fetch(`${BASE_URL}/compare/mbp-14-m5-vs-mbp-14-m4`);
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).not.toContain('data-predecessors=');
    expect(html).toMatch(/<option\b[^>]*\bvalue="mbp-14-m5"[^>]*\bdata-predecessor="mbp-14-m4"[^>]*>/);
  });

  it('비교 페이지 HTML은 숨겨진 cell-device 스팬과 data-device 속성을 제거하고 표 ARIA 역할을 유지한다', async () => {
    const response = await fetch(`${BASE_URL}/compare/mbp-14-m5-vs-mbp-14-m4`);
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).not.toContain('class="cell-device"');
    expect(html).not.toContain('data-device=');
    expect(html).toContain('role="columnheader"');
    expect(html).toContain('role="rowheader"');
    expect(html).toContain('role="cell"');
  });
});
