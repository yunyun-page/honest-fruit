# [honest-fruit] Step 4 검수 리포트: 보안·권한·시크릿·개인정보

- **최종 판정:** Conditional Go (S4-01 CSP 핫픽스 선결)
- **검수 기준:** `main @ aafcd5f` / `npm audit --audit-level=high, 정적 코드 분석(grep), 운영 CSP·헤더 실측, 운영 콘솔`
- **저장 파일:** `reports/honest-fruit_step4_report.md`
- **요약:** Blocker 0, **Major 1**, Minor 6, 확인 불가 3. 하드코딩 시크릿·인젝션 위험 코드·인가 우회 경로는 없었고(RBAC/계정 시스템 N/A), 치명적 CVE는 없으나 운영 CSP가 자체 인라인 테마 초기화 스크립트를 차단하는 설정 오류(Major)가 v1 이후에도 **미해결**로 확인됐습니다(운영 콘솔 실측 재현). 의존성 high CVE 2건(domutils)은 빌드 타임 SVG 최적화 체인으로 런타임 미노출 → Minor(단 CI 게이트 차단은 Step 6).

## 재검수 대조 (v1 리포트 대비)

- v1 Major S4-01(CSP 인라인 테마 차단) → `src/middleware.ts:13-14` script-src 무해시·nonce 그대로, `BaseLayout.astro:36-46` `<script is:inline>` 잔존 → **미해결**(운영 콘솔 2026-12-23 재현, 차단 해시 `sha256-CPZ9ihJSXBggSK8MssH5TNBvtmK48IX8BxSbtYCcXO4=`).
- v1 Minor S4-02(의존성 moderate) → css-what moderate 4건 잔류 + **신규 high 2건(domutils)**. S4-03(폰트 CDN 렌더 차단) → `media="print"`+`data-async-font`+noscript 전환으로 **해결**. S4-04(404 canonical self) → `src/pages/404.astro:9,15` **미해결**. S4-05(법무 고지) → `src/components/SiteFooter.astro:10-16` **미해결**. S4-06(HSTS) → 엣지 15552000 우선 **미해결+강화 의심**(아래).

## 검수 컨텍스트

| 항목 | 값 | 근거 |
| :--- | :--- | :--- |
| 대상 레포지토리 | `.` (Astro 7.4.14 + Cloudflare Workers) | `astro.config.mjs`, `wrangler.jsonc` |
| 신뢰 경계 | 요청 바디·헤더·업로드 파일 비신뢰 / 내부 데이터 모듈·정적 자산 신뢰 | `src/middleware.ts`, `src/schemas/device.ts` |
| 실행 명령 | `npm audit --audit-level=high`, 시크릿·인젝션 grep, 운영 헤더 curl, 운영 콘솔(in-app Chromium) | 실행 로그 |
| 적용 법규/정책 | 개인정보보호법 고지 필요성 검토(수집 기능 여부) | `src/components/SiteFooter.astro` |

## 1. 발견된 보안·개인정보 결함

