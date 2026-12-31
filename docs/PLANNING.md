# HonestFruit 기획 의도 (Planning Intent)

> 본 문서는 로컬 에이전트 세션(T3 스레드) 전수 분석과 Git 기록 전수 분석을 통해 **개발자와 에이전트 간 대화에서 드러난 기획 의도**를 재구성한 것입니다.
> 기준 시점: `main` @ `fc4eb3a` (2026-12-31). README/AGENTS.md가 기능·운영 사실을 다룬다면, 이 문서는 **"왜 이렇게 만들었는가"**를 다룹니다.

---

## 1. 프로젝트 존재 이유

Apple 기기의 **공식 사양**과 **출처가 확인된 실측값(벤치마크)**을 나란히 비교해, 마케팅 수치나 출처 없는 벤치마크에 현혹되지 않도록 하는 정적+SSR 사이트.

- 출처 미확정 실측은 절대 표시하지 않고 `미측정`으로 둔다(최우선 규칙).
- 빈 값을 `0`으로 대체하지 않는다(데이터 정직성).
- 가격은 **USD 공식 출고가만** 다루고, 단종일·출시일 기준 상태를 표기한다.
- 비교쌍은 같은 슬롯(그룹·서브라인업·칩 등급, Mac은 화면 크기)의 직전/다음 세대만 만들고, 슬롯 상대가 없으면 임의 비교를 만들지 않는다 — 홈 카드·사이트맵·OG 이미지에서도 제외.

이 규칙들은 초기 MVP(`1f1d985` Start HonestFruit MVP, 2026-12-03)부터 데이터 증분 커밋(12-09 벤치마크 전수 측정)을 거쳐 현재까지 유지된 **불변 기획 의도**이며, 세션에서 반복 확인됩니다.

---

## 2. 개발자 대화 세션 분석 — 시기별 기획 의도

### 2.0 Stitch 성능·보안 PR 단계 (2026-12-21~26)

