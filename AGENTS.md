Last updated: 2026-12-26 | Base commit: 9111b51

# HonestFruit 에이전트 지도

## Project Overview
Apple 기기의 공식 사양과 출처가 확인된 실측값을 비교하는 정적+SSR 사이트(`https://honestfruit.yunyun.page`, Cloudflare Workers). 스택: Astro 7 + `@astrojs/cloudflare`(output server, session 비활성) + zod 스키마 + Vitest/node:test 이중 테스트. 확인되지 않은 수치는 `미측정`으로 표시하고 빈 값을 `0`으로 대체하지 않는 것이 최우선 규칙.

## Directory Map
| 경로 | 역할 |
| :--- | :--- |
| `src/pages/` | 라우트. 홈(`index.astro`), `/methodology`, `/404`, 정적 생성 엔드포인트(`models.json.ts` 등)는 `prerender = true`, `/compare/[pair].astro`만 SSR(`prerender = false`) |
| `src/layouts/BaseLayout.astro` | 공용 헤더/푸터/테마 토글, CSP-safe `<script is:inline src="/theme-init.js">` |
| `src/data/` | 모델 카탈로그·그룹·요약. `models.ts` 진입, `groups/`, `summaries/` 분할, `compare-routing-index.ts`는 생성 파일 |
| `src/styles/` | `#26` 분할 CSS: `base.css`(공통)+라우트별(`home.css` 등). 단일 `src/styles.css`는 폐기 |
| `src/scripts/` | 클라이언트 스크립트(`home.ts`, `theme.ts`, `compare.ts`, `fonts.ts`, `version-toast.ts`) |
| `src/lib/` | 비교·판정·포맷터·버전 로직(SSR/빌드 타임 공용) |
| `tests/` | `tests/*.test.ts`(node:test: 단위·엔드포인트·프로덕션 번들)와 `tests/vitest/`(Vitest `unit`/`ssr` 프로젝트 분리, `ssr`만 dev 서버 사용) |
| `scripts/` | 데이터 검증·OG 생성·인덱스 생성 등 빌드/유지보수 스크립트 |
| `public/` | 정적 에셋 + `_headers`(Cloudflare 헤더 규칙) |

## Core Entry Points
- `astro.config.mjs` — 빌드 설정, CSP/외부 번들 정책, `compare-routing-index` 자동 동기화 플러그인
- `wrangler.jsonc` — Worker명 `honest-fruit`, 라우트 `honestfruit.yunyun.page`(custom_domain, zone `yunyun.page`), `workers_dev: false`
- `src/middleware.ts` — 보안 헤더(CSP/HSTS) + 리디렉션 미들웨어
- `src/pages/compare/[pair].astro` — 비교 라우트(동적 모듈 로드)
- `src/data/models.ts` + `src/schemas/device.ts` — 모델 데이터와 Zod 스키마
- `.github/workflows/deploy.yml` — validate + deploy 워크플로우

## Commands (package.json 기준)
- 설치/검증: `npm ci`, `npm run check`(Astro+TS), `npm run validate:data`
- 테스트: `npm test`(node:test, `tests/*.test.ts`), `npm run test:vitest`(Vitest)
- 생성 스크립트: `npm run generate:compare-index`, `npm run generate:og`, `npm run generate:icons`, `npm run update:identifiers`, `npm run fetch:images`
- 빌드/배포: `npm run build`(prebuild: validate:data + generate:og), `npm run deploy`(`wrangler deploy`), `npm run generate-types`(`wrangler types`)
- 개발: `npm run dev`, `npm run preview`

## Do Not Scan / Do Not Edit
- 탐색 금지(대용량/자동 생성): `node_modules/`, `.git/`, `dist/`, `.astro/`, `.wrangler/`, `public/images/`, `public/og/pairs/`(Git 무시), `.playwright-mcp/`, `.stitch/`
- 자동 생성 산출물(직접 수정 금지, 생성기로 재생성): `src/data/compare-routing-index.ts`(`npm run generate:compare-index`, dev/build에서 자동 동기화), `scripts/og-manifest.json`(`generate:og`, 빌드 시 갱신될 수 있어 커밋 전 diff 확인), `scripts/apple-identifier-raw.json`(Git 무시), `worker-configuration.d.ts`(Git 무시)
- 민감 파일: `.env*`(`.env.example` 제외), 시크릿/토큰 절대 커밋 금지

## Key Conventions & Gotchas
- 프로덕션 CSP는 `script-src 'self' https://static.cloudflareinsights.com`(인라인 스크립트/핸들러 금지). Vite `assetsInlineLimit: 0`으로 페이지 스크립트는 항상 외부 번들. 인라인 초기화가 필요하면 `public/theme-init.js` 같은 same-origin 정적 파일 + `<script is:inline src>`만.
- 홈 카드는 `<button type="button" class="home-link">`(WCAG 4.1.2). 선택 뱃지는 마크업 `<span class="device-badge" data-badge>` 재사용, 없으면 지연 생성/제거. 비활성 카드는 `span.home-link.disabled`. 클릭은 `.home-groups` 위임.
- `src/scripts/home.ts`는 최초 상호작용 시 지연 인덱스 구성·위임 클릭·정렬 메타데이터 지연 캐싱이 핵심 최적화. 회귀 테스트(`tests/home.test.ts`)가 querySelector/closest/dataset 호출 수를 단언하므로 셀렉터/탐색 구조 변경 시 같이 맞춰야 함.
- `src/styles.css` 단일 파일은 `src/styles/` 분할로 폐기됨. 새 규칙은 `base.css`(공통 토큰) 또는 라우트별 CSS에만 추가. 프로덕션 번들 회귀 테스트(`tests/production-bundle.test.ts`)가 라우트별 CSS 청크·용량 상한을 단언.
- `PUBLIC_SITE_URL` 미설정/예시/로컬 도메인에서 프로덕션 빌드(`astro build`)는 경고, `SITE_URL_STRICT=1`이면 실패. CI는 `SITE_URL_STRICT=1` 고정.
- 테스트 전제: `npm test`의 `tests/production-bundle.test.ts`는 프로덕션 `dist/server/` 번들 크기·minify·세션·엣지 캐시·Zod 미포함·동적 그룹 청크·CSS 분할을 단언(`HONEST_FRUIT_REUSE_DIST=1`일 때 기존 `dist/` 재사용). Vitest `ssr` 프로젝트만 `tests/vitest/global-setup.ts`로 dev 서버를 띄우고, `unit` 프로젝트는 `astro:middleware` 스텁(`tests/vitest/stubs/`)을 사용.
- 데이터 추가는 `src/schemas/device.ts` 스키마 → `src/data/models.ts`, 요약은 `src/data/summaries/`, 검증 기준일은 `src/data/constants.ts` 한 곳. `measured`는 숫자+단위+출처 이름+URL 필수, 없으면 `unmeasured`/`not_applicable`+사유.
- Git: 작업 전 `git fetch` 후 upstream 동기화 확인, 커밋은 Conventional Commits(한글 메시지)로 논리 단위 분리, 푸시 후 GitHub Actions `Validate and deploy` 결과 확인.

## Development (기존 규칙 유지)
When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation
Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:
- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
