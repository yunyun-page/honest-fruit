import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { getSecurityHeaders, onRequest } from '../../src/middleware';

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

describe('보안 헤더 미들웨어', () => {
  it('전 응답에 보안 헤더와 CSP를 설정한다', async () => {
    const response = (await onRequest({} as Parameters<typeof onRequest>[0], async () => new Response('ok'))) as Response;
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
    const response = (await onRequest({} as Parameters<typeof onRequest>[0], async () => new Response('ok'))) as Response;
    expect(await response.text()).toBe('ok');
  });

  it('public/_headers의 /* 규칙이 src/middleware.ts 프로덕션 보안 헤더와 정확히 일치한다', () => {
    const headersPath = fileURLToPath(new URL('../../public/_headers', import.meta.url));
    const content = readFileSync(headersPath, 'utf8');
    const rules = parseCloudflareHeaders(content);
    const globalHeaders = rules.get('/*');

    expect(globalHeaders).toBeDefined();
    expect(globalHeaders).toEqual(getSecurityHeaders(true));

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
});
