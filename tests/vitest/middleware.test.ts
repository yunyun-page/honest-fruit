import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getSecurityHeaders, HSTS, onRequest } from '../../src/middleware';

function parseCloudflareHeaders(content: string): Map<string, Record<string, string>> {
  const rules = new Map<string, Record<string, string>>();
  let currentPath: string | null = null;

  for (const rawLine of content.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (!/^\s/.test(rawLine)) {
      currentPath = trimmed;
      if (!rules.has(currentPath)) {
        rules.set(currentPath, {});
      }
      continue;
    }

    if (!currentPath) {
      throw new Error(`경로 규칙 없이 헤더가 선언되었습니다: ${rawLine}`);
    }
    const separatorIndex = trimmed.indexOf(':');
    if (separatorIndex === -1) {
      throw new Error(`잘못된 _headers 형식입니다: ${rawLine}`);
    }
    const name = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim();
    rules.get(currentPath)![name] = value;
  }

  return rules;
}

type MiddlewareContext = Parameters<typeof onRequest>[0];

function makeContext(url: string, headers?: HeadersInit): MiddlewareContext {
  return {
    url: new URL(url),
    request: new Request(url, { headers }),
  } as MiddlewareContext;
}

describe('보안 헤더 미들웨어', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('전 응답에 보안 헤더와 CSP를 설정한다', async () => {
    const response = (await onRequest({} as MiddlewareContext, async () => new Response('ok'))) as Response;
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

  it('다음 핸들러의 응답 본문을 그대로 통과시킨다', async () => {
    const response = (await onRequest({} as MiddlewareContext, async () => new Response('ok'))) as Response;
    expect(await response.text()).toBe('ok');
  });

  it('public/_headers의 /* 규칙이 src/middleware.ts 프로덕션 보안 헤더와 정확히 일치한다', () => {
    const headersPath = fileURLToPath(new URL('../../public/_headers', import.meta.url));
    const content = readFileSync(headersPath, 'utf8');
    const rules = parseCloudflareHeaders(content);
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
    expect(scriptSrc).toBeDefined();
    expect(scriptSrc).not.toContain('unsafe-inline');
  });

  it('프로덕션 HTTPS 요청에는 preload 없는 HSTS 헤더를 설정한다', async () => {
    vi.stubEnv('PROD', true);
    const response = (await onRequest(
      makeContext('https://honestfruit.yunyun.page/'),
      async () => new Response('ok'),
    )) as Response;
    const hsts = response.headers.get('strict-transport-security');
    expect(hsts).toBe('max-age=31536000; includeSubDomains');
    expect(hsts).not.toContain('preload');
  });

  it('프로덕션에서 X-Forwarded-Proto가 https인 비-루프백 요청에도 HSTS 헤더를 설정한다', async () => {
    vi.stubEnv('PROD', true);
    const response = (await onRequest(
      makeContext('http://honestfruit.yunyun.page/compare/mbp-14-m6-vs-mbp-14-m5', {
        'x-forwarded-proto': 'https',
      }),
      async () => new Response('ok'),
    )) as Response;
    expect(response.headers.get('strict-transport-security')).toBe('max-age=31536000; includeSubDomains');
  });

  it('프로덕션이라도 평문 HTTP 요청이나 루프백 호스트에는 HSTS 헤더를 설정하지 않는다', async () => {
    vi.stubEnv('PROD', true);
    const plainHttp = (await onRequest(
      makeContext('http://honestfruit.yunyun.page/'),
      async () => new Response('ok'),
    )) as Response;
    expect(plainHttp.headers.get('strict-transport-security')).toBeNull();

    const loopbackIp = (await onRequest(
      makeContext('http://127.0.0.1:4321/', { 'x-forwarded-proto': 'https' }),
      async () => new Response('ok'),
    )) as Response;
    expect(loopbackIp.headers.get('strict-transport-security')).toBeNull();

    const localhost = (await onRequest(
      makeContext('https://localhost:4321/'),
      async () => new Response('ok'),
    )) as Response;
    expect(localhost.headers.get('strict-transport-security')).toBeNull();
  });

  it('비-프로덕션 환경에서는 HTTPS 요청에도 HSTS 헤더를 설정하지 않는다', async () => {
    vi.stubEnv('PROD', false);
    const response = (await onRequest(
      makeContext('https://honestfruit.yunyun.page/'),
      async () => new Response('ok'),
    )) as Response;
    expect(response.headers.get('strict-transport-security')).toBeNull();
  });

  it('다음 핸들러가 설정한 Cache-Control 헤더를 덮어쓰지 않고 보존한다', async () => {
    const cacheControl = 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800';
    const response = (await onRequest(
      {} as Parameters<typeof onRequest>[0],
      async () => new Response('ok', { headers: { 'Cache-Control': cacheControl } }),
    )) as Response;
    expect(response.headers.get('cache-control')).toBe(cacheControl);
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  });
});
