# Phase 3-B — Notebookcheck.com vs HonestFruit 심층 해부 (실측 벤치마크 출처)

- 1차 출처: 2026-12-09 사전 벤치마크 보고서 후속조치 1-71(lines 127-395), Notebookcheck 리뷰/프로세서 페이지 패턴(웹 스냅샷 미직접확인 → 사전 보고서 기록 기준, 미확인 항목은 명시)
- 비교 기준: 현재 프로젝트(01-as-is-baseline.md)

---

## 1. 기능 완성도 및 엣지 케이스

### 1.1 Notebookcheck — 보유 기능 (사전 보고서 1차 출처 기록)

| 항목 | 상세 |
| :--- | :--- |
| 실측 벤치마크 DB | Geekbench 6.7/6.7.1 싱글·멀티, Cinebench 2024 싱글, Metal/OpenCL GPU 차트(리뷰/프로세서 페이지) |
| 리뷰 유닛 구성 명시 | 코어 수·RAM·GPU 구성, 스토리지 등을 test_config에 명시 예시(Mac mini M4 Pro: 12코어 CPU·16코어 GPU·64GB, 후속조치 9) |
| 동일 도구·구성·반복 조건만 측정 | "동일 측정 도구·실내 온도·반복 조건이 명시된 1차 리뷰"만 measured로 표시(Compare/[pair].astro accordion note와 동일 철학) |
| 구성 불일치 보류 | GPU 차트 Metal은 구성 불일치로 제외 예시(mbp-14-m5-max, 후속조치 8) |
| 차트 행 순서 불일치 처리 | 결합형 GPU 차트에서 Metal/OpenCL 행 순서가 리뷰마다 일정하지 않아 Metal 귀속 불가 → 보류(후속조치 63) |
| 최대 구성 행만 있는 경우 보류 | 14코어 기본 구성 vs 16코어 최대 구성 행만 있을 때 미측정 유지(mbp-14-m4-max, 후속조치 8) |
| 측정일 생략 | 페이지에 측정일이 없을 때 생략하고 test_config에 유닛 구성만 명시(후속조치 1-71 반복) |
| 프로세서 페이지 기기 행 | A17 Pro/A16/A15/A14/A13/A12, M1/M2/M3/M4/M5/M6 프로세서 페이지의 기기별 행에서 수치 추출(후속조치 18-40) |

### 1.2 HonestFruit 실측 현황(01-as-is-baseline 4.3 계측 결과)

- applicable 실측 항목 1,497건 중 measured 259건 = **17.3%**
- measured 1건 이상 모델 83/196종(42.3%)
- 그룹별: macbook 149/504(29.6%), iphone 69/217(31.8%), mac-mini 15/77(19.5%), ipad 18/110(16.4%), mac-studio 8/88(9.1%), **mac-pro 0/11, imac 0/44, watch 0/66, airpods 0/55, display 0/20, tv 0/25, home 0/20, vision 0/10, airtag 0/10, accessories 0/25, silicon 0/215**
- 벤치마크 5종(GB6 single/multi/metal, CB2024 single/multi10min) + Mac 열·배터리·SSD + iPhone 배터리 mAh + Watch 배터리

### 1.3 HonestFruit가 Notebookcheck보다 우위/열위

우위:
- **출처 검증 체계**: HonestFruit는 Zod MeasurementSchema로 source_name/source_url/test_config/tool_version/measured_at을 강제( src/schemas/device.ts lines 31-54). Notebookcheck는 차트 기반으로 출처 투명도가 상대적으로 낮음(사전 보고서 차트 행 귀속 불명 다수).
- **미측정 표시 원칙**: Notebookcheck는 보류만 하고 사용자에게 "미측정" 명시 여부는 불분명. HonestFruit는 `unmeasured`/`not_applicable` + reason을 스키마에 강제.

열위:
- **실측 커버리지**: Notebookcheck는 수백 개 모델·지표를 DB화. HonestFruit 17.3%는 극단적으로 낮음.
- **지표 variety**: Notebookcheck는 Geekbench/Cinebench/Metal/OpenCL + 배터리 실측 시간 + 열 throttling 등 다양. HonestFruit도 동일 지표 스키마를 보유하지만 채움 비율이 낮음.

---

## 2. UX/UI 및 인터랙션 디자인

### 2.1 Notebookcheck

- 리뷰 페이지: 차트(캔버스/외부 임베드) 중심, Ars 리뷰는 차트 데이터가 텍스트로 접근 불가(사전 보고서 line 131).
- 프로세서 페이지: 기기별 행 테이블, 요약 통계(min/median/max)와 행 값 대조로 테이블 특정(후속조치 18).
- 비교 UI: HonestFruit와 직접 비교할 비교 페이지 구조는 미확인(리뷰 중심 사이트).
- 키보드 단축키/다크 모드/접근성: 미확인.

### 2.2 HonestFruit

