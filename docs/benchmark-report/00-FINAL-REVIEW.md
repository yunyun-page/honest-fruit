# Phase 4 — 최종 종합 검토물 및 고도화 청사진 (To-Be Upgrade Plan)

- 기준 프로젝트: HonestFruit (`main` @ 작업 시작, Git clean, origin/main 동기화)
- 기준점 문서: `docs/benchmark-report/01-as-is-baseline.md`
- 발견 대상 선정 문서: `docs/benchmark-report/02-discovery-and-selection.md`
- 심층 해부 문서: `docs/benchmark-report/03-deep-dive-analysis.md` + 하위 파일 3개
- 모든 수치·경로는 실제 코드/문서/1차 출처로 검증된 것만 기록. 미확인 항목은 `미확인` 표기.

---

## 1. Executive Summary & 자동 결정 내역

### 1.1 현재 프로젝트의 객관적 위치

HonestFruit는 **Apple 기기 공식 사양 + 출처가 확인된 실측값을 1:1 비교**하는 니치 비교 사이트다.
Cloudflare Workers(Astro 7 output server, session: false) 위에 Zod 4 discriminated union 스키마로 데이터 무결성을 강제한다.
"확인되지 않은 값은 미측정으로 표시하고 0으로 채우지 않음"이라는 원칙을 스키마(MeasurementSchema, `src/schemas/device.ts` lines 31-54)와 운영에 관철하는 점이 핵심 차별화 요소다.

**강점**:
- 자동 판정(우위 개수 + 차이, 주관적 점수 없음, `src/lib/verdict.ts` lines 23-58)
- 차이 강조("차이점만" 토글, `src/pages/compare/[pair].astro` line 218)
- 공유용 PNG 카드 다운로드(`compare/[pair].astro` line 256)
- 다크 모드 + 라이트 스킴, axe 위반 0건(`docs/site-review-2026-12-09.md` lines 78-93)
- 스티키 비교 바 + 섹션 점프(`compare/[pair].astro` lines 205-220, 149-158)
- 식별자 검색(모델 식별자 Mac17,2 등, B-03 구현 완료)
- 보안 헤더(CSP/HSTS, `src/middleware.ts`)

**치명적 격차 5가지** (Phase 3 검증 결과):
1. **실측 커버리지 극단적 낮음**: applicable 실측 항목 1,497건 중 measured 259건 = **17.3%** (`01-as-is-baseline.md` 4.3 계측 결과)
2. **그룹별 실측 0% 임계**: mac-pro 0/11, imac 0/44, watch 0/66, airpods 0/55, silicon 0/215 등 8개 그룹 실측 전무(`01-as-is-baseline.md` 4.3)
3. **용량별 가격 미지원**: 모델당 시작가 1개만, `PricingSchema`에 capacity 필드 없음(`src/schemas/device.ts` lines 88-98, backlog B-05)
4. **그룹 간 비교 불가**: 이종 비교(iPhone vs Mac) 302 리다이렉트(`compare/[pair].astro` lines 40-45)
5. **3개 이상 비교 불가**: 비교 독 2개 고정(`src/scripts/home.ts` line 474 `selectedIds.length >= 2 → shift`)

### 1.2 가장 강력한 벤치마크 톱3

| 순위 | 대상 | 카테고리 | 선정 근거 |
| :--- | :--- | :--- | :--- |
| 1 | **Apple 공식 비교** (apple.com/compare) | 직접 경쟁 상용 | 1차 출처(웹 스냅샷 2026-12-26)로 직접 확인. 용량별 가격·크기/무게/마감/방수 섹션 보유. HonestFruit 백로그(B-01/B-02/B-05) 해결 방향의 정석. |
| 2 | **Notebookcheck.com** | 직접 경쟁(실측 출처) | 실측 벤치마크의 1차 출처. "동일 도구·구성·반복 조건만 measured" 보류 정책이 HonestFruit MeasurementSchema 원칙과 일치(`01-as-is-baseline.md` 4.3, 사전 보고서 후속조치 1-71). |
| 3 | **Versus.com** | 직접 경쟁(UI) | 항목별 승패·점수·순위, 카드형 UI. HonestFruit "점수 없음" 설계 원칙과 반대이므로 UI 레퍼런스로만 한정(`03c-versus-appledb.md`). |

