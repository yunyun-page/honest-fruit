import { defineMiddleware } from 'astro:middleware';

/**
 * 전 응답 공통 보안 헤더.
 * CSP 허용 목록 근거: 자체 에셋(_astro 번들·이미지), Pretendard·JetBrains Mono 폰트(jsDelivr, 버전 고정 및 SRI 검증),
 * 헤더 이중 로고용 허브 로고 이미지(yunyun.page/logo-mark.svg·favicon.svg, img-src만),
 * Cloudflare 에지 주입 웹 분석 비콘(static.cloudflareinsights.com, 전송은 cloudflareinsights.com).
 * 인라인 이벤트 핸들러와 인라인 스크립트는 쓰지 않는다(페이지 스크립트는 전부 외부 번들).
 * style-src의 'unsafe-inline'은 막대 너비 등 style 속성 인라인 표기에만 쓴다.
 * 개발 환경에서만 Vite HMR 프리앰블(인라인 모듈) 때문에 script-src에 'unsafe-inline'을 더한다.
 */
export function buildCsp(isProd: boolean): string {
  const scriptSrc = isProd
    ? "script-src 'self' https://static.cloudflareinsights.com"
    : "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com";
  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
    "font-src 'self' https://cdn.jsdelivr.net data:",
    "img-src 'self' data: blob: https://yunyun.page",
    "connect-src 'self' https://cloudflareinsights.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join('; ');
}

export const PRODUCTION_SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': buildCsp(true),
};

export function getSecurityHeaders(isProd: boolean): Readonly<Record<string, string>> {
  return {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': buildCsp(isProd),
  };
}

const SECURITY_HEADERS = getSecurityHeaders(import.meta.env.PROD);

export const HSTS = 'max-age=31536000; includeSubDomains';
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

function isLoopbackHost(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return LOOPBACK_HOSTS.has(normalized) || normalized.endsWith('.localhost');
}

function resolveRequestUrl(context: { url?: URL; request?: Request }): URL | null {
  if (context.url instanceof URL) return context.url;
  if (context.request?.url) {
    try {
      return new URL(context.request.url);
    } catch {
      return null;
    }
  }
  return null;
}

function shouldApplyHsts(context: { url?: URL; request?: Request }): boolean {
  if (!import.meta.env.PROD) return false;

  const url = resolveRequestUrl(context);
  if (!url || isLoopbackHost(url.hostname)) return false;

  if (url.protocol === 'https:') return true;

  const forwardedProto = context.request?.headers?.get('x-forwarded-proto');
  if (!forwardedProto) return false;
  return forwardedProto.split(',')[0]?.trim().toLowerCase() === 'https';
}

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(name, value);
  }
  if (shouldApplyHsts(context)) {
    response.headers.set('Strict-Transport-Security', HSTS);
  }
  return response;
});