- 비교 페이지: 수치 차이 카드(막대 + 수치 + 우위 라벨), 판정 헤드라인, 섹션 점프, 스티키 비교 바(compare/[pair].astro).
- 다크 모드, 테마 토글 보유.
- axe 위반 0건, color-contrast 전 쌍 통과(사전 보고서 lines 78-93).
- 키보드 단축키 없음.

### 2.3 UX 격차

Notebookcheck는 리뷰·차트 중심의 소비형 UX. HonestFruit는 비교·판정 중심의 생산형 UX. HonestFruit의 비교 바·섹션 점프·판정 헤드라인이 Notebookcheck 리뷰 페이지보다 비교 작업에 최적화됨.

---

## 3. 아키텍처 및 코드베이스 설계

### 3.1 Notebookcheck (미확인 부분 명시)

- 리뷰+차트 DB 구조, 백엔드 기술 스택, 데이터 모델 스키마: **미확인**(공개 저장소 아님, 웹사이트 운영).
- 차트 데이터: 캔버스/외부 임베드로 텍스트 접근 불가(Ars 리뷰 예시, 사전 보고서 line 131) → 데이터 추출 자동화 어려움.

### 3.2 HonestFruit (실제 코드)

- Astro 7 + Cloudflare Workers, Zod 4 discriminated union, 정적 JSON + SSR.
- MeasurementSchema discriminated union(status measured/unmeasured/not_applicable)로 데이터 무결성 강제.

### 3.3 이식 가능 패턴

Notebookcheck의 "유닛 구성 일치 후만 measured" 정책은 HonestFruit의 `test_config` + `measured_at` + `source_url` 구조와 일치. HonestFruit가 이미 스키마로 강제하므로 차용할 패턴은 없으며, HonestFruit가 선도적임.

---

## 4. 성능 및 최적화

### 4.1 Notebookcheck

- 차트 캔버스/외부 임베드 → 텍스트 데이터 추출 어려움, 스크래핑 비용 높음(사전 보고서 line 131).
- 리뷰 페이지 이미지·차트 다수 → 초기 로딩 비용 큼(추정).

### 4.2 HonestFruit

- 정적 JSON + SSR, 번들 분할(그룹 모듈 지연 import), assetsInlineLimit 0, SSR minify true(01-as-is-baseline 4.1).
- OG PNG 127개 7.85MB + 제품 이미지 94개 7.17MB(사전 보고서 lines 23-32).

### 4.3 트레이드오프

Notebookcheck는 리뷰 콘텐츠(이미지·차트) 우선. HonestFruit는 비교 페이지 텍스트 중심으로 로딩 경량화. HonestFruit의 병목은 렌더링이 아닌 **실측 데이터 수집(17.3%)**.

---

## 5. 안정성, 보안 및 운영성

### 5.1 Notebookcheck

- 인증/인가: 미확인. 레이트 리미팅: 미확인.
- 테스트: 미확인(공개 저장소 아님).
- 라이선스: 상용 사이트 → 데이터 차용 시 이용 약관 확인 필요.

### 5.2 HonestFruit

- CSP/HSTS/보안 헤더(src/middleware.ts), Zod 스키마 검증, 테스트 18파일(01-as-is-baseline 4.5).
- 라이선스: 저장소 Public, 코드 라이선스 파일 미확인.

### 5.3 라이선스 호환성

Notebookcheck 데이터는 상용 사이트 콘텐츠 → 무단 스크래핑/차용 리스크. HonestFruit는 "동일 도구·구성·반복 조건이 확인된 1차 리뷰"만 인용하고 출처 URL을 명시(compare/[pair].astro lines 483-517, measured.ts). 이는 저작권 리스크를 줄이는 방향이나, 대량 수집 시 이용 약관 검토 필요.

---

## 6. 실제 사용자 피드백 및 이탈 트리거

### 6.1 Notebookcheck

- GitHub Issues/HN/Reddit 피드백: **미확인**(공개 저장소 아님).
- 사전 보고서에서 확인된 사용자 불만 패턴: 결합형 GPU 차트 Metal/OpenCL 귀속 모호, 최대 구성 행만 있는 경우 측정 불가, 차트 행 순서 불일치(후속조치 63). 이는 "실측 데이터 신뢰도" 이슈.

### 6.2 HonestFruit

- GitHub Issues/HN/Reddit 피드백: **미확인**.
- 확인된 문제: 실측 커버리지 17.3%, Watch/iMac/MacPro 0%, 가격 티어 불일치(01-as-is-baseline 1.3).

### 6.3 이탈 트리거

- Notebookcheck: 차트 데이터 텍스트 접근 불가, 구성 불일치로 측정 불가 → 실측 데이터 불완전성.
- HonestFruit: 실측 커버리지 17.3% → 구매 결정 시 "미측정" 비율이 높아 정보 부족 이탈 가능성.
