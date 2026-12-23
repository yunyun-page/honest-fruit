# [honest-fruit] Step 2 검수 리포트: UI/UX·반응형·접근성

- **최종 판정:** Conditional Go (Major 3건 핫픽스 선결 — S2-01/S2-06/S2-07 수정 후 재검증 전제)
- **검수 대상:** `http://localhost:4321` (Astro dev) — `/`, `/compare/mbp-14-m5-vs-mbp-14-m4`, `/methodology`, `/404` + 운영 `https://honestfruit.yunyun.page` 교차 확인
- **검증 방식:** `in-app 브라우저(Chromium) 실렌더링 + headless Edge CDP 뷰포트 에뮬레이션 전수 + 정적 분석`
- **저장 파일:** `reports/honest-fruit_step2_report.md`
- **요약:** Blocker 0, **Major 3**, Minor 5, 확인 불가 4. 반응형·가로 스크롤·상태 UI·카피·alt는 전수 Pass(브레이크포인트 6종×4페이지 scrollWidth==clientWidth, 콘솔 0건)이고 텍스트 명도 대비는 전 쌍 WCAG AA 통과. 다만 v1 Major S2-01(`<a>` 카드 `aria-pressed` 오용)이 **미해결**이고, 테마 토글 `aria-pressed`가 반전된 신규 Major(S2-06), 운영 CSP 인라인 스크립트 차단으로 테마 초기화 실패(S2-07, 보안 Step 4와 중복)가 확인됐습니다.

## 재검수 대조 (v1 리포트 대비)

- v1 Major S2-01(`src/pages/index.astro:146 aria-pressed` on `<a class="home-link">`) → 현재 `src/pages/index.astro:150` 동일 패턴 **미해결**(클릭/Enter 시 `preventDefault` 후 선택 토글, `src/scripts/home.ts:313-314`).
- v1 Minor S2-02(span `aria-disabled`) → `index.astro:151`, `compare/[pair].astro:183` **미해결**. S2-03(`summary` 내 `h2`) → 홈 `<details><summary>` 16곳 **미해결**. S2-04(`--text-micro: 11px`) → `src/styles.css:100` **미해결**. S2-05(막대 대비) → 다크는 개선(5.38:1 Pass), **라이트 2.32:1 잔류**.
- 신규: S2-06 테마 토글 ARIA 반전(Major), S2-07 운영 CSP 테마 초기화 차단(Major, Step 4 S4-01/S6-01과 동일 근원).

## 검수 컨텍스트

| 항목 | 값 | 근거 |
| :--- | :--- | :--- |
| 프로젝트명 | honest-fruit | `package.json:2` |
| 대상 URL / 로컬 서버 | `http://localhost:4321` (`npm run astro -- dev --background`) | 실행 로그 |
| 대상 프론트엔드 경로 | `src/` | `src/pages`, `src/components`, `src/layouts`, `src/scripts` |
| 검수 대상 페이지 | `/`, `/compare/[pair]`, `/methodology`, `/404` | `src/pages/*` |
| 디자인 토큰 | `src/styles.css` :root 라이트 4-109 / 다크 584-651 | 코드 |
| 다크 모드 | **지원** — OS 설정 기본 + 수동 토글(`BaseLayout.astro:36-46,110`, `scripts/theme.ts`) | 코드 |
| 렌더링 도구 | in-app Chromium(콘솔·evaluate) + headless Edge CDP 뷰포트 에뮬레이션(375/667/768/1024/1280/1440 × 4페이지, scrollWidth/clientWidth 전수) | 실행 로그 |

## 1. 결함 목록

