// @ts-check
import { execFile, execFileSync } from 'node:child_process';
import path from 'node:path';
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import { cacheCloudflare } from '@astrojs/cloudflare/cache';

/**
 * src/data/groups/*.ts, catalog.ts, summaries.ts 변경 시
 * src/data/compare-routing-index.ts 를 dev·build 모두에서 자동 동기화한다.
 */
function syncCompareIndexPlugin() {
  const rootDir = process.cwd();
  const dataDir = path.join(rootDir, 'src/data');
  const generatedFile = path.join(dataDir, 'compare-routing-index.ts');
  const tsxCli = path.join(rootDir, 'node_modules/tsx/dist/cli.mjs');
  const scriptPath = path.join(rootDir, 'scripts/generate-compare-index.ts');
  let syncedOnBuildStart = false;
  let debounceTimer = /** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined);
  let asyncSyncRunning = false;
  let asyncSyncPending = false;

  const syncIndex = () => {
    execFileSync(process.execPath, [tsxCli, scriptPath], {
      cwd: rootDir,
      stdio: 'inherit',
    });
  };

  const syncIndexAsync = () => {
    if (asyncSyncRunning) {
      asyncSyncPending = true;
      return;
    }
    asyncSyncRunning = true;
    execFile(process.execPath, [tsxCli, scriptPath], { cwd: rootDir }, (error, stdout, stderr) => {
      if (stdout) process.stdout.write(stdout);
      if (stderr) process.stderr.write(stderr);
      if (error) console.error('[compare-index] 자동 동기화 실패:', error.message);
      asyncSyncRunning = false;
      if (asyncSyncPending) {
        asyncSyncPending = false;
        syncIndexAsync();
      }
    });
  };

  return {
    name: 'honest-fruit-sync-compare-index',
    buildStart() {
      if (syncedOnBuildStart) return;
      syncedOnBuildStart = true;
      syncIndex();
    },
    configureServer(/** @type {import('vite').ViteDevServer} */ server) {
      const isWatchedDataFile = (/** @type {string} */ file) => {
        const resolved = path.resolve(file);
        if (resolved === generatedFile) return false;
        return resolved.startsWith(`${dataDir}${path.sep}`) && resolved.endsWith('.ts');
      };
      const onDataChange = (/** @type {string} */ file) => {
        if (!isWatchedDataFile(file)) return;
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          debounceTimer = undefined;
          syncIndexAsync();
        }, 150);
      };
      server.watcher.on('change', onDataChange);
      server.watcher.on('add', onDataChange);
      server.watcher.on('unlink', onDataChange);
    },
  };
}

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

// https://astro.build/config
export default defineConfig({
  site,
  output: 'server',
  // 서버 코드에서 Astro.session을 사용하지 않으므로 미사용 SESSION KV 바인딩과 세션 드라이버 청크를 비활성화한다.
  session: false,
  adapter: cloudflare({ imageService: 'passthrough' }),
  cache: {
    provider: cacheCloudflare(),
  },
  vite: {
    plugins: [syncCompareIndexPlugin()],
    build: {
      // 페이지 스크립트를 인라인하지 않고 항상 외부 번들 파일로 낸다(CSP script-src에 'unsafe-inline' 불필요).
      assetsInlineLimit: 0,
      // 번들 소스맵을 만들지 않는다(dist 비대화 방지).
      sourcemap: false,
    },
    environments: {
      ssr: {
        build: {
          rolldownOptions: {
            output: {
              // Astro 7 SSR 빌드의 minify: false 기본값을 재정의해 Cloudflare Worker 번들 크기를 줄인다.
              minify: true,
              comments: false,
            },
          },
        },
      },
    },
  },
});