### 1.3 자동 결정 내역 (에이전트 추천 값 + 근거)

| # | 자동 결정 항목 | 추천 값 | 근거 |
| :--- | :--- | :--- | :--- |
| AD-1 | 오픈소스 선정 기준 | 스타 수보다 **설계 품질·핵심 구현 패턴 우선** | AGENTS.md 키 컨벤션. littlebyteorg/appledb(스타 648)는 Apple 기기 스펙 DB로 도메인 일치성이 가장 높으나 라이선스·활성도 미확인 → 참조만. |
| AD-2 | Phase 3 직접 경쟁 포함 범위 | Apple 공식 비교 / Notebookcheck / Versus / appledb / GSMArena 모두 포함 | GSMArena는 Turnstile 차단(직접 대조 불가) → 배터리 mAh 참조 출처로 한정(`02-discovery-and-selection.md`). |
| AD-3 | 실패 사례 범위 | GSMArena 봇 차단 + 오픈소스(appledb) 정체 2건 | 추가 발굴 시 누적. 외부 의존 데이터의 봇 차단·정체 리스크를 HonestFruit의 "1차 출처 우선" 원칙과 대조. |
| AD-4 | 치명적 격차 선정 | 실측 17.3% / 그룹별 0% / 용량별 가격 / 그룹 간 비교 / 3개 비교 불가 | 01-as-is-baseline 4.3 계측 결과 + compare/[pair].astro 라우트 로직 + src/schemas/device.ts 스키마로 직접 검증된 항목만. |
| AD-5 | Track A/B/C 우선순위 | Track A(즉시 투입) > Track B(핵심 UX) > Track C(구조 리팩토링) | 기존 구조 유지로 체감 품질을 가장 빠르게 올릴 수 있는 순서. |

---

## 2. 종합 비교 매트릭스

`현재 프로젝트`를 첫 행에 고정. 미확인 항목은 `미확인` 표기.

| 비교 항목 | 현재 프로젝트 (HonestFruit) | Apple 공식 비교 | Notebookcheck | Versus.com | littlebyteorg/appledb |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **도메인/형태** | 정적+SSR 비교 사이트(Cloudflare Workers) | 상용(Apple Inc.) | 상용(리뷰+차트 DB) | 상용(광고·제휴) | 오픈소스 DB(활성도 미확인) |
| **1차 출처 검증** | Zod 스키마 + source_url/checked_at 강제 | Apple 공식(자체) | 리뷰 출처 명시(차트 기반) | 미확인 | 미확인(라이선스 미확인) |
| **실측 커버리지** | 17.3% (259/1,497 applicable) | 실측 없음 | 풍부(Geekbench/Cinebench/Metal 등) | 미확인 | 미확인 |
| **자동 판정** | 우위 개수 + 차이 (점수 없음) | 없음(스펙 나열만) | 없음 | ★점수·카테고리 평균·순위 | 미확인 |
| **차이 강조** | "차이점만" 토글 + 막대 시각화 | 없음 | 차트 시각화 | 항목별 승패 표시 | 미확인 |
| **공유** | URL + PNG 카드 다운로드 | URL만 | URL | URL | 미확인 |
| **용량별 가격** | 없음(모델당 시작가 1개) | 보유(128GB~2TB 단계) | 미확인 | 최저가·제휴 링크 | 미확인 |
| **크기/무게/마감** | 비교 화면 기본 행 추가(보강 중) | Size and Weight / Finish 섹션 보유 | 미확인 | 미확인 | 미확인 |
| **식별자 검색** | 모델 식별자(Mac17,2) 부분 지원, Axxxx·EMC 미지원 | 모델명 드롭다운만 | 미확인 | 미확인 | 미확인 |
| **그룹 간 비교** | 불가(지정 기본쌍만, 302) | 동일 기종 내만 | 미확인 | 미확인 | 미확인 |
| **3개 이상 비교** | 불가(2개 고정) | 2개 드롭다운 | 미확인 | 미확인 | 미확인 |
| **CTO/구성별 비교** | 불가(CTO 배열 전량 빈 배열) | 구성 변형 별도 제품 | 미확인 | 미확인 | 미확인 |
| **오프라인/PWA** | 없음 | 없음 | 없음 | 없음 | 미확인 |
| **대량 작업/CSV export** | 없음 | 없음 | 없음 | 없음 | 미확인 |
| **사용자 계정/즐겨찾기** | 없음(session false) | 없음 | 미확인 | 미확인 | 미확인 |
| **키보드 단축키** | 없음 | 미확인 | 미확인 | 미확인 | 미확인 |
| **스켈레톤/스트리밍** | 없음(SSR 전체 교체) | 없음 | 캔버스 차트 | 미확인 | 미확인 |
| **다크 모드** | 보유(테마 토글) | 미확인(라이트 기반) | 미확인 | 미확인 | 미확인 |
| **접근성(a11y)** | axe 위반 0건, color-contrast 전 쌍 통과 | 미확인 | 미확인 | 미확인 | 미확인 |
| **아키텍처** | Astro 7 + Zod 4 + Cloudflare Workers, session false | 미확인(상용) | 미확인(상용) | 미확인(상용) | JSON/DB 추정 |
| **번들 전략** | assetsInlineLimit 0, SSR minify, 그룹 모듈 지연 import | 미확인 | 미확인 | 미확인 | 미확인 |
| **보안 헤더** | CSP/HSTS/nosniff/referrer/permissions | 미확인 | 미확인 | 미확인 | 미확인 |
| **테스트** | node:test 9 + Vitest 9, E2E 없음, 성능 회귀 없음 | 미확인 | 미확인 | 미확인 | 미확인 |
| **라이선스** | 저장소 Public, 코드 라이선스 파일 미확인 | proprietary | 상용 | 상용 | 라이선스 미확인 |

