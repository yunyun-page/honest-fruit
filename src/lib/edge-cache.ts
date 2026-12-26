/**
 * 비교 페이지 엣지 캐시 정책.
 * Astro 7 Route Caching(`@astrojs/cloudflare/cache`의 cacheCloudflare)이
 * `Cloudflare-CDN-Cache-Control` / `Cache-Tag` 헤더를 만들고, 브라우저에는
 * 아래 COMPARE_CACHE_CONTROL을 그대로 내려보낸다.
 */
export const COMPARE_CACHE_CONTROL = 'public, max-age=300, s-maxage=86400, stale-while-revalidate=604800';
export const COMPARE_EDGE_MAX_AGE_SECONDS = 86400;
export const COMPARE_EDGE_SWR_SECONDS = 604800;

/**
 * 캐시 태그에 빌드 버전을 포함한다.
 * Cloudflare Workers 캐시는 기본적으로 Worker 버전을 캐시 키에 포함하지만
 * (wrangler.jsonc의 cross_version_cache=false), 배포 단위 무효화/디버깅을 위해
 * 빌드 버전 태그도 함께 붙인다.
 */
export function compareCacheTags(buildVersion: string): string[] {
  return ['compare', `build:${buildVersion}`];
}

/**
 * 1:1 비교 페이지 캐시 가능 여부.
 * 정상 GET/HEAD 응답 중 쿼리 파라미터가 없는 요청만 캐시한다.
 * 404/3xx/5xx 응답은 페이지에서 `Astro.cache.set(false)`로 차단한다.
 */
export function isCacheablePairRequest(url: URL, method: string): boolean {
  const normalizedMethod = method.toUpperCase();
  if (normalizedMethod !== 'GET' && normalizedMethod !== 'HEAD') return false;
  return url.search === '';
}

/**
 * 다중 비교 페이지 캐시 가능 여부.
 * `ids` 단일 쿼리만 허용하며, ids 외 파라미터나 중복 ids 파라미터가 붙은
 * 이상 요청은 캐시하지 않는다.
 */
export function isCacheableMultiRequest(url: URL, method: string): boolean {
  const normalizedMethod = method.toUpperCase();
  if (normalizedMethod !== 'GET' && normalizedMethod !== 'HEAD') return false;
  const keys = [...new Set(url.searchParams.keys())];
  if (keys.length !== 1 || keys[0] !== 'ids') return false;
  const values = url.searchParams.getAll('ids');
  return values.length === 1 && values[0].trim().length > 0;
}
