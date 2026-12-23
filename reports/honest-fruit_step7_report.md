# [honest-fruit] Step 7 검수 리포트: 오픈 직후 운영(Production) 검증

- **운영 상태 판정:** Degraded (부분 이상 — 핫픽스 필요; 롤백 사유는 아님)
- **검증 시각:** `2026-12-23 20:10~20:25 KST` (UTC 11:10~11:25)
- **대상 도메인:** `https://honestfruit.yunyun.page`
- **저장 파일:** `reports/honest-fruit_step7_report.md`
- **요약:** Blocker 0, Major 1, Minor 3, 확인 불가 4. 핵심 페이지·API·정적 자산 전부 200, http→https 301 단일 홉, noindex 없음, sitemap 192 URL 운영 도메인 전수, robots 정상. 다만 운영 콘솔에서 CSP가 자체 인라인 테마 초기화 스크립트를 차단(홈 2건)해 **OS 다크 사용자의 첫 페인트가 라이트로 표시**되는 테마 초기화 실패가 재현됐고(v1 동일), `www` 호스트 DNS 미해결, Cloudflare 에지 주입 인라인 스크립트도 CSP 차단됩니다.

## 재검수 대조 (v1 대비)

- v1 S6-01 CSP 테마 초기화 차단 Major → **미해결**(2026-12-23 운영 콘솔 재현, 차단 해시 변경 `sha256-zqD9…`→`sha256-CPZ9ihJSXBggSK8MssH5TNBvtmK48IX8BxSbtYCcXO4=` 스크립트 내용 동일 계열). v1 S6-02 www DNS → **미해결**. v1 S6-03 CF 주입 스크립트 차단 → **미해결**(해시 요청마다 상이).

## 검수 컨텍스트

| 항목 | 값 | 근거 |
| :--- | :--- | :--- |
| 운영 도메인 | `https://honestfruit.yunyun.page` | `astro.config.mjs:6`, `wrangler.jsonc:11-13` |
| 구 URL → 신 URL 목록 | **N/A** — 리다이렉트 매핑 문서/이전 URL 목록 없음 | — |
| 핵심 점검 페이지 | `/`, `/compare/mbp-14-m5-vs-mbp-14-m4`, `/methodology`, `/robots.txt`, `/sitemap.xml`, `/models.json`, `/version.json`, `/404` | `src/pages/*` |
| 운영 스모크 계정 | **N/A** — 계정 시스템 없음(공개 읽기 전용) | — |
| 검증 도구 | curl 상태 코드 + in-app Chromium 콘솔/evaluate(운영) | 실행 로그 |

## 1. 엔드포인트 및 리다이렉트 점검 결과

| URL | 기대 결과 | 실제 HTTP 상태 / 최종 URL | 응답 시간 | 판정 |
| :--- | :--- | :--- | :--- | :--- |
| `http://honestfruit.yunyun.page/` | 301 → https | 301 → `https://honestfruit.yunyun.page/` 단일 홉 루프 없음 | — | Pass |
| `https://honestfruit.yunyun.page/` | 200 | 200 | — | Pass |
| `/compare/mbp-14-m5-vs-mbp-14-m4` | 200 | 200 | — | Pass |
| `/methodology` | 200 | 200 | — | Pass |
| `/robots.txt` | 200 | 200 — `Allow: /`+Sitemap 명시 | — | Pass |
| `/sitemap.xml` | 200 | 200 — 192 `<url>`, 운영 도메인만 | — | Pass |
| `/models.json` | 200 | 200 | — | Pass |
| `/version.json` | 200 | 200 | — | Pass |
| `/no-such-page` | 404 | 404 | — | Pass |
| `/compare/nope-vs-mbp-14-m4` | 404 | 404 | — | Pass |
| `/compare/mbp-14-m5-vs-mbp-14-m5` | 302 → 유효 기본쌍 | 302 → `/compare/mbp-14-m6-vs-mbp-14-m5` | — | Pass |
| `https://www.honestfruit.yunyun.page/` | 301 → 비-www 정규화 | **DNS 미해석** curl 000 | — | Fail |
| noindex 메타/헤더 | 없음 | 홈 HTML·헤더(`X-Robots-Tag` absent) noindex 없음 | — | Pass |
| 보안 헤더 | CSP/HSTS/XCTO/Referrer/Permissions 존재 | 실측 존재(값 drift S4-06/S6-07) | — | Pass(값 검토) |

