# Phase 1 — 현재 프로젝트(As-Is) 정밀 진단 Baseline

- 작성 기준: `main` @ 작업 시작 시점 (Git clean, origin/main 동기화 상태)
- 스캔 대상: `src/` 전수 + `scripts/` + `tests/` + 설정 파일 전수 (node_modules, dist, .git 등 제외)
- 본 문서의 모든 파일 경로는 실제 존재하는 경로임. 수치(모델 수, 실측 커버리지)는 `npx tsx` 계측 스크립트로 직접 산출함.

---

## 1. 제품 정의 및 실제 기능 인벤토리

### 1.1 제품 정의

`HonestFruit(정직한 과일)` — Apple 기기의 **공식 사양**과 **출처가 확인된 실측값**을 1:1 비교하는 정적+SSR 사이트.
도메인: `https://honestfruit.yunyun.page` (Cloudflare Workers, Worker명 `honest-fruit`, `wrangler.jsonc` lines 11-13).

핵심 약속(README.md lines 5-16, `src/pages/index.astro` line 105):
- 확인되지 않은 수치는 `미측정`으로 표시하고 **빈 값을 0으로 대체하지 않음** (최우선 규칙)
- 가격은 USD 공식 출고가만, 단종일·출시일 기준 상태 표기
- 기본 비교쌍은 "같은 슬롯(그룹·서브라인업·칩 등급, Mac은 화면 크기)의 직전/다음 세대"와만 생성
- 판정에 주관적 점수·가중치 없음 — "우위 개수 + 차이"만 나열 (`src/lib/verdict.ts` line 20-23 주석)

### 1.2 실제 동작하는 기능 인벤토리 (파일·모듈 경로 근거)

| # | 기능 | 구현 위치 | 상태 |
| :--- | :--- | :--- | :--- |
| F1 | 홈: 16개 그룹 아코디언, 서브라인업 분류, 가격 내림차순 정렬 카드 | `src/pages/index.astro` lines 56-73, `src/scripts/home.ts` | 동작 |
| F2 | 모델 검색(모델명·칩·식별자, 콤마/공백 무관 정규화) | `src/pages/index.astro` line 37-41(식별자 데이터 실음), `src/scripts/home.ts` lines 189-205 | 동작 |
| F3 | 필터 칩(전체/실측 있음/M5/M4) + 정렬(기본순/낮은가격순/최신출시순) | `src/pages/index.astro` lines 124-138, `src/scripts/home.ts` lines 168-174, 310-333 | 동작 |
| F4 | 비교 선택 독(최대 2개 선택, 같은 그룹만 비교 허용, 배지 A/B 지연 생성/제거) | `src/pages/index.astro` lines 167-177, `src/scripts/home.ts` lines 336-460 | 동작 |
| F5 | 자주 비교 바로가기 칩 3종 | `src/pages/index.astro` lines 77-86 | 동작 |
| F6 | 비교 페이지(SSR): 자동 요약(우위 개수 기반), 수치 차이 카드 Top 4, 핵심 비교, 주요 사양표, 실측 아코디언, 가격 비교, 레드플래그, 마케팅 팩트체크, 출처 목록 | `src/pages/compare/[pair].astro` 전체 | 동작 |
| F7 | 기기 A/B 교체(⇄), 섹션 점프 네비, 실측만/차이점만 토글 | `src/pages/compare/[pair].astro` lines 205-220, `src/scripts/compare.ts` | 동작 |
| F8 | 기준 A 고정(baseline toggle) + 구성(RAM) 선택 셀렉트 | `src/pages/compare/[pair].astro` lines 232-261 | 동작 |
| F9 | 공유: URL 링크 복사 + PNG 카드 다운로드(캔버스) | `src/pages/compare/[pair].astro` lines 255-256, shareData line 100-105 직렬화 | 동작 |
| F10 | 판정: 우위 개수 헤드라인, Top3 차이 포인트, 용도별 판단 보조(details) | `src/lib/verdict.ts` lines 23-58, 64-93 | 동작 |
| F11 | 가격 비교 행(통화·지역·가격종류 모두 같을 때만, 아니면 사유 문구) | `src/lib/compare.ts` lines 80-104, `src/pages/compare/[pair].astro` lines 419-435 | 동작 |
| F12 | 레드플래그(high/medium 카드) + 마케팅 디벙크(Apple 주장 vs 각주 vs N-1 차이) | `src/schemas/device.ts` lines 107-120, 비교 페이지 lines 438-481 | 동작 |
| F13 | 실측 출처 목록(측정값 출처 링크·측정일) + 공식 사양 출처(checked_at) | `src/pages/compare/[pair].astro` lines 483-517 | 동작 |
| F14 | 측정 기준 페이지(`/methodology`) | `src/pages/methodology.astro` | 동작 |
| F15 | 정적 엔드포인트: `/models.json`, `/version.json`, `/sitemap.xml`(128 URL), `/robots.txt` | `src/pages/models.json.ts`, `version.json.ts`, `sitemap.xml.ts`, `robots.txt.ts` | 동작 |
| F16 | 테마 토글(다크/라이트) — CSP-safe 인라인 초기화(`/theme-init.js`) | `src/layouts/BaseLayout.astro` lines 36, 99-104, `public/theme-init.js`, `src/scripts/theme.ts` | 동작 |
| F17 | 보안 헤더 미들웨어(CSP/HSTS/nosniff/referrer/permissions) | `src/middleware.ts` lines 30-44, 81-90 | 동작 |
| F18 | 버전 토스트(배포 버전 알림) | `src/scripts/version-toast.ts`, `src/pages/version.json.ts`, `src/lib/hash-version.ts`, `src/lib/version.ts` | 동작 |
| F19 | 폰트 지연 로드(print media preload→noscript 폴백) | `src/layouts/BaseLayout.astro` lines 42-72, `src/scripts/fonts.ts` | 동작 |
| F20 | OG 이미지(기본쌍 127+1 PNG 정적 자산, 빌드 시 생성) | `scripts/generate-og.ts`, `astro.config.mjs` prebuild | 동작 |

