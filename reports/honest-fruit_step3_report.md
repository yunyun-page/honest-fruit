# [honest-fruit] Step 3 검수 리포트: 핵심 사용자 여정·기능·API·데이터 정합성

- **최종 판정:** Conditional Go (S3-01 테스트 단정 정상화 선결 — CI 게이트)
- **실행 환경:** `Windows 로컬 / main @ aafcd5f / Astro dev http://localhost:4321 / in-app Chromium 실조작`
- **저장 파일:** `reports/honest-fruit_step3_report.md`
- **요약:** Blocker 0, **Major 1(CI 게이트)**, Minor 3, 확인 불가 5. 단위·통합·SSR 테스트는 50/51+29/29 통과했고(1건 실패는 테스트 하니스 단정 오류), in-app Chromium 실조작으로 홈 검색·카드 선택·독 갱신, 비교 토글(차이점만 48행 숨김)·상태 안내까지 기대대로 동작했습니다. 출처 URL 87종 전수 생존(0 dead). 애플리케이션 기능 결함은 발견되지 않았고, CI 게이트 차단(S3-01)과 테스트 하니스 포트 의존(S3-02), 브라우저 E2E 부재(S3-03)가 남습니다.

## 재검수 대조 (v1 대비)

- v1 Minor S3-01(E2E 자동화 부재) → **미해결**(S3-03). v1 S3-02(포트 의존) → **재현**해 S3-02 유지. v1 기능 결함 0건 → 이번에도 기능 결함 0건.
- 신규: S3-01 `tests/schema-bundle.test.ts:52` 실패(4878a0b 프리렌더링 리팩터 이후 청크 단정 회귀 + Windows 경로 정규식).

## 검수 컨텍스트

| 항목 | 값 | 근거 |
| :--- | :--- | :--- |
| 프로젝트명 | honest-fruit | `package.json:2` |
| 검수 대상 환경 | 로컬 dev `http://localhost:4321` + 운영 HTTP 교차 | 실행 로그 |
| 핵심 사용자 여정 | 홈 검색→필터→카드 선택→비교 이동 / 비교 페이지 토글·구성·스왑·뒤로가기 | `src/pages/index.astro`, `src/pages/compare/[pair].astro` |
| 실행 가능한 테스트 명령어 | `npm test`, `npm run test:vitest`, `npm run check` | `package.json:8-24` |
| 테스트 계정 및 역할 | **N/A** — 계정·로그인·권한 없음(공개 읽기 전용) | `src/pages/*` |
| 외부 연동 모드 | **N/A** — 결제·이메일·웹훅 없음 | `package.json:25-37` |

## 1. 실행 명령 및 결과 로그

| 명령어 | 종료 코드 | 요약 (Pass / Fail / Skip) | 비고 |
| :--- | :--- | :--- | :--- |
| `npm run check` | 0 | Pass — 65 files, 0 errors / 0 warnings / 1 hint | Astro + TypeScript |
| `npm test` | 1 | **Fail — 51 tests 50 pass 1 fail** | `tests/schema-bundle.test.ts:52` AssertionError `dist/server/chunks/ must contain measured_*.mjs` |
| `npm run test:vitest` | 0(단독)/1(병행) | 단독 Pass 7 files 29/29 / **병행 Fail Errors 1**(dev 서버 4321 존재 시 global-setup 타임아웃 120s) | S3-02 |
| `npm run validate:data` | 0 | Pass — 196종(경고 13건) | 데이터 스키마·식별자 |
| 출처 URL 생존(87 unique) | 0 dead | HEAD/GET <400 전수 | `src/data/groups/*.ts`+`models.ts` 추출 |

