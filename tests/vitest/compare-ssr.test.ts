import { describe, expect, it } from 'vitest';
import { modelsById } from '../../src/data/models';
import { BUILD_VERSION } from '../../src/lib/version';
import { BASE_URL } from './global-setup';

const MAC_PAIR = '/compare/mbp-14-m6-vs-mbp-14-m5';
const MAC_REVERSED = '/compare/mbp-14-m5-vs-mbp-14-m6';
const SITE = 'https://honestfruit.yunyun.page';

describe('비교 페이지 SSR', () => {
  it('대표쌍을 200으로 렌더링하고 두 모델명과 자동 요약을 포함한다', async () => {
    const response = await fetch(`${BASE_URL}${MAC_PAIR}`);
    expect(response.status).toBe(200);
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
    const html = await response.text();
    expect(html).toContain(`<link rel="canonical" href="${SITE}${MAC_PAIR}"`);
  });

  it('없는 모델 쌍은 리다이렉트 없이 커스텀 404를 반환한다', async () => {
    const response = await fetch(`${BASE_URL}/compare/no-such-model-vs-mbp-14-m5`, { redirect: 'manual' });
    expect(response.status).toBe(404);
    expect(await response.text()).toContain('페이지를 찾을 수 없습니다');
  });

  it('동일 모델 쌍은 기본쌍으로 302 리다이렉트한다', async () => {
    const response = await fetch(`${BASE_URL}/compare/mbp-14-m6-vs-mbp-14-m6`, { redirect: 'manual' });
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toContain(MAC_PAIR);
  });

  it('기본쌍 예외가 아닌 타 그룹 쌍은 기본쌍으로 302 리다이렉트한다', async () => {
    const response = await fetch(`${BASE_URL}/compare/mbp-14-m6-vs-iphone-17-pro`, { redirect: 'manual' });
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toContain(MAC_PAIR);
  });

  it('없는 경로는 커스텀 404를 반환한다', async () => {
    const response = await fetch(`${BASE_URL}/no-such-page`);
    expect(response.status).toBe(404);
    expect(await response.text()).toContain('페이지를 찾을 수 없습니다');
  });
});