### 1.3 미완성·임시 처리 영역 (실측 코드 근거)

1. **비교 페이지 그룹 간 조합 제한**: 그룹이 다른 쌍은 `allowedCrossPair`(지정 기본쌍) 외 전부 302 리다이렉트 (`src/pages/compare/[pair].astro` lines 40-45). Mac Pro 단일 모델 그룹만 예외 허용(`src/data/models.ts` lines 120-127 그룹 1개 폴백).
2. **무효 쌍 URL 302 홈 리다이렉트** 유지 — 사전 검토서(R-07)에서 404 전환 미결정 상태(`docs/site-review-2026-12-09.md` line 121, 134).
3. **가격 티어 불일치**: Max/Ultra 티어 가격($3,099 등)은 뉴스룸 시작가만 있어 인용 페이지에 금액 토큰 없음 → `price_note`로만 보강(backlog B-06 일부 해소, 잔여).
4. **용량별 가격 없음(B-05)**: 모델당 시작가 1개만 표기. `PriceEntrySchema`(src/schemas/device.ts lines 88-98)에 capacity 필드 자체가 없음.
5. **식별자 검색 한계(B-03)**: 모델번호(Axxxx)·EMC는 데이터에 없어 미지원 (`docs/competitor-benchmark-2026-12-09.md` line 465).
6. **카탈로그 그룹(airpods/display/tv/home/vision/airtag/accessories/silicon) 비교**: `buildCatalogSpecs` keyRows = 빈 배열(`src/lib/spec-builders.ts` line 384) → 핵심 비교 행 없음. shareRows 조건부만 존재.
7. **silicon 그룹 43종**: 비교 대상 실측 215개 applicable 항목 전량 미측정(계측 결과) — 사실상 카탈로그 조회만 가능.
8. **watch/imac/mac-pro 그룹 실측 0건**(계측 결과) — 아래 4.3 참조.
9. **iPhone Duo 크기 필드 의도적 비움**: 폴딩 표기 혼재로 `dimensions` 없음(backlog B-01).
10. **단종일 미확정 14건 경고**: validate:data 경고 14건 = 출시일 미확인 5종(매직 액세서리) + 같은 슬롯 후속 없이 2년 초과 9종(`docs/site-review-2026-12-09.md` lines 56-59).
11. **허브 연동 에러 잔존**: `nav.js`가 이 origin에서 `/projects.json`을 받아 404 (S3, 외부 스크립트 측 이슈) + intel 서브도메인 favicon DNS(로컬) (`docs/site-review-2026-12-09.md` line 120).
12. **소스맵 2.05MB 배포 포함**(R-05 미결정) — `astro.config.mjs` sourcemap:false임에도 dist에 .map 10개 2.05MB 잔존(사전 검토 Phase1 line 27-32).

### 1.4 빠져 있는 핵심 사용자 흐름 (Gap 후보)

- **교차 그룹 비교 불가**: iPhone vs Mac 같은 이종 비교는 아예 라우트에서 차단(302). 사용자 흐름상 "Apple 생태계 전체 기기 비교" 시나리오 미지원.
- **3개 이상 기기 비교 불가**: 2개 고정(`dock-compare` 2개, `selectedIds.length >= 2 → shift` `src/scripts/home.ts` line 474).
- **구성(CTO)별 비교 불가**: RAM 셀렉트는 UI만 있고(선택해도 서버 재요청 없음 — `src/scripts/compare.ts` 미확인, config-status line 260) 데이터 모델에 CTO 업그레이드 배열 전량 빈 배열(사전 검토 line 71).
- **오프라인/대량 작업 처리 없음**: PWA/service worker 미구현(`public/`에 SW 없음), 대량 CSV export 없음.
- **충돌 해결 UI 없음**: 동일 값 비교(tie)는 건수만 요약(`src/pages/compare/[pair].astro` lines 85-88 tieMetricLabels).
- **사용자 계정/저장 흐름 없음**: 즐겨찾기, 비교 이력 저장 없음(세션 KV 비활성화: `astro.config.mjs` line 87 `session: false`).
- **알림/구독 없음**: 단종 소식, 가격 변동 알림 없음.

---

## 2. 아키텍처 및 기술 스택

### 2.1 스택 (package.json + astro.config.mjs 근거)

| 계층 | 기술 | 비고 |
| :--- | :--- | :--- |
| 프레임워크 | Astro 7.4.14 (`astro: ^7.4.14`) | output: server, session: false |
| 배포 | Cloudflare Workers, `@astrojs/cloudflare` 14.4.10, imageService passthrough | `wrangler.jsonc` name honest-fruit, custom_domain honestfruit.yunyun.page, workers_dev false |
| 데이터 검증 | zod 4.6.7 discriminated union | `src/schemas/device.ts` DeviceSchema lines 374-456 (16 groups) |
| 테스트 | node:test (`npm test`) + Vitest 5.1.2 (`npm run test:vitest`) | tsx 4.23.15, typescript 6.0.3 |
| 이미지 | sharp 0.35.6 (OG 생성), wrangler 4.171.1 | |
| 빌드 | Vite/Rolldown SSR minify true(astro.config.mjs lines 97-108), assetsInlineLimit 0 | CSP-safe 외부 번들 |
| Node | >=22.23.4 (engines), CI Node 24 | |

### 2.2 디렉토리 구조 및 모듈 결합도

```
src/
├─ pages/            index(prerender), compare/[pair].astro(SSR only), methodology, 404, 정적 엔드포인트 4종
├─ layouts/          BaseLayout.astro (헤더/푸터/테마/CSP-safe 폰트)
├─ components/       SpecTable.astro, SiteFooter.astro, GroupIcon.astro (3종, 5KB 소규모)
├─ data/             models.ts(진입·기본쌍 로직) groups/16파일(361KB) summaries/8 catalog.ts constants.ts compare-routing-index.ts(자동생성)
├─ schemas/          device.ts(466줄) device-types.ts
├─ lib/              compare.ts verdict.ts spec-builders.ts(396줄) measured.ts format.ts compare-picker.ts compare-index.ts hash-version.ts version.ts (9파일 47KB)
├─ scripts/          5개 클라이언트(36KB) home.ts 517줄 단일 최대
├─ styles/           base.css + home.css compare.css methodology.css (63KB 분할)
└─ middleware.ts     보안헤더+HSTS
```

