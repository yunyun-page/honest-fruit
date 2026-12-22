import type { APIRoute } from 'astro';
import { models } from '../data/models';
import { CHECKED_AT } from '../data/constants';

/** 정적 JSON 데이터셋. 스키마 검증을 통과한 모델만 노출합니다. */
export const prerender = true;

export const GET: APIRoute = () =>
  new Response(JSON.stringify({ checked_at: CHECKED_AT, models }), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