## 2. 정량 롤백 트리거 및 관측성 대조

| 지표 | 롤백 기준 | 현재 관측값 | 판정 |
| :--- | :--- | :--- | :--- |
| 핵심 API 5xx 에러율 | 기준 미입력(저장소 미문서화 S6-03) | 단일 샘플 0건 5xx | Unverified(기준 없음) |
| p95 응답 지연 | 기준 미입력 | 단일 샘플(236~913ms급, v1) | Unverified |
| Analytics 수집 | — | 대시보드 접근 불가 → **Unverified**(CSP는 `static.cloudflareinsights.com` 허용이나 에지 주입 인라인 차단 S7-03으로 비콘 영향 가능) | Unverified |

## 3. 발견된 운영 이상 및 결함

| ID | 심각도 | 영역 | 관측 근거 (상태코드·로그·타임스탬프) | 즉시 조치 / 롤백 권고 |
| :--- | :--- | :--- | :--- | :--- |
| S7-01 | Major | 기능/보안(CSP) | 운영 콘솔(2026-12-23 20:1x KST): `Executing inline script violates CSP script-src 'self' https://static.cloudflareinsights.com … blocked` 홈 2건(line1/line11). 차단 스크립트 `BaseLayout.astro:36-46` 테마 초기화. 실측: prefers-color-scheme dark=true에서 첫 페인트 bg `rgb(247,245,241)` 라이트·`dataset.theme` 미설정 → 다크 사용자 오테마/FOUC. v1 S6-01 미해결. | 롤백 불필요. **핫픽스:** CSP 해시 추가/외부 모듈화 후 운영 콘솔 재검증(S4-01·S2-07 연동). 토글 자체 동작하나 초기 테마 실패로 핵심 여정(first paint) 품질 저하. |
| S7-02 | Minor | 도메인 | `www.honestfruit.yunyun.page` curl 000(getaddrinfo 실패, 2026-12-23). 비-www 단일 200 정상. v1 미해결. | Cloudflare www→비-www 301(또는 DNS) 추가 검토. |
| S7-03 | Minor | 보안/관측 | 같은 콘솔 두 번째 위반: Cloudflare 에지 주입 인라인 스크립트(`__CF$cv$params` 계열, 요청마다 해시 상이) CSP 차단(2026-12-23). v1 미해결. | 봇 관리/챌린지 스크립트 영향 대시보드 확인, 필요 시 Cloudflare 권장 CSP 처리. |
| S7-04 | Minor | 보안(헤더 drift) | 운영 응답 HSTS `max-age=15552000` vs 미들웨어 31536000(2026-12-23 curl 실측, SSR·정적 동일). | 엣지 설정 문서화(S4-06). |

## 4. 확인 불가 항목 및 후속 모니터링 (오픈 후 24시간~1주)

- **에러율·p95**: Cloudflare 관측 대시보드 접근 권한 없음 → 운영자 수동 확인(`S6-02` 알람 설정 전까지 공백).
- **Analytics 수집**: 실시간 페이지뷰·전환 이벤트 대시보드 확인 필요; 미수집 시 Known Issue 명시.
- **Search Console**: 인덱싱·404 추이 접근 불가.
- **TLS 인증서 재확증**: curl schannel 만료일 추출 실패 — v1(2026-12-17) 실측 2027-03-03까지 유효 구간이므로 당분간 유효, 만료 전 자동 갱신 확인.
- CSP 핫픽스 배포 후 콘솔 위반 0건·테마 초기화(OS 다크/저장값) 재검증.
- www 접속 불가·CF 주입 차단(S7-02·S7-03) 추적.
- CS 유입 이슈·에러율 안정화 확인.
