import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PRODUCTION_SECURITY_HEADERS } from '../../src/middleware';

/** Cloudflare Static Assets `_headers` 파일을 경로별 헤더 맵으로 파싱한다. */
function parseHeadersFile(content: string): Map<string, Map<string, string>> {
  const rules = new Map<string, Map<string, string>>();
  let currentPath: string | null = null;

  for (const rawLine of content.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (!/^\s/.test(rawLine)) {
      currentPath = trimmed;
      if (!rules.has(currentPath)) rules.set(currentPath, new Map());
      continue;
    }

    if (!currentPath) continue;
    const colonIndex = trimmed.indexOf(':');
    if (colonIndex === -1) continue;
    const name = trimmed.slice(0, colonIndex).trim();
    const value = trimmed.slice(colonIndex + 1).trim();
    rules.get(currentPath)!.set(name, value);
  }

  return rules;
}

describe('Cloudflare Static Assets _headers 및 프리렌더 회귀 가드', () => {
  const headersContent = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');
  const rules = parseHeadersFile(headersContent);

  it('public/_headers의 /* 보안 헤더가 src/middleware.ts 프로덕션 헤더와 정확히 일치한다', () => {
    const globalHeaders = rules.get('/*');
    expect(globalHeaders).toBeDefined();

    for (const [name, expectedValue] of Object.entries(PRODUCTION_SECURITY_HEADERS)) {
      expect(globalHeaders?.get(name)).toBe(expectedValue);
    }
  });

  it('프로덕션 script-src에 unsafe-inline을 허용하지 않는다', () => {
    const csp = rules.get('/*')?.get('Content-Security-Policy') ?? '';
    const scriptSrc = csp.split(';').map((s) => s.trim()).find((s) => s.startsWith('script-src '));
    expect(scriptSrc).toBe("script-src 'self' https://static.cloudflareinsights.com");
    expect(scriptSrc).not.toContain('unsafe-inline');
  });

  it('프리렌더 HTML 페이지와 /_astro/* 번들에 명시적 Cache-Control을 설정한다', () => {
    expect(rules.get('/')?.get('Cache-Control')).toContain('public');
    expect(rules.get('/methodology')?.get('Cache-Control')).toContain('public');
    expect(rules.get('/404')?.get('Cache-Control')).toContain('must-revalidate');
    expect(rules.get('/_astro/*')?.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
  });

  it('정적 이미지·아이콘·JSON·XML·텍스트 에셋에 명시적 Cache-Control을 설정한다', () => {
    const longLivedAssets = ['/images/*', '/og/*', '/og-default.png', '/favicon.svg', '/apple-touch-icon.png'];
    for (const path of longLivedAssets) {
      expect(rules.get(path)?.get('Cache-Control'), `${path} Cache-Control`).toBe(
        'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
      );
    }

    expect(rules.get('/models.json')?.get('Cache-Control')).toBe(
      'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
    );
    expect(rules.get('/sitemap.xml')?.get('Cache-Control')).toBe('public, max-age=3600, s-maxage=86400');
    expect(rules.get('/robots.txt')?.get('Cache-Control')).toBe('public, max-age=3600, s-maxage=86400');
  });

  it('/version.json은 배포 버전 폴링이 항상 재검증되도록 Cache-Control을 설정한다', () => {
    const versionCacheControl = rules.get('/version.json')?.get('Cache-Control') ?? '';
    const directives = versionCacheControl
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean);
    const alwaysRevalidates =
      directives.includes('no-cache') ||
      (directives.includes('max-age=0') && directives.includes('must-revalidate'));
    expect(alwaysRevalidates, `/version.json Cache-Control must enforce revalidation: "${versionCacheControl}"`).toBe(
      true,
    );
  });

  it('해시가 없는 정적 에셋에는 immutable을 사용하지 않는다', () => {
    const unhashedAssetPaths = [
      '/images/*',
      '/og/*',
      '/og-default.png',
      '/favicon.svg',
      '/apple-touch-icon.png',
      '/models.json',
      '/sitemap.xml',
      '/robots.txt',
      '/version.json',
    ];
    for (const path of unhashedAssetPaths) {
      const cacheControl = rules.get(path)?.get('Cache-Control');
      expect(cacheControl, `${path} must define Cache-Control`).toBeDefined();
      expect(cacheControl?.toLowerCase(), `${path} must not use immutable`).not.toContain('immutable');
    }
  });

  it('정적 페이지(index, methodology, 404)가 export const prerender = true를 유지한다', () => {
    for (const page of ['index.astro', 'methodology.astro', '404.astro']) {
      const source = readFileSync(new URL(`../../src/pages/${page}`, import.meta.url), 'utf8');
      expect(source, `${page} must export prerender = true`).toMatch(/^\s*export\s+const\s+prerender\s*=\s*true\s*;?\s*$/m);
    }
  });

  it('테마 초기화가 CSP-safe 외부 정적 스크립트로만 동작한다(인라인 본문 없음)', () => {
    const layout = readFileSync(new URL('../../src/layouts/BaseLayout.astro', import.meta.url), 'utf8');
    expect(layout).toMatch(/<script\s+is:inline\s+src="\/theme-init\.js"\s*><\/script>/);
    expect(layout).not.toMatch(/dataset\.theme\s*=/);
  });
});