---

## 3. 차용할 베스트 프랙티스 vs 절대 피해야 할 안티패턴

### 3.1 차용할 베스트 프랙티스 (영역별)

| 영역 | 베스트 프랙티스 | 출처 | 현재 프로젝트 적용 가능성 |
| :--- | :--- | :--- | :--- |
| 데이터 무결성 | 측정된 값에 source_name/source_url/test_config/tool_version/measured_at 강제, 미측정은 null+reason | HonestFruit 자체(선도적) | 이미 구현됨(`src/schemas/device.ts` lines 31-54) |
| 실측 수집 정책 | 동일 도구·구성·반복 조건만 measured, 불일치 시 보류, 측정일·유닛 구성 명시 | Notebookcheck(`03b-notebookcheck.md`) | 이미 원칙 일치. 커버리지 제고가 과제. |
| 자동 판정 | 주관적 점수·가중치 배제, 우위 개수 + 차이만 | HonestFruit 자체(선도적) | 이미 구현됨(`src/lib/verdict.ts`) |
| 차이 강조 | "차이점만" 토글 + 수치 차이 카드 + 막대 시각화 | HonestFruit 자체(선도적, Apple 대비 우위) | 이미 구현됨(`compare/[pair].astro` lines 217-218, 294-312) |
| 공유 | 비교 URL + PNG 카드 다운로드 | HonestFruit 자체(Apple 대비 우위) | 이미 구현됨(`compare/[pair].astro` line 256) |
| 용량별 가격 | 모델당 128GB/256GB/512GB/1TB/2TB 단계별 가격 표기 | Apple 공식(`03a-apple-compare.md`) | 백로그 B-05. PriceEntry 스키마 확장 필요. |
| 크기/무게/마감 | Size and Weight / Finish 섹션을 비교 행으로 제공 | Apple 공식(`03a-apple-compare.md`) | B-01/B-02로 103종 채움 완료, 비교 화면 행 추가 필요. |
| 식별자 검색 | 모델 식별자(Mac17,2) 정규화 검색(콤마·공백 무관) | HonestFruit 자체(B-03 구현 완료) | 이미 구현됨. Axxxx·EMC는 미지원. |
| 접근성 | axe 위반 0건, color-contrast 토큰 계산, 링크 밑줄, 건너뛰기 링크 | HonestFruit 자체(`docs/site-review-2026-12-09.md`) | 이미 구현됨. 스크린리더 실기(R-09) 미실시. |
| 보안 헤더 | CSP prod script-src 'self' + 정적 분석 비콘만, 인라인 핸들러 금지, HSTS | HonestFruit 자체(`src/middleware.ts`) | 이미 구현됨. |

### 3.2 절대 피해야 할 안티패턴

