import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getSecurityHeaders, HSTS, onRequest } from '../../src/middleware';
import { COMPARE_CACHE_CONTROL } from '../../src/lib/edge-cache';

/** Cloudflare Static Assets `_headers` 파일을 경로별 헤더 맵으로 파싱한다. */
function parseCloudflareHeaders(content: string): Map<string, Record<string, string>> {
  const rules = new Map<string, Record<string, string>>();
  let currentPath: string | null = null;

  for (const rawLine of content.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (!/^\s/.test(rawLine)) {
      currentPath = trimmed;
      if (!rules.has(currentPath)) rules.set(currentPath, {});
      continue;
    }

    if (!currentPath) throw new Error(`경로 규칙 없이 헤더가 선언되었습니다: ${rawLine}`);
    const separatorIndex = trimmed.indexOf(':');
    if (separatorIndex === -1) throw new Error(`잘못된 _headers 형식입니다: ${rawLine}`);
    const name = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim();
    rules.get(currentPath)![name] = value;
  }

  return rules;
}

function parseMaxAge(cacheControl: string, directive: 'max-age' | 's-maxage'): number | null {
  const match = new RegExp(`(?:^|,\\s*)${directive}=(\\d+)(?:\\s*,|$)`, 'i').exec(cacheControl);
  return match ? Number(match[1]) : null;
}

type MiddlewareContext = Parameters<typeof onRequest>[0];

function makeContext(url: string, headers?: HeadersInit): MiddlewareContext {
  return {
    url: new URL(url),
    request: new Request(url, { headers }),
  } as MiddlewareContext;
}

