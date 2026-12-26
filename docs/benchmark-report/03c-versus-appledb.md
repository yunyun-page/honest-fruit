# Phase 3-C — Versus.com + littlebyteorg/appledb vs HonestFruit 심층 해부

- 1차 출처: 2026-12-09 사전 벤치마크 보고서(lines 1-470), GitHub 저장소 검색(스타 수, 설명), apple.com/compare 웹 스냅샷
- 비교 기준: 현재 프로젝트(01-as-is-baseline.md)
- Versus.com은 웹사이트 직접 구조 분석 불가(공개 저장소 아님) → 사전 보고서 기록 기반, 미확인 항목 명시

---

## 1. 기능 완성도 및 엣지 케이스

### 1.1 Versus.com (사전 보고서 1차 출처 기록)

| 항목 | 상세 |
| :--- | :--- |
| 비교 방식 | 제품별 페이지 순회(동시 다중 비교 아님) |
| 점수/순위 | ★점수·카테고리 평균·순위 산출 |
| 차이 시각화 | 항목별 승패 표시 |
| 공유 | URL 공유 지원 |
| 가격 | 최저가·제휴 링크(제휴 수익 모델) |
| UI | 라이트, 카드형 UI |
| 자동 판정 | 점수 기반(주관적 가중치 포함 추정) |
| 실측 벤치마크 | 미확인 |
| 식별자 검색 | 미확인 |
| 크기/무게/마감 | 미확인 |

### 1.2 littlebyteorg/appledb (GitHub 검색 결과 1차 출처)

| 항목 | 상세 |
| :--- | :--- |
| 스타 수 | 648(오픈소스 Apple 기기 스펙 DB 중 가장 높음) |
| 웹 프론트엔드 | littlebyteorg/appledb-web(스타 19) |
| 데이터 형태 | Apple 기기 스펙 데이터베이스(JSON/DB 추정) |
| 마지막 푸시·이슈·PR | **미확인**(GitHub 검색 스냅샷만) |
| 라이선스 | **미확인** |
| Swift 패키지 연동 | ptrkstr/Devices(스타 18, theiphonewiki.com 모델 데이터 연동) |

### 1.3 GSMArena (사전 보고서 1차 출처 기록)

| 항목 | 상세 |
| :--- | :--- |
| 스펙 페이지 직접 URL | 챌린지 없이 열림(apple_iphone_16_plus-13316.php 예시) |
| 검색 결과 | Cloudflare Turnstile 봇 차단("One quick check before you continue...") |
| 배터리 mAh | Apple 비공개 수치 보유(예: iPhone 16 Plus 4,674mAh) |
| 가격 | 현행가($436.99) vs 출시가(US$899) 차이 |
| 모델번호 식별자 | A3290/iPhone17,4 등 → HonestFruit는 식별자 미지원 방침(B-03) |
| 직접 대조 | 불가(Turnstile 차단, 스크린샷 확인) |

---

## 2. UX/UI 및 인터랙션 디자인

### 2.1 Versus.com

- 라이트, 카드형 UI(사전 보고서 line 26).
- 항목별 승패 표시 + ★점수·카테고리 평균·순위 → HonestFruit의 "점수 없음·우위 개수만" 설계 원칙과 정반대.
- 키보드 단축키/다크 모드/접근성/스켈레톤: **미확인**.

### 2.2 littlebyteorg/appledb (+appledb-web)

- UI/UX: **미확인**(저장소 코드 미직접확인, 스타 648/19로 소규모).
- 데이터 중심 웹 추정.

### 2.3 HonestFruit (현재 코드)

- 다크 단일 테마 + 라이트 스킴, 스펙표 위주(01-as-is-baseline 3.1).
- 스티키 비교 바 + 섹션 점프, 차이 시각화(막대), 차이점만 토글, 판정 헤드라인(compare/[pair].astro).
- 다크 모드 토글 보유(theme-init.js, theme.ts).
- axe 위반 0건, color-contrast 전 쌍 통과(사전 보고서 lines 78-93).
- 키보드 단축키 **없음**.

### 2.4 UX 격차 요약

HonestFruit가 Versus보다 우위: 스티키 비교 바·섹션 점프, 수치 차이 카드, 판정 헤드라인, 다크 모드, 미측정 표시 원칙.
HonestFruit가 Versus보다 열위: 점수·순위 산출(하지만 이는 HonestFruit 설계 원칙 의도적 배제), 카드형 UI 이미지 비중(Versus는 카드형, HonestFruit는 스펙표 위주).

---

## 3. 아키텍처 및 코드베이스 설계

### 3.1 Versus.com

- 기술 스택: **미확인**(상용 사이트, 공개 저장소 아님).
- 데이터 모델: **미확인**.
- 제휴 링크 기반 수익 모델 → 가격 데이터가 제휴 수익에 의존.