| 안티패턴 | 이유 | 출처 | 현재 프로젝트 현황 |
| :--- | :--- | :--- | :--- |
| 외부 데이터 의존(봇 차단 대상) | GSMArena Turnstile로 직접 대조 불가. 스크래핑 기반 데이터는 안정성 낮음. | GSMArena(`03c-versus-appledb.md`) | HonestFruit는 Apple 공식 1차 출처 우선. 준수 중. |
| 주관적 점수·가중치 판정 | 사용자 오해 소스. HonestFruit 설계 원칙("점수 없음")과 반대. | Versus.com(`03c-versus-appledb.md`) | 미구현(원칙 준수). |
| 빈 값을 0으로 대체 | 측정 불확실성을 은폐. "미측정" 원칙 위반. | AGENTS.md 프로젝트 규칙 | 미발생(스키마로 강제). |
| 미사용 스키마 필드 잔존 | capabilities(사용 0), CTO 배열(전량 빈), price_history(사용 0) — 코드 혼선 요인. | `docs/site-review-2026-12-09.md` line 71 | 잔존(S3 결정 보류). |
| 소스맵 배포 포함 | dist 비대화(2.05MB), 보안 노출. | R-05(`docs/site-review-2026-12-09.md` line 32) | 잔존. |
| 무효 쌍 URL 302 홈 리다이렉트 | 404가 정확한 응답. | R-07(`docs/site-review-2026-12-09.md` line 134) | 잔존. |
| 단일 파일 거대화(models.ts 4,700줄 → 그룹 파일 361KB) | 충돌·리뷰 부담. | R-02(`docs/site-review-2026-12-09.md` line 69) | 잔존. |

---

## 4. 현재 코드베이스 적용 고도화 청사진 (To-Be Upgrade Plan)

모든 항목에 **[벤치마크 출처 / 현재 프로젝트 문제점 및 실제 파일·모듈 경로 / 구체적 구현·리팩토링 방안 / 기대 효과 / 도입 리스크 및 기존 기능 영향(Breaking Change) 여부]**를 필수 명시.

---

### Track A — 즉시 투입·고임팩트 (기존 구조 유지, 체감 품질·성능·UX 빠른 제고)

#### A-1. 소스맵 2.05MB 배포 제외 + 무효 쌍 302→404 전환

- **벤치마크 출처**: `docs/site-review-2026-12-09.md` Phase 1(lines 27-32), Phase 6(R-05, R-07)
- **현재 문제점 및 경로**: 소스맵 10개 2.05MB가 dist에 포함(빌드 산출물 비대화). 무효 쌍 URL이 302 홈 리다이렉트(정확한 404 아님). `astro.config.mjs` sourcemap:false임에도 .map 잔존.
- **구현 방안**: (1) `astro.config.mjs` Vite 빌드에서 sourcemap 명시 false 재확인 + dist/.map 업로드 제외. (2) `src/pages/compare/[pair].astro` 무효 쌍 처리 시 `new Response(null, {status: 404})`로 변경(현재 lines 34, 53 404는 이미 있음, 라우트 분기 검토).
- **기대 효과**: 배포 산출물 크기 감소, SEO/크롤러 정확도 향상, 사용자 혼동 감소.
- **도입 리스크 및 Breaking Change**: 낮음. 302에 의존하는 외부 링크가 있으면 404로 변경(테스트 `tests/compare-index.test.ts` 등 확인 필요).

#### A-2. 실측 아코디언 미측정 상태 시각적 구분 강화 (스켈레톤 대체)

- **벤치마크 출처**: HonestFruit 자체(`compare/[pair].astro` lines 379-386 allUnmeasured 닫힘+상태 문구), Notebookcheck 보류 정책(`03b-notebookcheck.md`)
- **현재 문제점 및 경로**: 실측 미측정 항목이 `details.spec-accordion`으로 접힘 + "실측 1차 출처 수집 대기 중" 문구만. 시각적 피드백 약함. `src/lib/spec-builders.ts` metricGroups 구성.
- **구현 방안**: 측정 여부를 행 단위 배지(`data-measured="true/false"` 이미 있음, line 392)로 시각화 + 미측정 항목에 측정 필요 사유(reason) 표시 강화. 스켈레톤은 SSR 특성상 전체 교체이므로 미적용, 대신 상태 문구 개선.
- **기대 효과**: 사용자가 "어떤 항목이 측정되지 않았는지" 즉시 인지, 데이터 무결성 신뢰도 향상.
- **도입 리스크 및 Breaking Change**: 낮음. CSS 클래스 추가만, 기존 로직 미변경.

