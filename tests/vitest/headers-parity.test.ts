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

  it('정적 페이지(index, methodology, 404)가 export const prerender = true를 유지한다', () => {
    for (const page of ['index.astro', 'methodology.astro', '404.astro']) {
      const source = readFileSync(new URL(`../../src/pages/${page}`, import.meta.url), 'utf8');
      expect(source, `${page} must export prerender = true`).toMatch(/^\s*export\s+const\s+prerender\s*=\s*true\s*;?\s*$/m);
    }
  });
});