| ID | 심각도 | 분류 | 위치 (`파일:라인`) | 원문 코드 인용 | 악용 시나리오 | 권고 조치 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| S4-01 | Major | 보안(CSP 설정 오류) | `src/layouts/BaseLayout.astro:36-46`, `src/middleware.ts:13-14` | `<script is:inline>` … `document.documentElement.dataset.theme = saved === 'light' …` / `script-src 'self' https://static.cloudflareinsights.com`(해시·nonce 없음). 미들웨어 주석 `middleware.ts:8` "인라인 스크립트는 쓰지 않는다"와 모순. | 운영 콘솔 차단 실측(홈 2건): 테마 초기화 미실행 → OS 다크 사용자 첫 페인트 라이트(FOUC·오테마, S2-07 동일 근원). 토글 클릭 전까지 잘못된 테마 노출. | CSP에 테마 스크립트 해시 추가 또는 외부 모듈로 이동 후 운영 콘솔 재검증(`tests/vitest/headers-parity.test.ts:44-49`의 strict CSP 단정과 병행 가능). |
| S4-02 | Minor | 보안(의존성) | `node_modules/domutils@3.2.2` ← css-select ← svgo ← astro(빌드 타임) | `npm audit`: domutils ≤4.0.2 **high 2건**(GHSA-42h4-gpjh-8xhf 등 DoS/CPU, 중첩 문서 파싱), css-what@7.0.0 moderate 4건. fix `--force`는 astro@5.15.9 다운그레이드(breaking). | 빌드 타임 SVG 최적화 체인만 해당, Worker 런타임 번들 미포함(zod 회귀 검사에서 svgo 미검출) → 런타임 악용 경로 없음(비악용성). 단 CI `npm audit --audit-level=high` exit 1. | 상위 Astro 업데이트로 해소될 때까지 추적, Known Issue 등록. |
| S4-04 | Minor | SEO(404 메타) | `src/pages/404.astro:9,15` | `const canonicalUrl = new URL('/404', siteBase).href;` → 404 응답 canonical 자기 자신, noindex 없음(v1 미해결). | 검색엔진 404 페이지 정규 URL 해석 여지. | canonical 제거 또는 `noindex` 추가. |
| S4-05 | Minor | 법무 | `src/components/SiteFooter.astro:10-16` | 푸터 독립 프로젝트 고지만, 개인정보처리방침·이용약관 링크 없음(v1 미해결). 사이트는 계정·폼·쿠키 없는 읽기 전용, Cloudflare 웹 분석 쿠키리스 → 필수 고지로 단정 않음(접속 로그 IP는 CDN 처리). | — | 간단한 처리 고지 페이지 권고. |
| S4-06 | Minor | 보안(헤더) | `src/middleware.ts:48` vs 운영 실측 | 미들웨어 HSTS `max-age=31536000; includeSubDomains`이나 운영 응답(SSR `/version.json`·정적 홈 모두) **`max-age=15552000`(180일)** — Cloudflare 엣지 설정이 우선(v1 미해결, 값 drift 확인). | 저장소 정책(1년)과 운영(180일) 불일치, 설정 의존성 감지 불가. | 엣지 설정 문서화 또는 미들웨어 값 일치 확인. |

## 2. 의존성 및 시크릿 스캔 실행 결과

| 명령어 | 결과 요약 | 비고 |
| :--- | :--- | :--- |
| `npm audit --audit-level=high` | **exit 1** — 6 vulnerabilities (high 2 domutils@3.2.2 / moderate 4 css-what@7.0.0) | S4-02, CI 임계 실패 |
| 시크릿 grep (`api_key/secret/token/password/sk-/ghp_/AKIA`) | src/ 실제 시크릿 0건 — 매치는 CSS mask/token CSS var/LLM 토큰 생성 필드명 등 문맥상 무관 | `.gitignore` `.env`/`.env.*`/`*.pem`/`*.key` 포함 |
| 인젝션 grep (`eval(`, `innerHTML`, `document.write`, `dangerouslySetInnerHTML`) | 0건 — 유일 `exec(`는 정규식 `src/data/models.ts:123` | `set:html` 1건 `src/components/GroupIcon.astro:89` — **정적 리터럴 SVG 경로**(하드코딩 ICONS 맵)로 사용자 입력 없음 → XSS 경로 없음, Pass |
| 인가/소유권 점검 | **N/A** — 보호 엔드포인트·서버 액션·사용자 데이터 없는 공개 읽기 전용 사이트 | `src/pages/*` |
| 운영 보안 헤더 실측 | CSP/HSTS/XCTO/Referrer-Policy/Permissions-Policy 존재, `X-Robots-Tag` 없음(noindex 없음), X-Frame-Options 없음→`frame-ancestors 'self'` 대체 | `curl -sI https://honestfruit.yunyun.page/` |
| 클라이언트 번들 env 노출 | `import.meta.env.PROD`만 사용(서버 측), `VITE_`/`NEXT_PUBLIC_` 오남용 0건 | `src/middleware.ts:46` |

## 3. 확인 불가 항목 (Unverified)

- 운영 WAF·SSL 인증서 체인·Cloudflare IAM 등 코드 외부 인프라(대시보드 접근 권한 없음) — TLS 만료 재확인 미실시(v1 2026-12-17 실측 2027-03-03 유효 구간).
- Cloudflare 에지 주입 인라인 스크립트(`__CF$cv$params`) CSP 차단 2차 위반(S2-07 콘솔 2건 중 1건) — 봇 관리 설정 영향 여부 대시보드 확인 필요.
- 운영 로그·에러율·p95 관측 대시보드 접근 불가.