#### A-3. 가격 행에 출처 링크 명확화 + price_note 표시 개선

- **벤치마크 출처**: Apple 공식 비교 용량별 가격(`03a-apple-compare.md`), HonestFruit 가격 메모 B-06(`docs/competitor-benchmark-2026-12-09.md` line 104)
- **현재 문제점 및 경로**: 가격 출처 링크가 `priceA?.source_url`로 개별 출력(`compare/[pair].astro` lines 421-423). price_note가 있는 경우 사용자 인지 약함(lines 429-433).
- **구현 방안**: 가격 행에 "출처 확인일(checked_at)" 추가 표시, price_note를 별도 배지/툴팁으로 강조. `src/lib/format.ts` 가격 포맷 재사용.
- **기대 효과**: 가격 신뢰성 투명도 향상, 티어 가격 미확인 사유 명확화.
- **도입 리스크 및 Breaking Change**: 낮음. 표시 계층만 변경.

---

### Track B — 핵심 기능·UX 고도화 및 차별화 (경쟁작 약점 공략)

#### B-1. 용량별 가격 행 추가 (128GB/256GB/512GB/1TB/2TB)

- **벤치마크 출처**: Apple 공식 비교 Capacity 섹션(`03a-apple-compare.md`, 웹 스냅샷 2026-12-26)
- **현재 문제점 및 경로**: 모델당 시작가 1개만. `PricingSchema`(`src/schemas/device.ts` lines 88-98)에 capacity 필드 없음. `priceTypeLabel`(`src/lib/compare.ts` lines 39-43)로 출시가/현재가/교육가만. Backlog B-05(`docs/competitor-benchmark-2026-12-09.md` line 467).
- **구현 방안**: `PriceEntrySchema`에 `capacity_gb: z.number().int().positive().optional()` 추가. 비교 페이지 가격 행을 용량별로 분할 출력(Apple 공식 Capacity 섹션 패턴). `pickPrice`(`src/lib/compare.ts` lines 62-74)는 시작가 유지, 용량별 행은 별도 렌더링.
- **기대 효과**: 구성별 가격 비교 정확도, 구매 결정 정보 보강. Apple 공식 비교와 동등 이상.
- **도입 리스크 및 Breaking Change**: 중간. 스키마 변경으로 기존 데이터 마이그레이션 필요(모든 모델에 capacity_gb 보강). 기존 가격 행 로직 호환 유지 필요.

#### B-2. 크기/무게/마감/방수 비교 행 완전 표기 (B-01/B-02 완료 후 비교 화면 연계)

- **벤치마크 출처**: Apple 공식 비교 Size and Weight / Finish(`03a-apple-compare.md`), HonestFruit B-01/B-02(`docs/competitor-benchmark-2026-12-09.md` lines 79-82, 463-464)
- **현재 문제점 및 경로**: 크기/무게/마감 데이터는 103종 채움 완료지만 비교 화면 기본 행 연계가 미완성(사전 보고서 line 80 "비교 화면 기본 식별·핵심 비교에 행 추가" 부분적). `src/lib/spec-builders.ts` buildMacSpecs lines 109-111에 이미 행 존재하나 누락 모델 처리 필요.
- **구현 방안**: 모든 모델의 `dimensions`/`weight_g`/`finishes`/`water_resistance`를 SpecTable 행으로 완전 연계. 누락 모델(iPhone Duo 크기 등)은 `미측정` + reason 표시(0 채우지 않음).
- **기대 효과**: 물리적 사양 비교 완성도, Apple 공식 비교 동등 수준.
- **도입 리스크 및 Breaking Change**: 낮음. 데이터 보강 + SpecTable 행 연계.

#### B-3. 교차 그룹 비교(이종 비교) 제한적 허용