[PR #1~#28](https://github.com/yunyun-page/honest-fruit/pulls?q=is%3Apr)은 단일 Stitch Loop 세션(`6dc35798…bef80`, 사용자 발화 `@qqeew1234` 1회로 시작, footer "initiated by user")의 perf·보안·CI 자동화 뭉치. PR 코멘트에서 반복된 CI 실패 원인은 `domutils <=4.0.2` high advisory(`overrides`로 해결)와 `tests/schema-bundle.test.ts` 청크 단정 구식화였고, 이는 12-27 감사의 Top 항목과 PR #29로 이어짐. 개발자(qqeew1234)는 대체된 PR #23/#24를 직접 "Superseded by #28" 코멘트와 함께 닫아 **빌드타임 선계산·런타임 import 제거 방향을 직접 지정하고 중복 PR을 정리**하는 의도를 보임.

### 2.1 정리·감사 단계 (2026-12-26~27): "멈춘 작업 처리 + 전수 감사"

| 세션 | 스레드 | 핵심 의도 |
| :--- | :--- | :--- |
| 멈춘 작업과 열린 이슈 확인 | [t3-thread 88fc36ff](t3-thread://v2/db9cb20b-cf8a-403b-aa4e-35e6a66ec733/88fc36ff-8ac0-46c2-bfb3-a37cce55a371) | CI 5연속 실패(302→404 전환 테스트 미갱신) 원인 파악 → 테스트 수정, WIP `72ca3b1` 포함 푸시, 배포 복구. 로컬 `stitch/*` 고아 브랜치 7개 정리. 개발자 요청: "해결해", "ㅇㅇ 정리해" — **묻지 않고 처리** 스타일 확인 |
| Agent audit prompts | [t3-thread 9a268bd2](t3-thread://v2/db9cb20b-cf8a-403b-aa4e-35e6a66ec733/9a268bd2-edf2-47aa-adce-eb2bd893f98b) | agent-audit-prompts Part A(PR/이슈·Slop·테스트)+Part B(CI·런타임·비용) **읽기 전용 전수 감사**. 개발자: "전부 다 진행 해 묻지말고" → Top 6 우선순위 전부 실행, [PR #29](https://github.com/yunyun-page/honest-fruit/pull/29)(5개 논리 커밋: `e1b617c` 캐시/폴링, `172f301` 엣지 캐시, `9928ad1` 테스트 통합, `5230216` CI 최적화, `5e99804` Slop+홈 독 localStorage 버그) |

감사에서 확인된 **기획 의도**: "/compare/[pair] 엣지 캐시 HIT로 Worker CPU 0ms", "CI 중복 빌드 4회→1회", "반복 네비게이션 304 1RTT 제거", "버전 폴링 60초 무한→visibilitychange 장주기" 등 **비용·속도·신뢰성 트레이드오프를 정량으로 의사결정**하는 것이 이 프로젝트의 운영 기획 방식.

### 2.2 디자인 검수·재설계 단계 (2026-12-28~30): UIPRO → ui-ux-pro-max

| 세션 | 스레드 | 핵심 의도 |
| :--- | :--- | :--- |
| uipro 디자인 검수 개선 | [t3-thread 2dd7f0d0](t3-thread://v2/db9cb20b-cf8a-403b-aa4e-35e6a66ec733/2dd7f0d0-771f-41ad-8782-57a2e49f43f0) | UIPRO v2.15.0 `accessible-and-ethical` 기준 검수 → [PR #30](https://github.com/yunyun-page/honest-fruit/pull/30): 44px 터치 대상·3px 포커스 링·타이포 스케일·다크 대비, 비교 독 Live Region, ARIA 표 구조, 미측정 행 opacity/italic 제거 |
| uipro 호출 디자인 재고려 | [t3-thread 17279e29](t3-thread://v2/db9cb20b-cf8a-403b-aa4e-35e6a66ec733/17279e29-b6ac-47cf-a2cc-e265b9f5187a) | UIPRO 권고 중 **랜딩 Hero+CTA가 아니라 데이터 비교 도구에 맞는 Swiss minimal + editorial typography** 선택. 디자인 계약 고정: 하프톤·과도 카드/라운딩 제거, 시맨틱 토큰, 선택 상태·CTA에만 accent 제한, WCAG 대비 보정 라운드(light destructive `#B91C1C`, control border `#71717A`) → [PR #31](https://github.com/yunyun-page/honest-fruit/pull/31) |
| ui-ux-pro-max 전면 재설계 | [PR #32](https://github.com/yunyun-page/honest-fruit/pull/32) (`85355cb`) | `ui-ux-pro-max --design-system --persist`로 Flat Design + Fira Sans/Fira Code(jsDelivr SRI) + blue/teal/red 팔레트 전면 재작성, `design-system/honestfruit/MASTER.md` 생성. 접근성·CSP·반응형 유지가 검증 조건 |

**디자인 기획 의도의 진화**: Stitch Halftone Mono Redesign(12-15 `cc194cf`) → Halftone Mono 적용(12-21 `2cee4a5`) → UIPRO Swiss minimal(12-29, [PR #31](https://github.com/yunyun-page/honest-fruit/pull/31)) → **ui-ux-pro-max Flat Design(12-30, [PR #32](https://github.com/yunyun-page/honest-fruit/pull/32), 현재)**. 공통 불변 의도는 **데이터 테이블 중심·제한된 accent·모바일/다크/접근성·CSP 호환**이며, "디자인 포인트가 어긋났다"는 개발자의 반복 지적이 재설계를 촉발함.

### 2.3 CI 자동화 단계 (2026-12-29~30): auto-merge

[PR #33](https://github.com/yunyun-page/honest-fruit/pull/33)(`25b0ab4`) 검증 통과 PR 자동 머지+배포 연동, [PR #34](https://github.com/yunyun-page/honest-fruit/pull/34)(`fc4eb3a`) 문서 전용 PR validate 즉시 통과 보완. **의도: 사람이 머지 버튼을 누르지 않아도 검증 게이트만 통과하면 배포까지 가는 파이프라인**(draft PR은 예외). 배포 후 스모크·롤백 절차는 `docs/RUNBOOK.md`로 문서화 완료(S6 시리즈).

---

## 3. 대화에서 도출된 운영 규칙 (에이전트 작업 규칙)

1. **절대 `main` 직접 커밋 금지** — 단, `72ca3b1` WIP가 main에 직접 커밋된 과거가 감사에서 지적됨(PR/이슈 분리 후속 권고). 작업은 `feat/<slug>` 브랜치 off `origin/main`.
2. 커밋 메시지 **Conventional Commits, 한국어**, 논리 단위 분리, PR은 squash auto-merge + 브랜치 삭제(저장소 허용 시).
3. **묻지 말고 전부 진행**이 기본 스타일 — 단, 저장소 기능(allow_auto_merge 등) 확인 후 자동화.
4. 자동 생성 파일(`src/data/compare-routing-index.ts`, OG 매니페스트 등)은 직접 수정 금지, 생성기로 재생성.
5. 인라인 스크립트/핸들러 금지 CSP 유지, 페이지 스크립트는 외부 번들(`assetsInlineLimit: 0`).
6. 테스트 하니스 포트 의존 회피: dev 서버 백그라운드 포트 전환 문제 → 임시 포트 복사본 실행 후 삭제(세션 17279e29).

### 3.1 PR 단계(#1~#34)에서 반복 확인된 불변 원칙

- **Strict CSP 불변**: `script-src 'self' https://static.cloudflareinsights.com`, `'unsafe-inline'` 절대 금지(#4 parity 테스트, #5 inline handler 금지, #14/#32 "CSP 변경 없음").
- **제3자 자원 SRI+immutable pin**: jsDelivr Pretendard/JetBrains Mono commit SHA+sha384+crossorigin anonymous(#7), #32 Fira 재고정.
- **보안 헤더 단일 진실 공급원**: `public/_headers`와 `src/middleware.ts` export 단일화 + drift parity 테스트(#4/#14/#19), middleware가 Cache-Control을 덮어쓰지 않음(#1).
- **Cache-Control 계층화**: SSR 200 compare `max-age=300 s-maxage=86400 SWR=604800`(404/302 제외 #1) / prerender 계층(#14) / `/_astro/*` immutable 1년 / unhashed 이미지 bounded non-immutable(#19) / `/version.json` 항상 재검증(#10/#19).
- **CI 공급망·격리**: Actions SHA pin+`persist-credentials: false`+Dependabot(#6,#15~17) / validate→deploy gate, deploy는 main push+manual+`environment: production`만(#6,#18) / 자동머지 파이프라인(#33,#34).
- **정량 예산+parity-first**: 모든 perf PR에 before/after 수치와 예산 회귀 테스트(SSR 번들 ≤700KB #27, 라우트별 CSS 예산 #26, 그룹 청크 #28), HTML byte-for-byte 동일(#27), ARIA role 보존(#21), 공개 `/models.json` write-only 스키마 12필드 보존(#29).
- **CI 선행 실패는 scope 밖**: PR 코멘트에서 반복 "no commits pushed" 원칙(#18/#20/#22/#27) — 선행 실패(domutils audit, 구식 청크 단언, SQLITE_BUSY race)는 별도 fix로 분리해 #21/#25/#28에서 해소.
- **접근성 검증 라운드**: WCAG AA 4.5:1 수치 검증(#32 accent 6.47:1), focus-visible 2px(#32) + #30 검수, ARIA 표 구조/keyboard(#30,#31), reduced-motion, 반응형 375/640/900px+(#32).

---

## 4. 데이터 기획 의도

- `measured`는 숫자+단위+출처 이름+URL 필수, 없으면 `unmeasured`/`not_applicable`+사유. 출처 검증 기준일은 `src/data/constants.ts` `CHECKED_AT = '2026-12-04'` 단일 관리.
- 16개 그룹 196종 카탈로그; 실측 벤치마크는 Notebookcheck/GSMArena/Apple 뉴스룸 등 **출처 페이지 1:1 대조 후에만** 입력(12-09 커밋 다수: "Measured … from … page").
- 열린 데이터 과제(세션·감사 지적): `capacity_gb` 입력 모델 0건(스키마/렌더링만 존재), `validate:data` 경고 13건(단종일 미확인 8종+Magic 액세서리 5종), 문서-코드 수치 불일치 과거 기록(ui-ux-review-plan 94종/146종, 공식 PRD 부재 S1-01·S1-02).

---

## 5. 미완료 의도 / 후속 과제 (대화에서 확인된 것)

1. **다중 비교(Multi-compare) WIP 후속**: `72ca3b1`의 `multi-compare.ts`·`compare-limits.ts`는 Slop 정리(`5e99804`)에서 제거됐으나 **라우트·미들웨어·UI 연계 의도는 미구현**. 세션 88fc36ff: "72ca3b1 WIP의 후속 작업(다중 비교 라우트·미들웨어·UI 연계)은 아직 미구현".
2. **`src/lib/edge-cache.ts` 미연결**: 감사 Top1(`/compare/[pair]` 엣지 캐시)은 `astro.config.mjs` `cacheCloudflare` 연결(`172f301`)로 해결됐으나, WIP 모듈 `edge-cache.ts` 자체는 import 0건 잔존.
3. **홈 독 localStorage 복원**(Track C-3)은 `5e99804`로 수정 완료(키 통일·우선순위), 회귀 테스트 `tests/home.test.ts:810` 존재.
4. CHANGELOG Known Issues 잔류: ARIA `aria-disabled`(S2-02), 404 canonical(S4-04), 법무 고지 페이지 부재(S4-05), HSTS 엣지 drift(S4-06), www 호스트 DNS(S7-02), Cloudflare 에지 인라인 스크립트 CSP(S7-03), OG PNG 캐시 정책(S5-01), 브라우저 E2E 부재(S3-03), 의존성 audit high(S4-02) 등.
5. `origin/stitch/pr-assets`는 PR 스크린샷 보존 목적이라면 삭제 금지(감사 Part A-1 확인 필요 항목).
6. **잔류 경고/힌트**: `validate:data` 경고 13건·`astro check` hint 1건이 #29/#31 검증에서 "기존과 동일"로 잔류(단종일 미확인 데이터 등).
7. **포트 충돌 근본 해결 부재**: #31 검증의 Vibe 호스트 4399 포트 점유는 임시 4401 복사본 workaround로만 처리, 근본 충돌 해결은 미언급.
8. **PR #6 Deployment Note 조건**: merge 전 `production` Environment secret 구성·체크명 `validate` 갱신 필요 조건이 당시 미조치였으나 이후 #33 env 기반 파이프라인으로 이행 완료.

---

## 6. 문서 체계 의도

| 문서 | 역할 |
| :--- | :--- |
| `README.md` | 외부·신규 기여자용 진입점: 기능·스택·명령·배포·환경변수 |
| `AGENTS.md` | 에이전트 지도: 디렉터리·진입점·규칙·금지 구역 |
| `docs/RUNBOOK.md` | 운영 런북: 배포·롤백·알람·스모크(S6 시리즈) |
| `docs/PLANNING.md` | **(본 문서)** 기획 의도·의사결정 이력 |
| `CHANGELOG.md` | Keep a Changelog 형식 변경 이력(Known Issues 잔류 목록) |
| `design-system/honestfruit/MASTER.md` | Stitch 생성 디자인 시스템(페이지별 override 우선) |

---

*분석 범위: T3 스레드 project `honest-fruit` 전수(10개 스레드+하위), Git 전수(2026-12-03 MVP~`fc4eb3a`), PR #1~#34, 저장소 문서 전수.*
