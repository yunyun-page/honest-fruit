// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import { BUILD_VERSION } from './src/lib/version';

/** 기본 프로덕션 도메인. PUBLIC_SITE_URL 미설정 시 사용한다. */
const DEFAULT_SITE = 'https://honestfruit.yunyun.page';

const rawSite = process.env.PUBLIC_SITE_URL?.trim();
const site = rawSite || DEFAULT_SITE;
const isProductionBuild = process.argv.includes('build');

let siteHost;
try {
  siteHost = new URL(site).hostname;
} catch {
  throw new Error(`[HonestFruit] PUBLIC_SITE_URL이 올바른 URL이 아닙니다: ${site}`);
}

const isExampleOrLocalHost =
  siteHost === 'example.com' ||
  siteHost.endsWith('.example.com') ||
  siteHost === 'localhost';

// 프로덕션 빌드에서 PUBLIC_SITE_URL 미설정 또는 예시/로컬 도메인 사용을 감지한다.
// SITE_URL_STRICT=1 이면 경고 대신 빌드를 실패시킨다(CI 용).
if (isProductionBuild && (!rawSite || isExampleOrLocalHost)) {
  const message = !rawSite
    ? `PUBLIC_SITE_URL이 설정되지 않아 기본 도메인(${DEFAULT_SITE})을 사용합니다.`
    : `PUBLIC_SITE_URL이 예시/로컬 도메인(${site})입니다. 배포 전에 실제 도메인을 설정하세요.`;
  if (process.env.SITE_URL_STRICT === '1') {
    throw new Error(`[HonestFruit] ${message}`);
  }
  console.warn(`\n\x1b[33m⚠ [HonestFruit] ${message}\x1b[0m\n`);
}

/**
 * 프로덕션 빌드 시점에만 모델 카탈로그 해시(BUILD_VERSION)를
 * `__BUILD_VERSION__` 상수로 주입한다.
 * dev/vitest/tsx 환경에서는 플러그인이 적용되지 않아 런타임 폴백이 동작한다.
 * @returns {import('vite').Plugin}
 */
function injectBuildVersionPlugin() {
  return {
    name: 'honest-fruit-inject-build-version',
    apply: 'build',
    config() {
      return {
        define: {
          __BUILD_VERSION__: JSON.stringify(BUILD_VERSION),
        },
      };
    },
  };
}

// https://astro.build/config
export default defineConfig({
  site,
  output: 'server',
  adapter: cloudflare({ imageService: 'passthrough' }),
  vite: {
    plugins: [injectBuildVersionPlugin()],
    build: {
      // 페이지 스크립트를 인라인하지 않고 항상 외부 번들 파일로 낸다(CSP script-src에 'unsafe-inline' 불필요).
      assetsInlineLimit: 0,
      // 번들 소스맵을 만들지 않는다(dist 비대화 방지).
      sourcemap: false,
    },
  },
});