| ID | 심각도 | 영역 | 위치 (`파일:라인` 또는 `URL·셀렉터`) | 근거 인용 | 재현 조건 / 개선 제안 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S2-01 | Major | 접근성(ARIA) | `src/pages/index.astro:150`, `src/scripts/home.ts:313-314` | 카드 `<a class="home-link" href="/compare/..." aria-pressed="false">`인데 클릭 시 `event.preventDefault()`(home.ts:314) 후 선택만 토글. `aria-pressed`는 `button` 역할 전용으로 `link` 역할 허용 불가(WCAG 4.1.2). 스크린리더는 링크로 안내하나 실제 동작은 토글. v1 S2-01 미해결. | 홈 `/` 카드 클릭/Enter → 페이지 이동 없이 선택 토글. 개선: `<button>` 전환 또는 `aria-pressed` 제거 후 `aria-live`로 독 갱신 알림. |
| S2-06 | Major | 접근성(ARIA 반전) | `src/scripts/theme.ts:9-10`, `src/layouts/BaseLayout.astro:110` | `toggle.setAttribute('aria-pressed', String(theme === 'light'))` — 라이트 활성 시 pressed=true. 버튼 라벨은 "다크 모드로 전환"(라이트→다크 액션)인데 pressed=true는 "현재 다크"로 읽혀 **상태가 반전**됨(WCAG 4.1.2 이름·역할·값). 실측: 라이트 테마에서 `aria-pressed="true"`, label "다크 모드로 전환". | 테마 토글 클릭 후 스크린리더 상태 불일치. 개선: `pressed = (theme === 'dark')`로 수정. |
| S2-07 | Major | 운영 테마 초기화 실패(CSP) | 운영 `https://honestfruit.yunyun.page/` 콘솔(2026-12-23) | `Executing inline script violates CSP script-src 'self' https://static.cloudflareinsights.com … blocked` 2건(홈 line1/line11). 차단 스크립트는 `BaseLayout.astro:36-46` 테마 초기화(`dataset.theme` 할당) + Cloudflare 에지 주입. 실측: OS prefers-color-scheme dark=true 환경에서 첫 페인트 bg `rgb(247,245,241)` 라이트, `dataset.theme` 미설정 → **다크 사용자 FOUC/오테마**. v1 S4-01·S6-01 미해결. | 운영 페이지 로드 즉시 재현. 핫픽스: CSP에 테마 스크립트 해시 추가 또는 외부 모듈화(Step 4 S4-01 참조). |
| S2-02 | Minor | 접근성(ARIA) | `src/pages/index.astro:151`, `src/pages/compare/[pair].astro:183` | `<span class="home-link disabled" aria-disabled="true">`, `<span class="group-tab disabled" aria-disabled="true">` — `aria-disabled`는 generic(span) 역할 지원 안 됨(v1 S2-02 미해결). | 기본쌍 없는 모델 카드/그룹 탭에서 재현. 속성 제거 또는 role 부여. |
| S2-03 | Minor | 마크업(헤딩) | `src/pages/index.astro` `<details><summary>` 16개 | `summary` 콘텐츠 모델은 phrasing content라 내부 `h2`(16곳)는 HTML 명세 위반(v1 S2-03 미해결). 실측 홈 h2 16/h3 31, 단계 스킵 0건. | 헤딩을 `summary` 밖으로 분리 또는 `span role="heading"` 검토. |
| S2-04 | Minor | 접근성(가독성) | `src/styles.css:100` 외 15개 규칙 | `--text-micro: 11px` — 칩·배지·그룹 개수·로그 날짜 등 보조 텍스트 사용, 권고 하한 12px 미달(v1 S2-04 미해결). | 12px 상향 검토. |
| S2-05 | Minor | 비텍스트 대비 | `src/styles.css:26,77,599,646` | 라이트 `--color-bar-lose-to(#9a9a9a)` vs `--color-bar-track(#ece9e3)` 계산 **2.32:1**(3:1 미달, WCAG 1.4.11). 단 막대는 `aria-hidden` 장식+수치 텍스트 동일 정보 제공으로 AA 위반은 아님. 다크는 5.38:1 통과(v1 S2-05 라이트 잔류). | 패자 막대 패턴·끝점 마커 병행 또는 색 강화. |

## 2. 영역별 통과 현황

| 검수 영역 | 결과 | 비고 |
| :--- | :--- | :--- |
| 반응형 및 가로 스크롤 | Pass | 375/667/768/1024/1280/1440px × 홈·비교·methodology·404 scrollWidth==clientWidth(±0), 404 제외 전 뷰포트 전수 동일. group-tabs/spec-table `overflow-x:auto`는 컨테이너 내부 스와이프(의도). 200% 확대·실기기는 확인 불가. |
| 상태 UI (로딩/빈/에러) | Pass | 검색 빈 상태 `#search-empty role="status" hidden`(`index.astro`), 독 힌트('카드를 하나 더…') `role="status"` 계열, 공유 성공/실패 안내, 업데이트 토스트. 비동기 로딩 UI 없어 N/A. 실측 대기 아코디언 확인. |
| 콘텐츠·카피·이미지 alt | Pass | Lorem ipsum/TODO/임시 텍스트 grep 0건. 모든 `<img>` alt 존재(장식 `alt=""`+`aria-hidden`). 홈 imgs 2/비교 4 전수 alt. |
| WCAG AA 접근성 | Fail | S2-01·S2-06 Major. 그 외: 단일 `<h1>`·헤딩 계층 준수, skip-link(`BaseLayout.astro:100`·`:focus-visible` 복원), focus-visible outline 2px(`styles.css:575`), prefers-reduced-motion 대응(`styles.css:577-582`), 터치 타겟 min-height 36px(≥24), 폼 라벨 연결(aria-label), `target=_blank` rel 보유(재확인), 텍스트 대비 전 쌍 통과(아래 표). |
| 키보드 인터랙션 | 부분 Pass | Tab 순회 포커스 가시(2px solid paper), 카드 Enter=토글(의도와 무관하게 링크 아님), diff-toggle Enter/Space 상태 갱신 확인. 전체 플로우 실조작은 스크린리더 미실시로 확인 불가. |

## 토큰 명도 대비 계산 결과 (라이트/다크)

전 쌍 계산(WCAG): ink/canvas 17.34/17.34 Pass, ink-muted 9.98/15.58 Pass, ink-subtle·faint 6.14/6.71 Pass, accent-text 17.34 Pass, focus 17.34 Pass(3.0), control-border 9.98/6.71 Pass(3.0), verdict-note/verdict-to 5.52/5.65 Pass(4.5), source-ink/shell 17.34/16.62 Pass, reason-ink/card 6.14/6.19 Pass, danger/canvas 6.04/8.86 Pass, bar-win/track 15.58/13.90 Pass(3.0), bar-lose/track **2.32 FAIL(라이트)/5.38 Pass(다크)**.

## 3. 확인 불가 항목 (Unverified)

- **라이트 테마 실제 렌더링**: headless 캡처는 다크 우선 환경; 라이트는 토큰 계산으로만 확인(운영 첫 페인트 라이트 버그 S2-07 별도).
- **실기기(iOS Safari) 및 스크린리더(NVDA/VoiceOver) 순회**: 이 환경에서 실행 불가.
- **200% 확대·리플로우, 강제 색상 모드(고대비)**: 자동 뷰포트 검사로 확인 못함.
- **hover/active/focus-visible 실제 인터랙션 전체**: CSS 규칙 존재 확인, 실조작은 표본만 검증.
- **TLS 인증서 실환경 재확인**: curl schannel에서 만료일 추출 실패(v1 2026-12-17 검증: 2027-03-03까지 유효 — 당분간 유효 구간).