- **벤치마크 출처**: HonestFruit 자체 Gap(Apple 공식 비교도 동일 기종 내만), `03a-apple-compare.md`
- **현재 문제점 및 경로**: `compare/[pair].astro` lines 40-45에서 `groupA !== groupB && !allowedCrossPair` 시 302 리다이렉트. Mac Pro 단일 모델 예외만 허용(lines 40-41).
- **구현 방안**: `allowedCrossPair`를 명시된 교차 그룹 쌍 화이트리스트로 확장(예: Mac Pro ↔ Mac Studio, iPhone ↔ iPad 동일 세대). 비교 페이지 스펙 행 통합(`buildCompareSpecs` 패밀리 분기 확장, `src/lib/spec-builders.ts` lines 389-395). 이종 비교 시 공통 교집합 행만 표시.
- **기대效果**: Apple 생태계 전체 기기 비교 시나리오 지원(현재 프로젝트 최대 Gap 중 하나).
- **도입 리스크 및 Breaking Change**: 중간. 라우트 가드 변경, `spec-builders.ts` 패밀리 분기 추가. 기존 동일 그룹 비교 영향 없음.

#### B-4. 키보드 단축키 추가 (파워 유저 UX)

- **벤치마크 출처**: 웹 접근성 모범 사례(미확인, HonestFruit 자체 Gap)
- **현재 문제점 및 경로**: 홈·비교 모두 키보드 단축키 없음(`01-as-is-baseline.md` 3.4). 검색/필터/정렬/독 선택 모두 마우스 의존.
- **구현 방안**: `src/scripts/home.ts`에 키보드 이벤트 리스너 추가(`/` 검색 포커스, `Esc` 지우기, `1~2` 독 선택, `Enter` 비교 이동). `compare.ts`에 섹션 점프 단축키. `aria-label`로 단축키 안내.
- **기대 효과**: 파워 유저 조작 속도, 접근성 보완.
- **도입 리스크 및 Breaking Change**: 낮음. 기존 클릭 이벤트와 병존.

---

### Track C — 구조적 리팩토링·성능 스케일링 (장기 확장성 및 성능 한계 돌파)

#### C-1. models.ts 그룹별 파일 분리 + 하드코딩 slice 순서 제거

