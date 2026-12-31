# HonestFruit · 정직한 과일

Last updated: 2026-12-31

Apple 기기의 공식 사양과 출처가 확인된 실측값을 비교합니다. 확인되지 않은 수치는 `미측정`으로 표시합니다.

핵심 기능:
- 공식 기술 사양과 출처가 확인된 실측 벤치마크를 비교하고, 출처 미확정 값은 표시하지 않음
- 홈에서 모델을 골라 기본쌍(같은 슬롯의 직전/다음 세대) 또는 직접 선택한 모델끼리 비교
- 비교쌍이 성립하지 않는 모델은 홈 카드·사이트맵·OG 이미지에서 제외
- 가격은 USD 공식 출고가만 다루며, 단종일·출시일 기준 상태 표기

MacBook, Mac mini, Mac Studio, Mac Pro, iMac, iPhone, iPad, Watch, AirPods, Display, TV, Home, Vision, AirTag, 액세서리, Apple Silicon 16개 그룹에 196종을 등록했습니다. 홈에서 모델을 골라 N-1 모델과 비교할 수 있습니다. 공식 기술 사양은 출처 링크와 함께 제공하며, 벤치마크는 출처를 확인하기 전까지 표시하지 않습니다. 가격은 USD 공식 출고가만 다룹니다.

기본 비교쌍은 같은 슬롯(그룹·서브라인업·칩 등급, Mac은 화면 크기)의 직전 세대 또는 다음 세대와만 만듭니다. 슬롯에 맞는 상대가 없으면 임의의 모델과 비교쌍을 만들지 않고, 홈 카드·사이트맵·OG 이미지에서도 제외합니다.

## Tech Stack
- **런타임/프레임워크**: Astro 7(`astro: ^7.4.14`, output server, SSR+정적 프리렌더), TypeScript(strict)
- **배포**: Cloudflare Workers(`@astrojs/cloudflare`, Worker명 `honest-fruit`, 사용자 도메인 `honestfruit.yunyun.page`), Wrangler 4
- **데이터**: Zod 4(`src/schemas/device.ts`)로 모델 스키마 검증
- **테스트**: node:test(`npm test`) + Vitest 5(`npm run test:vitest`), sharp로 OG 이미지 생성

## Prerequisites & Setup
- Node.js `>=22.23.4`(package.json engines). CI는 Node 24 사용.
- 의존성 설치: `npm ci`(lockfile 기반, `npm install` 지양)

환경 변수(`.env.example` 참고, 실제값은 저장소에 커밋 금지):
- `PUBLIC_SITE_URL` — 프로덕션 사이트 URL. 미설정 시 `https://honestfruit.yunyun.page` 기본 사용, 프로덕션 빌드에서 경고
- `SITE_URL_STRICT=1` — 미설정/예시/로컬 도메인일 때 빌드를 실패시킴(CI 고정)

## 데이터 추가
`src/schemas/device.ts`의 Zod 스키마에 맞춰 `src/data/models.ts`에 모델을 추가합니다. `measured` 값에는 숫자, 단위, 출처 이름, URL을 넣고, 값이 없으면 `unmeasured` 또는 `not_applicable` 상태와 이유를 사용합니다. 빈 값을 `0`으로 대체하지 않습니다. 핵심 요약은 `src/data/summaries/<그룹>.ts`에 모델 id로 등록하며(`summaries.ts`가 그룹 모듈을 합침), 출처 검증 기준일은 `src/data/constants.ts` 한 곳에서 관리합니다.

## Commands
| 명령 | 설명 |
| :--- | :--- |
| `npm ci` | 의존성 설치 |
| `npm run dev` | 로컬 개발(백그라운드: `astro dev --background`) |
| `npm run check` | Astro 및 TypeScript 검사 |
| `npm run validate:data` | 디바이스 데이터 스키마 및 모델 식별자 검증 |
| `npm test` | 비교·판정 로직 단위 테스트(node:test) |
| `npm run test:vitest` | 엔드포인트·SSR 렌더링 테스트(Vitest) |
| `npm run generate:og` | 기본 비교쌍의 소셜 미리보기 PNG 생성(`npm run build` 전에 자동 실행, 오래된 PNG는 정리) |
| `npm run generate:compare-index` | 비교 라우팅 인덱스(`src/data/compare-routing-index.ts`) 재생성(dev/build에서 자동 동기화) |
| `npm run generate:icons` | 그룹 SVG 아이콘 재생성 |
| `npm run update:identifiers` | 모델 식별자 스냅샷 갱신 |
| `npm run fetch:images` | `src/data/models.ts` 기준으로 누락된 뉴스룸 대표 이미지만 `public/images`에 WebP로 저장(`--force` 시 기존 덮어쓰기) |
| `npm run build` | 배포용 빌드(`prebuild`에서 데이터 검증·OG 생성 자동 실행) |
| `npm run preview` | 프로덕션 빌드 로컬 미리보기 |
| `npm run deploy` | 인증된 Cloudflare 계정에 배포 |
| `npm run generate-types` | Worker 타입 생성 |

## Project Structure
```
honest-fruit/
├── src/            # pages(라우트), data(모델 카탈로그), styles(base+라우트별 CSS), scripts(클라이언트), lib(비교/판정), layouts, components, schemas, middleware.ts
├── public/         # 정적 에셋, _headers, theme-init.js
├── tests/          # tests/*.test.ts(node:test), tests/vitest/(Vitest), tests/helpers/
├── scripts/        # validate-data, generate-og, generate-compare-index 등 빌드/유지보수
├── design-system/  # Stitch 생성 디자인 시스템(MASTER.md, 페이지별 override)
└── docs/           # 운영 런북(RUNBOOK.md)·기획 의도(PLANNING.md)
```

## 배포
PR가 열리면 `Validate and deploy` 워크플로우의 `validate` 잡이 검사·테스트·빌드를 실행합니다(`docs/`·`reports/`·`**.md` 전용 PR은 빌드·테스트를 생략해 즉시 통과). 검증 통과 후 `auto-merge.yml`이 같은 저장소의 non-draft PR(`main` base)을 squash merge하고 브랜치를 삭제하며, `deploy.yml`의 `deploy` 잡이 `main` push·manual 전용으로 Cloudflare Workers에 배포합니다. Draft PR은 자동 머지되지 않습니다.

GitHub 저장소의 **Settings → Secrets and variables → Actions**에 다음 Repository secrets를 등록하세요.
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN` — 배포할 계정의 Workers 편집 권한만 부여

Repository variables에는 다음 변수를 등록하세요.
- `PUBLIC_SITE_URL` — 프로덕션 사이트 URL (예: `https://honestfruit.yunyun.page`)

토큰은 저장소에 커밋하지 않습니다. Worker 이름과 런타임 설정은 `wrangler.jsonc`에서 관리합니다.

## 독립 프로젝트 고지
HonestFruit(정직한 과일)는 Apple Inc.와 무관한 독립 하드웨어 스펙 비교 프로젝트입니다.