describe('보안 헤더 미들웨어 및 Cloudflare Static Assets _headers 정책', () => {
  const headersPath = fileURLToPath(new URL('../../public/_headers', import.meta.url));
  const rules = parseCloudflareHeaders(readFileSync(headersPath, 'utf8'));

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('전 응답에 보안 헤더와 CSP를 설정하고 응답 본문을 그대로 통과시킨다', async () => {
    const response = (await onRequest({} as MiddlewareContext, async () => new Response('ok'))) as Response;
    expect(await response.text()).toBe('ok');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    expect(response.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    expect(response.headers.get('permissions-policy')).toContain('camera=()');
    const csp = response.headers.get('content-security-policy') ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(csp).toContain("form-action 'self'");
  });

  it('public/_headers의 /* 규칙이 src/middleware.ts 프로덕션 보안 헤더와 HSTS까지 정확히 일치한다', () => {
    const globalHeaders = rules.get('/*');
    expect(globalHeaders).toBeDefined();
    expect(globalHeaders).toEqual({
      ...getSecurityHeaders(true),
      'Strict-Transport-Security': HSTS,
    });

    const headerNamesLower = Object.keys(globalHeaders!).map((name) => name.toLowerCase());
    expect(headerNamesLower).not.toContain('cache-control');

    const csp = globalHeaders!['Content-Security-Policy'] ?? '';
    const scriptSrc = csp
      .split(';')
      .map((directive) => directive.trim())
      .find((directive) => directive.startsWith('script-src '));
    expect(scriptSrc).toBe("script-src 'self' https://static.cloudflareinsights.com");
    expect(scriptSrc).not.toContain('unsafe-inline');
  });

  it('프로덕션 HTTPS 및 X-Forwarded-Proto: https 비-루프백 요청에 preload 없는 HSTS를 설정한다', async () => {
    vi.stubEnv('PROD', true);
    const direct = (await onRequest(
      makeContext('https://honestfruit.yunyun.page/'),
      async () => new Response('ok'),
    )) as Response;
    expect(direct.headers.get('strict-transport-security')).toBe(HSTS);
    expect(direct.headers.get('strict-transport-security')).not.toContain('preload');

    const proxied = (await onRequest(
      makeContext('http://honestfruit.yunyun.page/compare/mbp-14-m6-vs-mbp-14-m5', {
        'x-forwarded-proto': 'https',
      }),
      async () => new Response('ok'),
    )) as Response;
    expect(proxied.headers.get('strict-transport-security')).toBe(HSTS);
  });

  it('평문 HTTP, 루프백 호스트, 비-프로덕션 환경에서는 HSTS를 설정하지 않는다', async () => {
    vi.stubEnv('PROD', true);
    for (const [url, headers] of [
      ['http://honestfruit.yunyun.page/', undefined],
      ['http://127.0.0.1:4321/', { 'x-forwarded-proto': 'https' }],
      ['https://localhost:4321/', undefined],
    ] as const) {
      const response = (await onRequest(makeContext(url, headers), async () => new Response('ok'))) as Response;
      expect(response.headers.get('strict-transport-security')).toBeNull();
    }

    vi.stubEnv('PROD', false);
    const devRes = (await onRequest(
      makeContext('https://honestfruit.yunyun.page/'),
      async () => new Response('ok'),
    )) as Response;
    expect(devRes.headers.get('strict-transport-security')).toBeNull();
  });

  it('다음 핸들러가 설정한 Cache-Control 헤더를 덮어쓰지 않고 보존한다', async () => {
    const response = (await onRequest(
      {} as MiddlewareContext,
      async () => new Response('ok', { headers: { 'Cache-Control': COMPARE_CACHE_CONTROL } }),
    )) as Response;
    expect(response.headers.get('cache-control')).toBe(COMPARE_CACHE_CONTROL);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('프리렌더 페이지와 정적 에셋은 캐시 정책 불변식을 만족하고 /theme-init.js도 캐시된다', () => {
    expect(rules.get('/_astro/*')?.['Cache-Control']).toBe('public, max-age=31536000, immutable');
    expect(rules.get('/404')?.['Cache-Control']).toContain('must-revalidate');

    const cachedStaticPaths = [
      '/',
      '/methodology',
      '/images/*',
      '/og/*',
      '/og-default.png',
      '/favicon.svg',
      '/apple-touch-icon.png',
      '/theme-init.js',
      '/models.json',
      '/sitemap.xml',
      '/robots.txt',
    ];
    for (const assetPath of cachedStaticPaths) {
      const cc = rules.get(assetPath)?.['Cache-Control'] ?? '';
      expect(cc, `${assetPath} must be public`).toContain('public');
      expect((parseMaxAge(cc, 'max-age') ?? 0) > 0, `${assetPath} max-age > 0: "${cc}"`).toBe(true);
      expect((parseMaxAge(cc, 's-maxage') ?? 0) > 0, `${assetPath} s-maxage > 0: "${cc}"`).toBe(true);
      expect(cc.toLowerCase(), `${assetPath} must not use immutable`).not.toContain('immutable');
    }

    const versionCc = rules.get('/version.json')?.['Cache-Control'] ?? '';
    const directives = versionCc.split(',').map((d) => d.trim().toLowerCase()).filter(Boolean);
    const alwaysRevalidates =
      directives.includes('no-cache') ||
      (directives.includes('max-age=0') && directives.includes('must-revalidate'));
    expect(alwaysRevalidates, `/version.json must revalidate: "${versionCc}"`).toBe(true);
    expect(versionCc.toLowerCase()).not.toContain('immutable');
  });

  it('정적 페이지(index, methodology, 404)가 prerender = true를 유지하고 테마 초기화는 CSP-safe 외부 파일이다', () => {
    for (const page of ['index.astro', 'methodology.astro', '404.astro']) {
      const source = readFileSync(new URL(`../../src/pages/${page}`, import.meta.url), 'utf8');
      expect(source, `${page} must export prerender = true`).toMatch(/^\s*export\s+const\s+prerender\s*=\s*true\s*;?\s*$/m);
    }

    const layout = readFileSync(new URL('../../src/layouts/BaseLayout.astro', import.meta.url), 'utf8');
    expect(layout).toMatch(/<script\s+is:inline\s+src="\/theme-init\.js"\s*><\/script>/);
    expect(layout).not.toMatch(/dataset\.theme\s*=/);
  });
});
