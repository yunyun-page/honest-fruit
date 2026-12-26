# HonestFruit 운영 런북 (Runbook)

배포·롤백·관측·장애 대응 절차. 대상 배포: Cloudflare Workers(`honest-fruit`, 커스텀 도메인 `honestfruit.yunyun.page`, zone `yunyun.page`). CI: `.github/workflows/deploy.yml`.

## 1. 배포 (Deploy)

- `main` push 또는 workflow_dispatch로 `validate` 잡(검사·테스트·빌드) 통과 후 `deploy` 잡이 `wrangler deploy`를 실행합니다(`deploy.yml:57-92`).
- 배포 전 필수 확인: GitHub Repository variables `PUBLIC_SITE_URL`이 운영 도메인(`https://honestfruit.yunyun.page`)인지, 시크릿 `CLOUDFLARE_API_TOKEN` 유효 여부.
- 배포 후 즉시 Step 7 스모크(아래 §5)를 실행해 핵심 페이지 200·콘솔 CSP 위반 0건을 확인합니다.

## 2. 롤백 (Rollback) — S6-01

Cloudflare Workers는 버전 단위 롤백을 지원합니다. 절차:

1. **배포 히스토리 확인**
   - 로컬: `wrangler deployments list` (또는 Cloudflare 대시보드 Workers → 해당 Worker → Deployments)
   - 이전 버전 빌드 해시는 `/version.json`의 `version` 필드와 대조합니다(빌드 해시 기반 추적).
2. **롤백 대상 결정**
   - 아래 §4 정량 트리거 초과 또는 핵심 페이지 5xx/SSL/로그인급 장애 시 즉시 롤백 검토.
   - 대상: 직전 정상 버전(Deployments 목록에서 `status: ok`인 최신 버전).
3. **롤백 실행**
   - `wrangler rollback` (최신 배포 1단계) 또는 `wrangler rollback --version <id>`로 지정 버전 복원.
   - 대시보드 사용 시: Workers → 해당 Worker → Deployments → 대상 버전 `Rollback`.
4. **롤백 후 스모크 체크** (§5) 즉시 실행. 실패 시 이전 버전으로 재롤백.
5. **주의**: 롤백은 정적 자산(OG PNG 등)과 Worker 코드를 함께 복원하므로, 데이터 전용 변경은 롤백 영향 범위에서 제외하고 Known Issues에 기록.

## 3. 헬스체크·업타임·에러 알람·온콜 (S6-02)

현재 `wrangler.jsonc:15-18`은 `observability.traces`만 활성화되어 있습니다. 알람 구성 방안:

- **핵심 URL 업타임 알람**: 외부 uptime 서비스(또는 Cloudflare Healthchecks)에서 아래 URL 5분 간격 GET, 2회 연속 실패(5xx/타임아웃/DNS) 시 알람.
  - `https://honestfruit.yunyun.page/` (홈 200 + HTML `<title>HonestFruit`)
  - `https://honestfruit.yunyun.page/robots.txt` (정적 자산 무결성)
  - `https://honestfruit.yunyun.page/sitemap.xml` (192 `<url>` 유지)
- **에러 알림**: Workers 로그/트레이스 연동(`observability`) 에러율 알람 + Cloudflare 대시보드 알림 채널(이메일/Slack webhook) 연결. 5xx 0건 유지 기준.
- **CSP 위반 알림**: 브라우저 콘솔 CSP 위반은 uptime 스모크에 포함(§5)하며, 배포 후 최초 1회 수동 확인.
- **온콜 채널**: 알림 수신 채널(예: Slack #honestfruit-oncall)을 저장소 `docs/`에 명시하고, 장애 시 연락망은 별도 온콜 문서로 관리.
- **헬스체크 엔드포인트**: Workers에 `/health` 라우트는 별도 노출하지 않고 위 URL 업타임으로 대체(정적 페이지가 곧 헬스). 필요 시 경량 응답 추가는 별도 PR.

## 4. 정량 롤백 트리거 기준 (S6-03)

아래 기준 **1건 이상 5분 이상 지속** 시 즉시 롤백 검토(핫픽스 우선 검토 후 롤백 결정):

| 지표 | 롤백 기준 | 관측 방법 |
| :--- | :--- | :--- |
| 핵심 API 5xx 에러율 | 2% 초과 | Workers observability 로그·대시보드 에러율 |
| 핵심 페이지 HTTP 5xx/SSL 오류 | 1건이라도 발생 | 업타임 알람·수동 curl(§5) |
| p95 응답 지연 | 정상 대비 2배 초과 | 대시보드 지연 분포(p95) |
| CSP 콘솔 위반 | 배포 후 스모크에서 1건 이상 | headless 브라우저 콘솔(§5) |
| 로그인·결제급 핵심 여정 장애 | 해당 기능 없음(N/A, 읽기 전용 사이트) | — |

롤백 판단 주체: Release Owner(또는 온콜) — 위 기준 초과 관측 즉시 §2 절차 실행.

## 5. 배포 후 스모크 체크 (Post-Deploy Smoke)

```sh
curl -sI https://honestfruit.yunyun.page/ | head -1   # 200 OK
curl -s https://honestfruit.yunyun.page/sitemap.xml | grep -c "<url>"  # 192
curl -sI https://honestfruit.yunyun.page/robots.txt | head -1
```
- 브라우저 콘솔 CSP 위반 0건(headless, OS 다크/라이트 교차) — 테마 초기화 첫 페인트 정상(`dataset.theme` dark/light 즉시 적용).
- `www` 비정규화 도메인은 DNS 미구성 상태로 Known Issues 유지.