**schema-bundle.test.ts:52 근원(재현·bisect):** (1) 정규식 `/\/chunks\/measured_[^/]+\.mjs$/`가 Windows 경로 구분자(`\`)에 미매칭 — 88b8fcd(테스트 도입 커밋) worktree에서 chunk `measured_DQmLIkFJ.mjs` 존재에도 동일 실패. (2) 4878a0b(프리렌더링) 이후 HEAD 빌드는 `dist/server/chunks`에 `measured_*.mjs` **청크 자체 소멸**(9 chunks, measured 데이터는 `_pair__B-JDLU0l.mjs`로 인라인, `source_name: "Notebookcheck"` 2163행 확인) → Linux CI에서도 line 52 단정 실패 예상(CI 실제 run 확인 불가). zod 런타임 회귀 가드(54-63행)는 현행 0 hits **Pass** — 실질 보호 정상.

### 실조작 E2E 상세 (in-app Chromium)

| 여정 | 기대 | 실제 |
| :--- | :--- | :--- |
| 홈 카드 클릭 | 선택 토글·독 갱신·페이지 이동 없음 | `aria-pressed false→true`, `#dock-count 비교 선택 2/2`, URL 유지(토글 의도) — 단 `<a>` 링크 오용(S2-01) |
| 검색 `M5 Pro` | 결과 축소·건수 안내 | `4종 표시`, 카드 필터링 |
| 검색 지우기 | 전체 복원 | `196종 표시` 복원 |
| 비교 `차이점만` 토글 | 행 숨김·`aria-pressed` 갱신 | `false→true`, body class `diff-only`, `display:none` 행 **48** |
| 테마 토글 | 저장·반영 | 클릭 후 `dataset.theme light`, `aria-pressed=true`(반전 S2-06) |
| 포커스 | Tab 순회 가시 | hub-link focus outline 2px solid paper 확인 |
| 운영 CSP 차단 | 콘솔 0 기대 | **2건 위반**(S7-01) |

## 2. 발견된 결함 (기능·API 계약·데이터 정합성)

| ID | 심각도 | 영역 | 위치 (`파일:라인` 또는 엔드포인트) | 재현 절차 및 근거 인용 | 권고 조치 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S3-01 | Major | 테스트(CI 게이트) | `tests/schema-bundle.test.ts:41-52`, `.github/workflows/deploy.yml:39` | `npm test` exit 1 — 4878a0b 이후 `measured_*.mjs` 청크 소멸로 단정 실패(Windows에서는 경로 정규식도 미매칭). CI validate 잡 차단 구간(Step 1 S1-06·Step 6 S6-06 연동). 앱 기능 회귀 아님(zod 가드 Pass). | 단정을 청크 인라인 현행에 맞게 수정(또는 경로 정규화)+CI 재확인. |
| S3-02 | Minor | 테스트 하니스 | `tests/vitest/global-setup.ts:25-28` | 로컬 dev 서버(4321) 병행 시 `waitForServer` 타임아웃(120s) Errors 1 no tests(재현 2026-12-23, duration 123s). CI 단독 실행 Pass. 부작용: teardown이 기존 dev 서버(pid 8640) 중단. | 기존 서버 재사용 또는 충돌 메시지 명확화. |
| S3-03 | Minor | 테스트 자동화 | `package.json:14-15`, `.github/workflows/deploy.yml:38-41` | CI는 단위+vitest만 실행, 브라우저 E2E(Playwright 등) 저장소 없음(v1 미해결) — 이번 실조작 여정 회귀 보호 없음. | headless E2E 스위트 CI 추가 권고. |
| S3-04 | Minor | 카피(상태 안내) | 비교 페이지 `role="status"` 2건 | 실측 상태 안내 텍스트 비어 있음(`["",""]`) — `role="status"` 요소가 즉시 비어 선언돼 SR 전달 시점 공백 가능(정적 구조 확인, 실SR 미실시). | 상태 메시지 노출 조건 재확인(Unverified 보완). |

## 3. 테스트 커버리지 공백 및 확인 불가 항목

- **N/A(기능 없음):** 인증·세션·RBAC(계정 없음), 결제·주문·취소/환불·알림·웹훅(외부 연동 없음), 관리자 API(없음), 트랜잭션·동시성·멱등성 쓰기(읽기 전용).
- 검색어 특수문자·초장문 입력, 버튼 연타 중복 제출(폼 제출 없음) E2E 미검증.
- PNG 저장·링크 복사는 클립보드/파일 픽커 도구 제약으로 실조작 생략(단위 테스트 `version-toast.test.ts`·`home.test.ts` 커버).
- 실기기(iOS Safari)·스크린리더(NVDA/VoiceOver) 순회 실행 불가.
- 출처 URL 87종(추출 패턴 한계) 전수 생존 0 dead — v1 190 URL 검사(`docs/site-review-2026-12-09.md`)와 교차 권장.
- 콘솔 WebSocket Back-Forward Cache 메시지 dev HMR 특유(앱 결함 아님).
