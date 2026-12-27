import type { APIRoute } from 'astro';
import { BUILD_VERSION } from '../data/compare-routing-index';

/**
 * 배포 빌드 식별용 경량 엔드포인트.
 * 모델 데이터셋 내용으로 해시를 계산해, 값이 바뀌면 클라이언트가 업데이트를 감지합니다.
 */
export const prerender = true;

export const GET: APIRoute = () =>
  new Response(JSON.stringify({ version: BUILD_VERSION }, null, 2), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });