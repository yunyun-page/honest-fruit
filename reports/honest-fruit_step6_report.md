# [honest-fruit] Step 6 검수 리포트: 배포 전 최종 점검 (Pre-Flight)

- **최종 배포 판정:** Conditional Go (S6-01~S6-04 필수 조치 후 재확인 전제)
- **대상 릴리즈:** `main @ aafcd5f` — 릴리즈 태그 없음(버전 `0.0.1`)
- **저장 파일:** `reports/honest-fruit_step6_report.md`
- **요약:** Blocker 0, **Major 4**, Minor 3, 확인 불가 4. 클린 빌드·타입 체크·단위 테스트는 통과했고 환경 변수 대조·스테이징 잔재·운영 noindex·파괴적 DB 마이그레이션(DB 없음)은 없습니다. 다만 **CI 게이트 실패 구간**(audit high exit 1 + schema-bundle test fail)과 롤백 런북·헬스체크/알람·릴리즈 노트 부재가 배포 전 필수 조치로 남습니다.

## 재검수 대조 (v1 대비)

- v1(Pre-Flight 내용이 step5 파일에 기록) Major S5-01 롤백 런북 → **미해결**(S6-01). S5-02 모니터링 알람 → **미해결**(S6-02). S5-03 릴리즈 노트 → **미해결**(S6-04). S5-04 버전 식별 → 미해결(S6-05 Minor).
- 신규: CI 게이트 차단(S6-06 Major) — v1 검수 시점(12/17)에는 없던 domutils high CVE 신규 게시 + schema-bundle 단정 회귀(4878a0b).

## 검수 컨텍스트

| 항목 | 값 | 근거 |
| :--- | :--- | :--- |
| 프로젝트명 | honest-fruit | `package.json:2` |
| 릴리즈 대상 브랜치/태그 | main @ `aafcd5f`(태그 없음, 버전 0.0.1) | `git log`, `package.json:4` |
| 빌드/CI 명령어 | `npm ci` → `npm audit` → `check` → `validate:data` → `test` → `test:vitest` → `build` → `wrangler deploy` | `.github/workflows/deploy.yml:32-55` |
| 인프라/배포 설정 경로 | `.github/workflows/deploy.yml`, `wrangler.jsonc`, `astro.config.mjs`, `public/_headers` | 코드 |
| DB 마이그레이션 경로 | **N/A** — DB 없음(정적 데이터 TS 모듈) | `src/data/*`, `wrangler.jsonc` |
| 환경 변수 템플릿 | `.env.example`(`PUBLIC_SITE_URL`, `SITE_URL_STRICT` 주석) | `.env.example:1-5` |

## 1. 빌드 및 사전 검증 실행 결과

| 항목 | 실행 명령 | 결과 | 비고 |
| :--- | :--- | :--- | :--- |
| Lint / Typecheck | `npm run check` | Pass | 65 files, 0 errors / 0 warnings / 1 hint(`version-toast.ts:97`) |
| 단위 테스트 | `npm test` | **Fail(게이트)** | 51 tests 50 pass 1 fail — `tests/schema-bundle.test.ts:52` Windows 경로 정규식 미매칭+4878a0b 청크 소멸(Step 3 S3-01) |
| 통합(SSR·엔드포인트) 테스트 | `npm run test:vitest` | Pass(단독) / **Fail(병행)** | 단독 7 files 29/29 pass; dev 서버 4321 병행 시 global-setup 타임아웃 120s Errors 1(Step 3 S3-02) |
| 데이터 검증 | `npm run validate:data` | Pass | 196종, 경고 13건 |
| 프로덕션 빌드 | `npm run build` | Pass | 12.16MB, `PUBLIC_SITE_URL` 미설정 경고 후 기본 도메인 사용(의도) |
| 의존성 감사 | `npm audit --audit-level=high` | **Fail(게이트) exit 1** | high 2(domutils)/moderate 4 — CI 임계 실패(Step 4 S4-02) |

## 2. 발견된 배포 리스크 및 결함

| ID | 심각도 | 영역 | 위치 (`파일:라인`) | 근거 인용 | 배포 전 필수 조치 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S6-01 | Major | 롤백 | `.github/workflows/deploy.yml:57-92` | 배포 스텝만 존재(`command: deploy`). 롤백 스크립트·런북(`wrangler rollback` 등)·이전 버전 복원 절차 문서 저장소에 없음(v1 미해결). | Cloudflare Workers 버전 롤백 절차 RUNBOOK 문서화. |
| S6-02 | Major | 모니터링 | `wrangler.jsonc:15-18` | `observability traces`만 있고 헬스체크(`/health`·`/ready` 라우트 없음 — `src/pages/*` grep 0건)·업타임·에러 알람 설정 저장소에 없음(v1 미해결). | 핵심 URL uptime 알람+에러 알림 설정, 온콜 채널 문서화. |
| S6-03 | Major | 롤백 트리거 | 저장소 전체 | 정량 롤백 트리거 기준(5xx%·p95 등)을 관측할 대시보드·알람 설정 부재, 기준 자체 미문서화(입력 컨텍스트 없음). | Step 7 기준 입력·런북 연결. |
| S6-04 | Major | 릴리즈 문서 | 저장소 루트 | CHANGELOG/릴리즈 노트·Known Issues 문서 없음(`package.json:4` 버전 0.0.1 고정, 태그 0건)(v1 미해결). | 릴리즈 노트 템플릿·Known Issues 정리. |
| S6-05 | Minor | 설정(버전 식별) | `package.json:4`, `src/pages/version.json.ts` | 버전 고정·태그 없어 배포 단위 추적 빌드 해시 의존(v1 미해결). | S6-04와 함께 처리. |
| S6-06 | Major | CI 게이트 | `.github/workflows/deploy.yml:33,39` | `npm audit --audit-level=high` exit 1(high 2건) + `npm test` schema-bundle fail로 **validate 잡 실패 구간** — main push 시 배포 사전 게이트 차단. | audit 해소(상위 Astro 업데이트) 및 테스트 단정 정상화 후 CI 재확인(Step 1 S1-06·Step 3 S3-01 연동). |
| S6-07 | Minor | 설정(헤더 정합) | `src/middleware.ts:48` vs 엣지 실측 | HSTS 미들웨어 31536000 vs 운영 응답 15552000 drift(Step 4 S4-06 동일). | 엣지 설정 문서화. |

**검사에서 이상 없음(Pass 항목):** 환경 변수 대조(코드 참조 `PUBLIC_SITE_URL`·`SITE_URL_STRICT` ↔ `.env.example:4-5` ↔ CI `deploy.yml:53` 일치, 런타임 시크릿 없음), 스테이징 URL·테스트 결제 키·`DEBUG=true` 잔재 0건, 운영 noindex 메타/헤더 없음(실측), DB 마이그레이션 N/A, 피처 플래그 N/A, 빌드 산출물 gitignore(`dist/`·`public/og/pairs/`·`.astro/`) clean 유지, 워크플로 액션 SHA 고정(160750c 이후) + 배포 잡 격리.

## 3. 운영자 수동 확인 필요 항목 (Human-in-the-Loop)

- Cloudflare 대시보드 현재 프로덕션 버전·배포 히스토리 및 롤백 대상 지정(접근 권한 없음).
- 도메인·SSL·HSTS 등 엣지 설정 지속성(`S6-07` drift 원인).
- GitHub Repository variables `PUBLIC_SITE_URL` 운영 도메인 여부.
- 업타임 알람·온콜 대기(S6-02 관련).
- 운영 데이터 없어 DB 스냅샷 백업 N/A.
