# [honest-fruit] Step 5 검수 리포트: 성능·호환성·SEO

- **최종 판정:** Conditional Go (Minor 정리 + CWV 실측은 오픈 후 필드 데이터로 보완)
- **검수 기준:** `main @ aafcd5f` / `npm run build 산출물 실측, 정적 코드 분석, 운영 페이지 메타 실측(dev·prod), Chromium trace`
- **저장 파일:** `reports/honest-fruit_step5_report.md`
- **요약:** Blocker 0, Major 0, Minor 3, 확인 불가 5. 프로덕션 빌드 성공(dist 12.16MB), 렌더 차단 스크립트·미최적화 대용량 이미지 병목 없고 CLS 0 유지 요소 확인, SEO 메타(타이틀·description·canonical·OG·sitemap 192·robots) 전수 정상. CWV 실측(LCP/INP)과 iOS Safari·부하 테스트는 도구 제약으로 확인 불가.

## 재검수 대조 (v1 대비)

- v1(성능·보안 혼합 리포트) 대비 폰트 비동기 로딩(`media="print"`+`data-async-font`, `BaseLayout.astro:58,66`) 해결 확인, 소스맵 제거(`astro.config.mjs:46 sourcemap:false`)로 dist 17.37→12.16MB 감소, JSON minify(`src/pages/models.json.ts`) 반영(0.75MB).
- v1 Minor S4-03(폰트 CDN 렌더 차단) 해결. 신규 Minor: OG PNG 정적 캐시 정책 공백(S5-03).

## 검수 컨텍스트

| 항목 | 값 | 근거 |
| :--- | :--- | :--- |
| 대상 레포지토리/경로 | `.` | — |
| 대상 Staging URL | 운영 `https://honestfruit.yunyun.page`(스테이징 없음) | `wrangler.jsonc:12` |
| 실행한 측정 | `npm run build`, Chromium trace(운영 홈), 페이지 메타 evaluate | 실행 로그 |
| 지원 브라우저 매트릭스 | 문서화된 정책 없음(최신 Chromium 계열 실측) | 미정의 |

## 1. 발견된 성능·호환성·SEO 결함

| ID | 심각도 | 분류 | 위치 (`파일:라인`) | 근거 인용 | 영향 및 권고 조치 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S5-01 | Minor | 성능(캐시) | `public/_headers` | `/_astro/*`만 `max-age=31536000 immutable`(26-27)이고 OG pairs PNG(`/og/pairs/`, 6.74MB/192종) 정적 에셋 캐시 헤더 미지정(기본값). 첫 방문 후 재방문 재검증 없음은 아니나 대용량 에셋 정책 공백. | `/og/*`에 s-maxage 추가 검토(변경 시 purge 필요). |
| S5-02 | Minor | 성능(런타임) | Chromium trace 운영 홈(2026-12-23) | load 675ms(warm) 구간에 **long task 1건 52.8ms**(RunTask max), Layout 65.6ms/6회. INP 목표 200ms 대비 단일 샘플이라 단정 불가, 장기 태스크 존재 관측. | 긴 목록 렌더 경로 분할 검토(홈 카드 190 DOM) — 실측 반복 필요. |
| S5-03 | Minor | SEO | `src/pages/404.astro:9,15` | 404 canonical 자기 자신+noindex 없음(Step 4 S4-04 동일). | S4-04 참조. |

**검사에서 이상 없음(Pass):** 이미지 `width/height` 지정(`[pair].astro:311,317` 112×80, 헤더 로고 32×32) CLS 방지, 렌더 차단 스크립트 없음(페이지 스크립트 전부 외부 번들+async 폰트), 클라이언트 번들 소형(`_astro` 0.06MB·JS 0.01MB), 서버 번들 0.97MB, N+1/전체 조회 N/A(DB 없음 정적 TS), 인덱스 누락 N/A, iOS Safari 취약 API(`lookbehind`/`100vh`/`new Date('YYYY-MM-DD HH:mm')`) grep 0건, 페이지별 고유 title·description·단일 h1(홈·비교 실측), canonical 운영 도메인(비교 실측 `https://honestfruit.yunyun.page/compare/...`), OG(title/description/image pair PNG)+twitter 카드 존재, robots.txt `Allow: /`+Sitemap 명시(운영 실측), sitemap.xml 192 URL 운영 도메인만(운영 실측), noindex 메타/헤더 없음(운영 실측).

## 2. 빌드·측정 결과 요약

| 항목 / 명령 | 측정값 또는 결과 | 기준 대비 판정 |
| :--- | :--- | :--- |
| `npm run build` | 성공 — dist 12.16MB(서버 0.97MB, PNG 6.74MB OG pairs, JPG 3.46MB, JSON 0.75MB, CSS 0.05MB, JS 0.01MB, 소스맵 0) | Pass |
| Chromium trace 운영 홈 load | 675ms(warm 단일 샘플), long task 1×52.8ms | 관측치(단일) |
| Core Web Vitals(LCP/INP/CLS 필드) | 측정 도구(Lighthouse) 미번들 → **Unverified**, CLS 정적 0 유지 요소 확인 | Unverified |

## 3. 확인 불가 항목 (Unverified)

- 실기기 Safari 테스트(iOS Safari 런타임 크래시 여부), 동시 접속 부하 테스트(p95), Core Web Vitals 필드 데이터(Lighthouse 미번들: `browser.unsupported`), INP 실제 사용자 상호작용.
- 브라우저 호환성 매트릭스 문서 부재로 최신 Chromium 계열(Edge)만 실측.
- OG PNG 생성(Build) 시간·CDN 전송 최적화(WebP/AVIF) 미적용 확인(JPEG/PNG 유지) — 권고 수준.
