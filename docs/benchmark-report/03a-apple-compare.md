# Phase 3-A — Apple 공식 비교(apple.com/compare) vs HonestFruit 심층 해부

- 1차 출처: apple.com/iphone/compare, apple.com/mac/compare, apple.com/imac/compare(웹 스냅샷, 2026-12-26), 2026-12-09 사전 벤치마크 보고서(lines 1-470)
- 비교 기준: 현재 프로젝트(01-as-is-baseline.md)

---

## 1. 기능 완성도 및 엣지 케이스

### 1.1 Apple 공식 비교 — 보유 기능 (1차 출처 직접 확인)

| 항목 | 구현 방식 | 상세(1차 출처 근거) |
| :--- | :--- | :--- |
| 모델 선택 | 드롭다운 2개 + 모델 리스트 | iPhone 42종(구성 변형 포함), Mac 66종(구성 변형·Intel 포함)(사전 보고서 lines 33-38). 웹 스냅샷: iPhone Duo/18 Pro Max/18 Pro/17 Pro/17 Pro Max/Air/17/17e/16 Pro/16 Pro Max/16/16 Plus/16e/15 Pro/15 Pro Max/15/15 Plus/14 Pro/14 Pro Max/14/14 Plus/13 Pro/13 Pro Max/13 mini/13/SE(3)/SE(2)/12 Pro/12 Pro Max/12 mini/12/11 Pro/11 Pro Max/11/XS/XS Max/XR/X/8 Plus/8/7 Plus/7 ... |
| 가격 | 모델당 "From $XXXX" + 용량별 가격 | iPhone Duo: 256GB From $1,999 / 512GB $2,199 / 1TB $2,599 / 2TB $3,199. Mac: 모델당 용량별 SSD 가격(256GB/512GB/1TB/2TB/4TB)(웹 스냅샷 직접 확인) |
| 용량/구성별 가격 | Capacity 섹션 | 각 모델별 저장용량 옵션에 따른 가격 단계 표기(웹 스냅샷 lines Capacity) |
| 색상/마감 | Finish 섹션 | 티타늄/알루미늄 등 마감 표기(웹 스냅샷) |
| 크기/무게 | Size and Weight 섹션 | Height/Width/Depth/Weight(mm·인치·g·파운드)(웹 스냅샷) |
| 방수 | IP68 등급 표기 | "Rated IP68 (maximum depth of 6 meters up to 30 minutes)" |
| 자동 판정/점수 | 없음 | "스펙 나열"만, 승패 표시 없음, 점수 없음(사전 보고서 lines 9-21) |
| 차이 강조 | 없음 | "차이점만" 토글 없음 |
| 공유 | URL만 | PNG 카드 다운로드 없음 |
| 식별자 검색 | 없음 | 모델명 드롭다운만, 시리얼/EMC/식별자 조회 없음(사전 보고서 line 19) |
| 실측 벤치마크 | 없음 | 공식 상대 성능 표기만(업무 벤치마크 수치 없음) |
| 그룹 간 비교 | 동일 기종 내만 | iPhone vs Mac 등 이종 비교 불가 |
| 3개 이상 비교 | 2개 고정 | 드롭다운 2개 |
| CTO/구성별 비교 | 구성별 제품으로 분리 | 구성 변형을 별도 제품으로 나열(드롭다운 항목 증가) |
| 오프라인/PWA | 없음 | 웹사이트 전용 |
| 대량 작업/CSV export | 없음 | |

### 1.2 HonestFruit — 미흡/없음 영역(01-as-is-baseline 근거)

| HonestFruit 미흡 항목 | Apple 공식 비교 보유 여부 | 현재 프로젝트 파일/모듈 |
| :--- | :--- | :--- |
| 크기/무게·방수 섹션 비교 화면 표시 | 보유(Size and Weight, IP68) | B-01/B-02로 103종 채움 완료(사전 보고서 lines 79-82), 비교 화면 기본 행 추가 |
| 색상/마감 | 보유(Finish) | **없음**(백로그, 사전 보고서 line 17 "열위") |
| 용량별 가격(128/256/512/1TB/2TB) | 보유 | **없음**(모델당 시작가 1개, B-05, 사전 보고서 line 467) |
| 식별자 검색(시리얼/EMC/모델번호) | 없음(모델명 드롭다운만) | 부분 구현: 모델 식별자(Mac17,2) 검색은 지원(B-03), Axxxx·EMC 미지원(사전 보고서 line 465) |
| 자동 판정/점수 | 없음 | **보유**(우위 개수 + 차이, 점수 없음 — 차별화 유지, 사전 보고서 line 12) |
| 차이 강조("차이점만" 토글) | 없음 | **보유**(diff-toggle, compare/[pair].astro line 218) |
| 공유 PNG 카드 | 없음 | **보유**(download-card, compare/[pair].astro line 256) |
| 실측 벤치마크 | 없음 | **부분 보유**(259/1497 applicable, 17.3%, 01-as-is-baseline 4.3) |

