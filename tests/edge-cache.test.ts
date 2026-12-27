import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMPARE_CACHE_CONTROL,
  COMPARE_EDGE_MAX_AGE_SECONDS,
  COMPARE_EDGE_SWR_SECONDS,
  compareCacheTags,
  isCacheablePairRequest,
} from '../src/lib/edge-cache';

test('비교 페이지 엣지 캐시 상수와 태그는 일관성을 유지한다', () => {
  assert.equal(COMPARE_EDGE_MAX_AGE_SECONDS, 86400);
  assert.equal(COMPARE_EDGE_SWR_SECONDS, 604800);
  assert.ok(COMPARE_CACHE_CONTROL.includes(`s-maxage=${COMPARE_EDGE_MAX_AGE_SECONDS}`));
  assert.ok(COMPARE_CACHE_CONTROL.includes(`stale-while-revalidate=${COMPARE_EDGE_SWR_SECONDS}`));
  assert.deepEqual(compareCacheTags('abc12345'), ['compare', 'build:abc12345']);
});

test('isCacheablePairRequest는 추적 쿼리 유무와 무관하게 GET/HEAD만 허용한다', () => {
  const plain = new URL('https://honestfruit.yunyun.page/compare/mbp-14-m6-vs-mbp-14-m5');
  const withUtm = new URL('https://honestfruit.yunyun.page/compare/mbp-14-m6-vs-mbp-14-m5?utm_source=x&fbclid=123');

  assert.equal(isCacheablePairRequest(plain, 'GET'), true);
  assert.equal(isCacheablePairRequest(plain, 'head'), true);
  assert.equal(isCacheablePairRequest(withUtm, 'GET'), true);
  assert.equal(isCacheablePairRequest(withUtm, 'HEAD'), true);

  for (const method of ['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
    assert.equal(isCacheablePairRequest(plain, method), false, method);
  }
});