### 3.2 littlebyteorg/appledb

- 데이터베이스 형태: JSON/DB 추정(Apple 기기 스펙).
- Swift 패키지 ptrkstr/Devices: theiphonewiki.com 모델 데이터 연동 → 외부 위키 데이터 의존 구조.
- 라이선스 미확인 → 코드 차용 시 호환성 검토 필요.

### 3.3 HonestFruit (실제 코드)

- Astro 7 + Cloudflare Workers + Zod 4 discriminated union(16 groups).
- 정적 JSON + SSR, 보안 미들웨어 CSP/HSTS.
- MeasurementSchema로 실측 데이터 무결성 강제.

### 3.4 이식 가능 패턴

- appledb의 Apple 기기 스펙 데이터 모델링은 HonestFruit의 DeviceSchema와 유사 구조. HonestFruit가 Zod 스키마로 더 엄격함(측정 상태 discriminated union).
- ptrkstr/Devices의 theiphonewiki 연동은 외부 데이터 의존 → HonestFruit는 Apple 공식 페이지 1차 출처 우선(더 신뢰도 높음).

---

## 4. 성능 및 최적화

### 4.1 Versus.com

- 카드형 UI + 이미지 다수 → 초기 로딩 비용(추정, 측정 불가).
- 점수 계산 로직 클라이언트/서버: **미확인**.

### 4.2 littlebyteorg/appledb

- 정적 데이터베이스 → 로딩 경량화 추정.
- 번들 크기/코드 스플리팅: **미확인**.

### 4.3 HonestFruit

- Vite assetsInlineLimit: 0, SSR minify true, 그룹 모듈 지연 import(01-as-is-baseline 4.1).
- OG PNG 127개 7.85MB + 제품 이미지 94개 7.17MB(사전 보고서 lines 23-32).

### 4.4 트레이드오프

Versus는 카드형 이미지 UI로 시각적 호소력 우선. HonestFruit는 텍스트 중심 스펙표로 데이터 가독성 우선. HonestFruit 병목은 렌더링이 아닌 실측 데이터 수집(17.3%).

---

## 5. 안정성, 보안 및 운영성

### 5.1 Versus.com

- 인증/인가: 미확인. 레이트 리미팅: 미확인.
- 테스트: 미확인.
- 라이선스: 상용 사이트 proprietary.

### 5.2 littlebyteorg/appledb

- 인증/인가: 미확인. 테스트: 미확인.
- 라이선스: **미확인**(스타 648이지만 라이선스 파일 미확인).
- 유지보수 활성도: 마지막 푸시·이슈·PR 미확인 → 정체 리스크.

### 5.3 HonestFruit

- CSP prod: script-src 'self' + static.cloudflareinsights.com(src/middleware.ts).
- HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy.
- Zod 스키마 런타임 parse, 테스트 18파일(01-as-is-baseline 4.5).
- 라이선스: 저장소 Public, 코드 라이선스 파일 미확인(README line 72-73).

### 5.4 라이선스 호환성 (오픈소스 차용 시)

- appledb 라이선스 미확인 → 차용 전 LICENSE 파일 확인 필수.
- 상용 사이트(Versus, GSMArena, Notebookcheck) 데이터는 무단 스크래핑 리스크 → 출처 URL 명시 + 1차 출처 우선 정책이 리스크 저감.

---

## 6. 실제 사용자 피드백 및 이탈 트리거

### 6.1 Versus.com

- GitHub Issues/HN/Reddit: **미확인**(공개 저장소 아님).
- 추정 금지 → 미확인.

### 6.2 littlebyteorg/appledb

- GitHub Issues/PR: **미확인**(활성도 불명확).
- 정체 리스크: 스타 648이지만 마지막 활동 미확인 → 오픈소스 차용 후보로 우선순위 낮음.

### 6.3 GSMArena

- Turnstile 봇 차단으로 사용자도 직접 대조 어려움 → "봇 검증 우회 불가"가 이탈 트리거(사전 보고서 line 74-75, 211).
- 배터리 mAh는 Apple 비공개 → HonestFruit는 미측정 유지 원칙(GSMArena 값은 참조만).

### 6.4 HonestFruit

- GitHub Issues/HN/Reddit: **미확인**.
- 확인된 문제: 실측 커버리지 17.3%, Watch/iMac/MacPro 0%, 용량별 가격 없음, 크기/무게/마감 섹션 미완성(01-as-is-baseline 1.3).

### 6.5 이탈 트리거 요약

| 서비스 | 확인된 이탈 트리거 |
| :--- | :--- |
| Versus.com | 미확인 |
| appledb | 유지보수 활성도 불명확(정체 리스크) |
| GSMArena | Turnstile 봇 차단(직접 대조 불가) |
| HonestFruit | 실측 커버리지 17.3%, 그룹별 실측 0% 임계, 용량별 가격 없음 |