- **벤치마크 출처**: `docs/site-review-2026-12-09.md` Phase 3(line 69, R-02), AGENTS.md 디렉토리 맵(`src/data/groups/` 분할 이미 존재)
- **현재 문제점 및 경로**: `src/data/models.ts` lines 19-41이 `macbookModels.slice(0,12)` 등 하드코딩된 offset 순서로 세대 코호트 유지. 데이터 추가 시 offset 산술 깨짐 위험. `models.ts` 162줄 단일 진입점.
- **구현 방안**: groups/*.ts를 소스 오브 진실로 하고, `models.ts`는 조립만 담당. slice offset 대신 그룹별 `export default` 배열을 순회해 조립. 기본쌍 순서 로직(`defaultPairForGroup`)은 release_date/세대 우선순위 유지.
- **기대 효과**: 데이터 추가 시 충돌·리뷰 부담 감소, 모듈 결합도 낮춤.
- **도입 리스크 및 Breaking Change**: 중간. 기본쌍 순서 변경 가능성 → `tests/compare-index.test.ts`, `tests/logic.test.ts`로 순서 단언 재검증 필요.

#### C-2. 실측 데이터 파이프라인 자동화 (커버리지 17.3% → 제고)

- **벤치마크 출처**: Notebookcheck 유닛 구성 일치 보류 정책(`03b-notebookcheck.md`), HonestFruit MeasurementSchema(`src/schemas/device.ts` lines 31-54)
- **현재 문제점 및 경로**: 실측 259/1,497(17.3%), Watch/iMac/MacPro 0%. 수동 기록 방식(`docs/competitor-benchmark-2026-12-09.md` 후속조치 1-71). Notebookcheck는 봇 차단·차트 캔버스로 자동 추출 어려움.
- **구현 방안**: (1) Notebookcheck 프로세서 페이지/리뷰 차트에서 Geekbench/Cinebench/Metal 수치 반자동 추출 스크립트. (2) 유닛 구성(코어·RAM·GPU) 일치 확인 후만 `measured` 등록, 불일치 시 `unmeasured`+reason. (3) `measured_at`·`source_url`·`tool_version` 필수. (4) 정기 검증 워크플로우(GitHub Actions).
- **기대 효과**: 실측 커버리지 제고, 데이터 신뢰도, MacBook/iPhone 중심에서 Watch/iMac/MacPro로 확장.
- **도입 리스크 및 Breaking Change**: 높음. Notebookcheck 봇 차단·이용 약관, 차트 행 순서 불일치(`03b-notebookcheck.md` 후속조치 63), 데이터 마이그레이션. 기존 미측정 항목에 영향 없음(추가만).

#### C-3. 비교 상태 세션 persistence (Dock 선택 페이지 전환 유지)

- **벤치마크 출처**: HonestFruit 자체 Gap(`astro.config.mjs` line 87 session: false), `src/scripts/home.ts` lines 384-494 독 선택 상태는 메모리 내만
- **현재 문제점 및 경로**: `session: false`로 상태 비저장. 홈에서 독 선택 후 비교 페이지 이동 시 선택 정보는 URL 기본쌍에만. 임의 쌍 선택 상태는 페이지 전환 시 소실.
- **구현 방안**: 비교 선택 ID를 URL query parameter(`?select=aId,bId`)로 인코딩하거나 `localStorage`에 저장. 비교 페이지에서 읽어 초기 선택 적용. `astro.config.mjs` session 유지 검토(또는 클라이언트 스토리지로 대체).
- **기대 효과**: 사용자 비교 흐름 연속성, 이탈 감소.
- **도입 리스크 및 Breaking Change**: 낮음~중간. `session: false`는 의도적 설계(세션 KV 비활성). 클라이언트 `localStorage`로 대체하면 세션 의존 제거 가능.

#### C-4. 3개 이상 비교 지원

- **벤치마크 출처**: HonestFruit 자체 Gap(`src/scripts/home.ts` line 474)
- **현재 문제점 및 경로**: `selectedIds.length >= 2 → shift`로 2개 고정. 비교 페이지 라우트 `/compare/[pair]`도 2개 모델 전용.
- **구현 방안**: 독 선택을 N개로 확장, 비교 라우트를 `/compare/[...ids]`로 일반화 또는 쿼리 스트림 다중 ID. `buildCompareSpecs`는 2개 모델 전용 → N개 행렬 비교 UI로 재설계.
- **기대 효과**: 다중 기기 동시 비교(파워 유저).
- **도입 리스크 및 Breaking Change**: 높음. 라우트·UI·스펙 빌더 대폭 변경. 기존 `/compare/[pair]` 라우트 호환 유지 필요(마이그레이션期間).

---

## 5. 검증된 1차 출처 목록 (전체)

| # | 출처 유형 | URL/경로 | 확인 내용 |
| :--- | :--- | :--- | :--- |
| 1 | 공식 웹사이트 | https://www.apple.com/iphone/compare/ | iPhone Compare 드롭다운 42종, 용량별 가격, 크기/무게/마감, 방수, 스펙 표(2026-12-26 웹 스냅샷) |
| 2 | 공식 웹사이트 | https://www.apple.com/mac/compare/ | Mac Compare 66종, 용량별 SSD 가격, 칩·RAM·배터리·포트 스펙(2026-12-26 웹 스냅샷) |
| 3 | 공식 웹사이트 | https://www.apple.com/imac/compare/ | iMac Compare 스펙(2026-12-26 웹 스냅샷) |
| 4 | GitHub 저장소 | https://github.com/littlebyteorg/appledb | 스타 648, Apple 기기 스펙 DB(라이선스·활성도 미확인) |
| 5 | GitHub 저장소 | https://github.com/littlebyteorg/appledb-web | 스타 19, 웹 프론트엔드 |
| 6 | GitHub 저장소 | https://github.com/ptrkstr/Devices | 스타 18, Swift 패키지, theiphonewiki.com 연동 |
| 7 | GitHub 저장소 | https://github.com/blacktop/ipsw | 스타 4,099, iOS/macOS 펌웨어 분석(인접 도메인) |
| 8 | GitHub 저장소 | https://github.com/aryansbtloe/apple-device-screen-specs | 스타 2, Apple 기기 스펙 오픈 데이터셋 |
| 9 | GitHub 저장소 | https://github.com/34306/devices | 스타 5, Apple 기기 목록 웹 |
| 10 | 사전 벤치마크 보고서 | `docs/competitor-benchmark-2026-12-09.md` | Apple 공식 비교·Versus·EveryMac·GSMArena 기능 1:1, 전 모델 토큰 검증, 실측 수집 후속조치 1-71 |
| 11 | 사전 사이트 검토 | `docs/site-review-2026-12-09.md` | 링크 생존, 빌드 산출물, 데이터 사실 검증, 코드·아키텍처, UX·접근성, 성능·보안·SEO, 잔여 백로그 R-01~R-09 |
| 12 | 현재 프로젝트 소스 | `src/schemas/device.ts` | Zod 4 DeviceSchema, MeasurementSchema discriminated union, PricingSchema, Mac/iPhone/iPad/Watch/Catalog 스펙 |
| 13 | 현재 프로젝트 소스 | `src/pages/compare/[pair].astro` | 비교 라우트 SSR, 그룹 간 비교 가드, 수치 차이 카드, 판정, 가격·플래그·마케팅·출처 섹션 |
| 14 | 현재 프로젝트 소스 | `src/pages/index.astro` | 홈 라우터, 검색·필터·정렬, 비교 독, 기본쌍, 바로가기 |
| 15 | 현재 프로젝트 소스 | `src/scripts/home.ts` | 검색 인덱스 지연 구성, O(1) 델타 DOM, 독 선택 배지 지연 생성/제거 |
| 16 | 현재 프로젝트 소스 | `src/lib/compare.ts` | pickPrice, makePriceRow, buildShareMetrics, sortByDifference, winnerOf, advantageRatio |
| 17 | 현재 프로젝트 소스 | `src/lib/verdict.ts` | buildVerdict(우위 개수 헤드라인), buildWorkloadNotes |
| 18 | 현재 프로젝트 소스 | `src/lib/spec-builders.ts` | buildMacSpecs/IphoneSpecs/IpadSpecs/WatchSpecs/CatalogSpecs, specGroups/metricGroups/shareRows/keyRows |
| 19 | 현재 프로젝트 소스 | `src/lib/measured.ts` | deviceMeasurements, measuredCoverage(계측 결과 17.3%), recentMeasurementLog |
| 20 | 현재 프로젝트 소스 | `src/data/models.ts` | 모델 조립, 기본쌍 계산(matchPredecessor/slotRelative/defaultPairForModel), 메모이제이션 |
| 21 | 현재 프로젝트 소스 | `src/middleware.ts` | CSP buildCsp, PRODUCTION_SECURITY_HEADERS, HSTS, onRequest |
| 22 | 현재 프로젝트 소스 | `astro.config.mjs` | output server, session false, syncCompareIndexPlugin, Vite assetsInlineLimit 0, SSR minify |
| 23 | 현재 프로젝트 소스 | `wrangler.jsonc` | Worker honest-fruit, custom_domain honestfruit.yunyun.page, workers_dev false, observability |
| 24 | 현재 프로젝트 문서 | `package.json` | 의존성(Astro 7.4.14, zod 4.6.7, sharp, tsx, vitest), scripts |
| 25 | 현재 프로젝트 문서 | `README.md` | 제품 정의, 미측정 표시 원칙, 스택, 배포(GitHub Secrets CLOUDFLARE_ACCOUNT_ID/API_TOKEN) |
| 26 | 현재 프로젝트 문서 | `AGENTS.md` (프로젝트) | 프로젝트 에이전트 지도, 명령어, 컨벤션, do not edit 파일 목록 |

---

## 6. Phase 4 완료 요약 (추천 실행 순서)

1. **Track A-1** (소스맵 제외 + 302→404): 즉시, 리스크 낮음.
2. **Track A-2** (실측 아코디언 시각화): 즉시, 리스크 낮음.
3. **Track A-3** (가격 출처/price_note 개선): 즉시, 리스크 낮음.
4. **Track B-1** (용량별 가격): 단기, 리스크 중간(스키마 변경).
5. **Track B-2** (크기/무게/마감 완전 표기): 단기, 리스크 낮음.
6. **Track B-3** (교차 그룹 비교): 중기, 리스크 중간.
7. **Track B-4** (키보드 단축키): 중기, 리스크 낮음.
8. **Track C-1** (models.ts 분리): 중장기, 리스크 중간(테스트 재검증).
9. **Track C-2** (실측 파이프라인 자동화): 중장기, 리스크 높음(봇 차단·이용 약관).
10. **Track C-3** (비교 상태 persistence): 중장기, 리스크 낮음~중간.
11. **Track C-4** (3개 이상 비교): 장기, 리스크 높음(라우트·UI 대폭 변경).