### 1.3 경쟁작 미해결 공백(Gap) — HonestFruit가 우위 점할 수 있는 영역

1. **실측값 출처 검증**: Apple 공식 비교는 실측 벤치마크가 전혀 없음. HonestFruit는 Notebookcheck 등 1차 출처 기반 실측을 "미측정 표시 원칙"과 함께 제공 → 차별화 포인트.
2. **차이 강조("차이점만" 토글)**: Apple은 전체 스펙 나열만 제공. HonestFruit는 diff-toggle + 수치 차이 카드 Top 4로 차이 중심 UX 제공(compare/[pair].astro lines 217-218, 288-316).
3. **공개 비교 URL + PNG 카드**: Apple은 URL 공유만. HonestFruit는 PNG 저장 버튼으로 소셜 공유 자산 생성(compare/[pair].astro lines 255-256).
4. **판정 헤드라인(우위 개수 기반)**: Apple은 판정 없음. HonestFruit는 `buildVerdict`로 "공식 수치 기준 A 우위 N개 · B 우위 M개 · 동일 K개" 자동 생성(src/lib/verdict.ts lines 23-58).

---

## 2. UX/UI 및 인터랙션 디자인

### 2.1 Apple 공식 비교

| 항목 | 상세(웹 스냅샷/사전 보고서) |
| :--- | :--- |
| 정보 밀도 | 라이트 테마, 제품 사진 + 여백 중심(사전 보고서 line 26) |
| 긴 표 탐색 | 스크롤만(스티키 비교 바·섹션 점프 없음) → HonestFruit 우위(synchronous 비교 바 lines 205-220, jumpItems lines 149-158) |
| 차이 시각화 | 텍스트만(막대·점수 없음) |
| 모바일 | 반응형(사전 보고서 line 29) |
| 키보드 단축키 | 미확인 |
| 낙관적 업데이트 | SSR 페이지 전체 교체 방식 → 클라이언트 상태 없음 |
| 스켈레톤/스트리밍 | 없음(정적 HTML) |
| 다크 모드 | 미확인(라이트 기반) |
| 접근성(a11y) | 미확인(axe 검증 미실시) |

### 2.2 HonestFruit

| 항목 | 상세(현재 코드) |
| :--- | :--- |
| 정보 밀도 | 다크 단일 테마 지향 + 라이트 스킴, 스펙표 위주(01-as-is-baseline 3.4) |
| 긴 표 탐색 | 스티키 비교 바 + thead 고정 + 섹션 점프(compare/[pair].astro lines 205-220, 149-158) — Apple 대비 우위 |
| 차이 시각화 | 막대 + 수치 + 우위 라벨(metric-card, lines 294-312) |
| 모바일 | 320px 대응 완료(사전 보고서 lines 108-110), 비교 375px 스티키 바 96px |
| 키보드 단축키 | **없음**(홈·비교 모두) |
| 낙관적 업데이트 | 독 선택 즉시 배지/카운트 반영(O(1) 델타, home.ts renderDock lines 387-460) |
| 스켈레톤 | 없음(실측 아코디언 allUnmeasured 닫힘+상태 문구로 대체, lines 379-386) |
| 다크 모드 | 테마 토글 보유(theme-init.js, theme.ts, BaseLayout lines 36, 99-104) |
| 접근성 | axe 위반 0건 유지, color-contrast 토큰 계산 전 쌍 통과(사전 보고서 lines 78-93) |

### 2.3 UX 격차 요약

HonestFruit가 Apple 공식 비교보다 우위: 스티키 비교 바·섹션 점프, 차이 시각화(막대), 차이점만 토글, 판정 헤드라인, PNG 공유, 다크 모드, 실측값.
HonestFruit가 열위: 크기/무게/마감/방수 섹션(보강 중), 용량별 가격, 색상 섹션, 키보드 단축키, 스켈레톤.

---

## 3. 아키텍처 및 코드베이스 설계

### 3.1 Apple 공식 비교 (추정, 1차 출처로 직접 확인 불가한 부분은 미확인)

- Apple.com은 Next.js/React 기반 SPA+SSR 혼합 추정(공식 문서 미공개). 모델 드롭다운 42/66종은 클라이언트 필터링 또는 서버 렌더링.
- 구성 변형(128GB/256GB/512GB/1TB/2TB)을 드롭다운 항목으로 전개 → 항목 수가 많아짐(Mac 66종).
- **미확인**: 상태 관리 라이브러리, 데이터 모델 스키마, API 엔드포인트, 배포 인프라, 테스트 범위.

### 3.2 HonestFruit (실제 코드)

