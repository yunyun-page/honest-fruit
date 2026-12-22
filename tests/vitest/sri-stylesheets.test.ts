import { describe, expect, it } from 'vitest';
import { BASE_URL } from './global-setup';

const ROUTES = [
  { path: '/', expectedStatus: 200 },
  { path: '/compare/mbp-14-m6-vs-mbp-14-m5', expectedStatus: 200 },
  { path: '/methodology', expectedStatus: 200 },
  { path: '/nonexistent-sri-check-404', expectedStatus: 404 },
] as const;

describe('외부 스타일시트 버전 고정 및 SRI 검증', () => {
  for (const { path, expectedStatus } of ROUTES) {
    it(`${path} 응답의 모든 외부 스타일시트에 유효한 SRI 해시, crossorigin="anonymous", 고정 버전이 포함된다`, async () => {
      const response = await fetch(`${BASE_URL}${path}`);
      expect(response.status).toBe(expectedStatus);
      const html = await response.text();

      const linkTags = html.match(/<link\b[^>]*>/gi) || [];
      const extStylesheets = linkTags.filter(
        (tag) =>
          /\brel\s*=\s*["']?stylesheet["']?/i.test(tag) &&
          /\bhref\s*=\s*["']https?:\/\//i.test(tag),
      );

      expect(extStylesheets.length).toBeGreaterThanOrEqual(2);

      for (const tag of extStylesheets) {
        const hasIntegrity = /\bintegrity\s*=\s*["']sha(?:256|384|512)-[A-Za-z0-9+/=]+["']/i.test(tag);
        const hasCrossorigin = /\bcrossorigin\s*=\s*["']anonymous["']/i.test(tag);
        expect(hasIntegrity, `missing/invalid integrity on ${tag}`).toBe(true);
        expect(hasCrossorigin, `missing crossorigin="anonymous" on ${tag}`).toBe(true);

        const hrefMatch = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i);
        expect(hrefMatch, `missing href on ${tag}`).not.toBeNull();
        const href = hrefMatch![1];

        if (href.includes('cdn.jsdelivr.net/gh/')) {
          expect(href, `jsDelivr GitHub URL must pin a 40-char commit SHA: ${href}`).toMatch(
            /@[0-9a-f]{40}\//,
          );
          expect(href, `mutable git tag must not be used: ${href}`).not.toContain('@v1.3.9');
        }

        if (href.includes('cdn.jsdelivr.net/npm/')) {
          expect(href, `jsDelivr npm URL must pin an exact semver: ${href}`).toMatch(
            /@\d+\.\d+\.\d+\//,
          );
          expect(href, `floating major tag must not be used: ${href}`).not.toMatch(/@5\//);
        }
      }
    });
  }
});