**결합도 분석**:
- `src/data/models.ts`(162줄)는 groups/*.ts를 조립하되 **하드코딩된 slice offset 순서**(lines 19-41: `macbookModels.slice(0,12)` …)로 세대 코호트 순서를 유지 — 데이터 추가 시 offset 산술이 깨지기 쉬운 구조. 사전 검토 S2 권고(R-02 `models.ts` 그룹별 파일 분리) 미실시 잔존.
- `src/lib/spec-builders.ts`는 `buildMacSpecs`/`buildIphoneSpecs`/… 패밀리별 분기(5개 함수) + `buildCatalogSpecs` 통합 — CatalogSpecSchema의 `facts` min(5) max(8) 제약(`src/schemas/device.ts` line 343).
- 비교 라우트는 `compare-routing-index.ts`(자동 생성)에 의존 — `astro.config.mjs` syncCompareIndexPlugin이 dev/build에서 자동 동기화(lines 11-49). 생성 파일 직접 수정 금지(AGENTS.md).
- 기본쌍 계산 메모이제이션(`defaultPairCache` Map) 있으나 모듈 로드 후 불변 가정 — 데이터 HMR 시 스태일 캐시 위험(dev watch는 syncIndex만 재실행, 캐시 무효화 없음).
- 그룹 모듈 지연 로드: `loadGroupModels(groupA)` 비교 페이지에서 필요한 1-2개 그룹만 동적 import(`src/pages/compare/[pair].astro` lines 47-50) — 번들 분할 양호.
- API/통신 계층: REST 엔드포인트 4종 정적(`models.json.ts` 등) + Cloudflare Insights 비콘(connect-src). **양방향 API 없음**(모두 정적 JSON + SSR).

### 2.3 데이터 모델 (Zod 스키마) 핵심

- `DeviceBaseSchema`(lines 347-370): id/name/model_identifier/chip_name/chip_generation/chip_tier/is_binned/release_date/discontinued_date/predecessor_id/sources/pricing/red_flags/marketing_debunks/summary(max 8)
- `MeasurementSchema` discriminated union status=measured|unmeasured|not_applicable (lines 31-54) — measured에 value/unit/test_config/tool_version/source_name/source_url/measured_at 필수 구조. **빈 값 0 금지 원칙이 스키마에 반영됨**(value null + reason 필수).
- MacSpecSchema 18개 필드블록, iPhone/iPad/Watch 전용, CatalogSpec facts 5-8개.
- 미사용 필드 잔존(사전 검토 line 71): `capabilities`(사용 0), CTO 업그레이드 배열(전량 빈 배열), `price_history`(사용 0) — S3 결정 보류.

### 2.4 구조적 한계 요약

1. 단일 파일 거대화: `src/data/groups/` 361KB/16파일, iPhone 그룹 등 수천 줄 단일 파일(사전 검토 line 69 `models.ts` 4,700줄 → 분리 후에도 그룹 파일 자체 거대).
2. 런타임 사후 mutation 잔존: `catalog.ts` 호출부 내부 단언 1곳 + 사후 mutation(가격 출처 교체·칩명 수정)(사전 검토 line 68) — `DeviceSchema.parse`가 최종 방어선.
3. SSR 페이지당 동적 import 1-2개 그룹이지만 그룹 모듈(361KB/16) 자체가 무거워 첫 SSR 지연 가능성.
4. 생성 파일(`compare-routing-index.ts`) 동기화는 Astro 플러그인 의존 — Astro 버전 업그레이드 시 hook 동작 보증 없음.
5. `session: false`로 상태 비저장 — Dock 선택 상태가 URL/쿠키 없이 페이지 전환 시 소실됨(홈→비교 이동 시 선택 정보는 URL에만).

---

## 3. UX/UI 현황

### 3.1 정보 구조(IA)

홈: Hero(카운트/검증일) → 검색 → 자주 비교 → 필터/정렬 → 16 그룹 아코디언(서브라인업 헤더+카드 그리드) → 비교 독. 비교: 마스트헤드 → 그룹 탭 → 비교 바(기기/점프/토글) → 판정 → 수치차이 → 핵심비교 → 주요사양(아코디언) → 가격 → 플래그 → 마케팅 → 출처. 9개 섹션 점프 네비(compare/[pair].astro lines 149-158).

### 3.2 주요 플로우

1. 홈 카드 클릭 → 기본쌍 비교 페이지 직접 이동(`href` card) 또는 독 2개 선택 후 바로 비교하기.
2. 비교 페이지 기기 셀렉트로 다른 모델 재비교(그룹 탭 제한).
3. PNG/링크 공유 → 외부.

### 3.3 상태 피드백 현황

| 상태 | 구현 | 위치 |
| :--- | :--- | :--- |
| 로딩 | SSR이므로 HTML 로딩 스켈레톤 없음(전체 페이지 교체), 클라이언트 선택 시 즉시 네비게이션(스켈레톤 없음) | 비교 페이지 전체 교체 방식 |
| 에러 | 404 페이지(`src/pages/404.astro`), 무효 쌍 302 | |
| 빈 상태 | 검색 결과 없음 `role="status"`(index lines 165), 플래그 없음 empty-note, 출처 없음 pending-note | |
| 낙관적 업데이트 | 독 선택 즉시 배지/카운트 반영(로컬 DOM) — O(1) 델타(`src/scripts/home.ts` renderDock affectedIds) | |
| 스켈레톤 | 없음 — 측정 아코디언 allUnmeasured 닫힘+상태 문구로 대체(lines 379-386) | |

### 3.4 디자인 일관성 및 마찰 지점

- 다크 단일 테마 지향 + 라이트 스킴 대응 토큰(사전 검토 contrast 전 쌍 통과: 본문 16.61/14.14 등). axe 위반 0건 유지 중.
- 마찰: 비교 페이지 기기 셀렉트 optgroup 라벨이 그룹 전체라 196종 중 탐색 부담(compare-picker.ts buildPickerSections), 구성 셀렉트가 있어도 재요청 없음(마찰), 그룹 간 비교 차단 시 hint만 표시(독 hint line 443-447) → 사용자 의도 좌절 UX.
- 키보드: 단축키 없음(홈/비교 모두). 스크린리더 실기 순회 미실시(R-09).
- 모바일: 320px 대응 완료(사전 검토 line 108-110), 비교 375px 스티키 바 높이 96px.

---

## 4. 성능·안정성 병목 후보

### 4.1 렌더링/번들

- `assetsInlineLimit: 0`으로 페이지 스크립트 전부 외부 번들 — 홈 `home.ts`(517줄) 단일 번들; 비교 `compare.ts` 미확인 크기(scripts 전체 36KB/5파일).
- OG PNG 127개 7.85MB + 제품 이미지 JPG 94개 7.17MB = 정적 자산 15MB+(`docs/site-review-2026-12-09.md` line 23-32) — 첫 로딩은 아니나 배포/캐시 비용.
- 소스맵 2.05MB 배포 포함(R-05 미결정).
- CSS 단일 0.03MB(dist)로 분할 청크 양호(사전 검토).

### 4.2 쿼리/네트워크

- 모든 데이터 정적 JSON + SSR이므로 DB 쿼리 없음. `/models.json`(196종 전수) 클라이언트 다운로드 필요 시점(홈은 SSR 주입, fetch-images는 dist/client/models.json 사용).
- Cloudflare Insights 비콘 외 통신 없음.

### 4.3 실측 커버리지 병목 (계측 결과 — 핵심)

전체 196종 모델 대상 `measuredCoverage` 계측:
- applicable 실측 항목 총 1,497건 중 measured 259건 = **17.3%**
- measured 1건 이상 보유 모델 83/196종 (42.3%)
- 그룹별 measured/전체applicable: macbook 149/504(29.6%), mac-mini 15/77(19.5%), mac-studio 8/88(9.1%), iphone 69/217(31.8%), ipad 18/110(16.4%), **mac-pro 0/11, imac 0/44, watch 0/66, airpods 0/55, display 0/20, tv 0/25, home 0/20, vision 0/10, airtag 0/10, accessories 0/25, silicon 0/215**.
- 벤치마크 5종(GB6 single/multi/metal, CB2024 single/multi10min) measured 합계는 259건 중 대부분 — 사전 문서 730건 전량 미측정 → 이후 Notebookcheck 전수 채움 작업(후속조치 1-73)으로 일부 해소됐으나 여전히 그룹별 편차 극심.
- **watch 그룹 11종 실측 0건**: WatchSpecSchema real_battery_hours MeasurementSchema 필수(`src/schemas/device.ts` line 308)지만 unmeasured reason만 존재.

### 4.4 메모리/동시성

- 클라이언트 홈 검색 인덱스 지연 구성(first-interaction) + O(1) 델타 DOM(`src/scripts/home.ts` lines 127-163, 387-395) — 196종 카드 전수 순회는 applySearch에서 매 입력마다 발생(entries 196+ × terms). 카드 300+ DOM 노드 재귀 텍스트 순회(getCardTextWithoutBadge)는 첫 인덱스 구성 시만.
- 비교 페이지 shareData JSON 직렬화 매 SSR마다 발생(큰 부하 아님).
- 워커 SSR minify true(astro.config lines 102-104)로 번들 크기 감소 확인됨.

### 4.5 에러 복구 및 테스트 공백

- 에러 복구: 404/302 라우트 처리 + zod parse 최후 방어선. 클라이언트 JS 실패 시 noscript 안내(compare line 263) — 홈 독은 JS 필수(비활성 카드는 span.home-link.disabled로 대체 SSR).
- 테스트 현황: tests/*.test.ts 9파일 node:test(99KB): compare-index, compare-bundle, version-toast, spec-builders, schema-bundle(빌드 필요), measured, logic, format, home(회귀 querySelector/closest/dataset 단언). tests/vitest 9파일: compare-ssr, models-json, middleware, headers-parity, global-setup(dev 서버), sitemap, site-config, sri-stylesheets, ssr-bundle. stubs astro-middleware.
- **공백**: E2E 사용자 플로우(선택→비교→공유) 없음, 성능 회귀 테스트 없음(번들 크기 단언만 schema-bundle/ssr-bundle), a11y 자동화 axe CI 미포함(로컬 수동), 스크린리더 실기 미실시(R-09), 단종일 공식 대조 미실시(R-03), 모뎀/RAM 근거 출처 보강 미실시(R-04).
- CI: `.github/workflows/deploy.yml` validate+deploy. `setup-node` 액션 메이저 업데이트 검토 보류(R-08).

### 4.6 보안/운영

- CSP prod: script-src 'self' + static.cloudflareinsights.com, 인라인 핸들러 금지 준수, style-src 'unsafe-inline'은 막대 width 인라인 스타일용(bar width `--bar-width` style 속성) — 미들웨어 주석 lines 8-10 근거.
- HSTS max-age=31536000 includeSubDomains, loopback 제외 로직(middleware lines 48-79).
- 레이트 리미팅: 없음(Cloudflare 에지 기본 + Workers 요금제). 인증/인가: 없음(공개 사이트). 입력 검증: URL 파라미터 pair 분기 404 처리 있음.
- 관측성: wrangler observability enabled traces head 0.1(`wrangler.jsonc` lines 15-18). 커스텀 로깅/에러 트래킹 없음.
- 라이선스: 저장소 공개(Public) — 코드 라이선스 파일 미확인(README 독립 프로젝트 고지 line 72-73). 오픈소스 차용 시 호환성 검토 필요.

---

## 5. Phase 1 결론 — Benchmarking 질문 정의

현 프로젝트의 본질: **"출처 검증된 실측 데이터 + 공식 사양의 정직한 비교"** 라는 데이터 무결성 중심 비교 서비스. 벤치마킹 축:

1. **데이터 무결성·출처 체계** (미측정 표시 원칙, 1차 출처 검증 워크플로우) — 누가 더 엄격/자동화돼 있는가
2. **비교 UX 완성도** (2개 고정 vs 다중, 그룹 간 비교, 구성별 비교, tie/충돌 처리)
3. **실측 벤치마크 커버리지 전략** (17.3%의 벽 — Watch/iMac/Mac Pro 0%)
4. **정적+SSR 하이브리드 아키텍처** (Cloudflare Workers, session false)의 확장 한계
5. **카탈로그 그룹(16그룹·196종) 확장 시 IA/탐색 스케일링**
