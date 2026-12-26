# Changelog

All notable changes to HonestFruit are documented here.
형식: `Keep a Changelog` 기반. 버전 태그는 Human Sign-Off 후 부여(현재 미태그).

## [Unreleased]
- 운영 런북 추가(`docs/RUNBOOK.md`): 롤백 절차·알람 구성·정량 롤백 트리거·배포 후 스모크.
- 테마 초기화 CSP-safe 외부 스크립트 전환(`public/theme-init.js`), 홈 카드 `<button>` 전환(WCAG 4.1.2), 테마 토글 `aria-pressed` 수정.
- 검수 하니스 현행화: `tests/schema-bundle.test.ts` 청크 단정(4878a0b 이후 인라인) + Windows/POSIX 경로 정규화, `tests/home.test.ts` button 픽스처, `headers-parity` 테마 초기화 단정 추가.

## [0.0.1] — 배포 기준 (미태그, 빌드 해시 추적)
Apple Silicon Mac 등 16개 그룹 196종 카탈로그·비교 서비스 초기 공개(`https://honestfruit.yunyun.page`).
- 공식 사양·출처 확인 실측만 비교, 미확인 수치 `미측정` 원칙.
- 홈 검색·그룹·카드 선택, 비교 페이지 판정·스펙·출처·공유.
- 보안 헤더(CSP/HSTS/XCTO/Referrer/Permissions) 적용, 정적 페이지 프리렌더.

### Known Issues (v0.0.1 잔류)
Minor·Unverified 항목. 상세는 `reports/honest-fruit_final_report.md` 및 스텝 리포트 참조.
- 문서-코드 수치 불일치(`docs/ui-ux-review-plan.md` 94종/146종 등), 공식 PRD 부재(S1-01·S1-02).
- 릴리즈 태그·버전 범프 규칙 미수립, 롤백 문서는 RUNBOOK 신설 완료(S1-03 병행 추적).
- ARIA span `aria-disabled`(S2-02), `summary` 내 `h2`(S2-03), 11px 보조 텍스트(S2-04), 라이트 막대 대비 2.32:1(S2-05).
- 404 canonical 자기 자신+noindex 없음(S4-04), 법무 고지 페이지 부재(S4-05).
- HSTS 엣지 drift(max-age 15552000 vs 미들웨어 31536000)(S4-06) — 대시보드 확인 필요.
- www 호스트 DNS 미구성(S7-02), Cloudflare 에지 주입 인라인 스크립트 CSP 차단(S7-03) — 봇 관리 설정 확인 필요.
- OG PNG 정적 캐시 정책 공백(S5-01), 홈 렌더 long task 1건 관측(S5-02).
- 테스트 하니스 포트 의존(dev 서버 병행 시 vitest 타임아웃)(S3-02), 브라우저 E2E 부재(S3-03).
- 의존성 audit high(domutils/css-select, 빌드 타임 체인) — 상위 Astro 업데이트 추적(S4-02, CI 게이트).
- 운영자 수동 확인: Cloudflare 대시보드 롤백 대상·HSTS·Analytics 수집, 실기기 iOS Safari·스크린리더 순회, CWV 필드 데이터(LCP/INP), TLS 만료(2027-03-03) 갱신, Search Console 추이.