- Astro 7 + `@astrojs/cloudflare` output server, session: false(astro.config.mjs lines 83-88).
- Zod 4 discriminated union DeviceSchema(16 groups, src/schemas/device.ts lines 374-456).
- 비교 라우트 SSR only(prerender=false), 나머지 prerender=true(astro.config.mjs + 페이지별 export const prerender).
- 그룹 모듈 지연 동적 import(compare/[pair].astro lines 47-50).
- 기본쌍 메모이제이션(Map)(src/data/models.ts lines 103-134).
- 정적 엔드포인트 4종(models.json/version.json/sitemap.xml/robots.txt).
- 보안 미들웨어 CSP/HSTS(src/middleware.ts).

### 3.3 이식 가능 패턴

HonestFruit가 이미 선도적. Apple 공식 비교의 "용량별 가격 표기"만 데이터 모델에 PriceEntry 확장이 필요함(현재 PricingSchema에 capacity 필드 없음, src/schemas/device.ts lines 88-98).

---

## 4. 성능 및 최적화

### 4.1 Apple 공식 비교

- 제품 이미지 다수 + 라이트 테마 → 초기 로딩 이미지 비용 큼(추정, 측정 불가).
- 드롭다운 66종(Mac) 클라이언트 렌더링 가능성.

### 4.2 HonestFruit

- Vite assetsInlineLimit: 0(외부 번들), SSR minify true, sourcemap false(astro.config.mjs lines 89-108).
- OG PNG 127개 7.85MB + 제품 이미지 JPG 94개 7.17MB 정적 자산(사전 보고서 lines 23-32) — 배포/캐시 비용.
- 소스맵 2.05MB 배포 포함(R-05 미결정).
- 홈 검색 인덱스 지연 구성(first-interaction) + O(1) 델타 DOM(home.ts).
- 실측 커버리지 17.3%(259/1497), Watch/iMac/MacPro 0% — 데이터 병목이지 렌더링 병목 아님.

### 4.3 트레이드오프

Apple은 이미지 풍부한 라이트 테마로 브랜드 인지도 우선. HonestFruit는 다크 테마 + 텍스트 중심 스펙표로 데이터 가독성 우선. 번들 크기: HonestFruit 홈 home.ts 517줄 단일 번들(scripts 36KB/5파일) — 양호.

---

## 5. 안정성, 보안 및 운영성

### 5.1 Apple 공식 비교

- 인증/인가: 없음(공개). 레이트 리미팅: 미확인(Apple 에지 기본).
- 입력 검증: 드롭다운 선택만(자유 입력 없음).
- 테스트: 미확인(공개 정보 없음).
- 라이선스: Apple proprietary.

### 5.2 HonestFruit

- CSP prod: script-src 'self' + static.cloudflareinsights.com, 인라인 핸들러 금지(src/middleware.ts lines 12-28).
- HSTS max-age=31536000 includeSubDomains, loopback 제외(lines 48-79).
- X-Content-Type-Options/Referrer-Policy/Permissions-Policy(lines 30-35).
- Zod 스키마 런타임 parse 최종 방어선(src/schemas/device.ts).
- 테스트: node:test 9파일 + Vitest 9파일, E2E 없음, 성능 회귀 테스트 없음, a11y CI 미포함(01-as-is-baseline 4.5).
- 라이선스: 저장소 Public, 코드 라이선스 파일 미확인(README line 72-73).

### 5.3 라이선스 호환성

Apple 공식 비교는 proprietary → 코드 차용 불가, UI/UX 패턴만 참조.

---

## 6. 실제 사용자 피드백 및 이탈 트리거

### 6.1 Apple 공식 비교

- 1차 출처(GitHub Issues/HN/Reddit) 직접 확인 불가(Apple 제품은 공개 이슈 트래커 없음).
- 추측 금지 → 미확인 표기.

### 6.2 HonestFruit

- GitHub Issues/PR/Reddit/HN 피드백: **미확인**(프로젝트 저장소 이슈 탭 직접 조회 불가, 검색 결과에 이슈 없음).
- 사전 검토 문서에서 발견된 문제: 죽은 공식 링크 1건 교체(site-review line 17-18), 소스맵 배포(R-05), 허브 nav.js 404(R-06), 무효 쌍 302→404(R-07).

### 6.3 이탈 트리거 (추정 금지, 확인된 것만)

- Apple 공식 비교: 실측 부재, 차이 시각화 부재, 자동 판정 부재 → 데이터 중심 사용자는 이탈 가능성(추정, 미확인).
- HonestFruit: 실측 커버리지 17.3%, Watch/iMac/MacPro 0%, 용량별 가격 없음, 크기/무게/마감 섹션 미완성 → 구매 결정 시 정보 부족으로 이탈 가능성(01-as-is-baseline 백로그 근거).
