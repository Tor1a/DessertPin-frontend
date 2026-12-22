# 디저트핀 프런트엔드

디저트핀의 화면이다. 공개 페이지(홈, 메뉴 페이지)와 관리자 화면을 제공하고, `/api/*` 요청을 백엔드로 넘긴다.

- Next.js 16.5.3 (App Router), React 19.3.1, TypeScript, Vitest 5.1.2
- 포트 3000

API 서버는 별도의 백엔드 저장소에 있다. 브라우저는 이 서버(3000)만 호출한다.

## 필요한 도구

- Node.js, npm
- `curl` (스모크 스크립트)

## .env 준비

```bash
cp .env.example .env     # .env는 git에 올라가지 않는다
```

- `SPRING_ORIGIN`: 백엔드 주소. 기본값은 `http://localhost:8081`.
- `REVALIDATE_SECRET`: 백엔드의 `.env`와 같은 값.
- `SMOKE_ADMIN_USERNAME`, `SMOKE_ADMIN_PASSWORD`: 스모크 스크립트가 쓸 관리자 계정과 원래 비밀번호. 비밀번호는 저장소에 적지 않는다.

Next.js는 이 폴더의 `.env`를 빌드할 때와 실행할 때 스스로 읽는다. 스모크 스크립트는 읽지 않으므로 실행 전에 셸에서 환경변수로 올린다.

## 실행

빌드 결과로 실행한다.

```bash
npm ci && npm run build && npm run start
```

- `SPRING_ORIGIN`은 `next.config.ts`의 Rewrite가 **빌드 시점**에 읽고, 서버 컴포넌트가 **실행 시점**에 다시 읽는다. 값을 바꾸면 다시 빌드한다.
- 관리자 화면: http://localhost:3000/admin/login
- 공개 페이지의 캐시 갱신(ISR)은 `next dev`에서는 재현되지 않는다. 반드시 `npm run build && npm run start`로 확인한다.

## 테스트

```bash
npm test
npm run lint
set -a; source .env; set +a; ./scripts/smoke.sh   # 백엔드와 프런트엔드가 모두 떠 있는 상태에서 전체 흐름 29단계 확인
```

스모크 스크립트는 3000번 포트만 호출하고 마지막에 `SMOKE OK`를 출력한다. 실행할 때마다 `스모크-<타임스탬프>` 메뉴를 하나 만들고, 외부 수요·내부 수요 신호를 기록해 TRENDING으로 승격한 뒤, 같은 이름의 상권 하나와 `스모크매장-<타임스탬프>`라는 개인 매장(INDEPENDENT) 하나로 조사 저장·수정 흐름을 확인한다. 마지막에는 매장과 상권을 삭제하고 메뉴를 FADING, ARCHIVED 순서로 바꿔 홈에서 내린다. 실행 뒤 DB에는 보관(ARCHIVED) 상태의 메뉴 하나(와 그 신호)만 남는다.

## 캐시와 재생성

- 홈은 900초, 메뉴 페이지는 1800초마다 다시 만든다.
- 백엔드가 공개 내용을 바꾸면 `POST /internal/revalidate`(헤더 `x-revalidate-secret`)로 해당 경로를 바로 다시 만들게 한다.

## 백엔드가 꺼져 있을 때의 동작

공개 API 오류를 빈 목록으로 바꾸지 않는다. 어떤 경우에도 `아직 등록된 디저트가 없어요`가 실제 데이터를 대신하지 않는다.

- 직접 확인한 것: 백엔드를 끈 채 `POST /internal/revalidate`로 `/`(또는 메뉴 페이지)를 무효화하면, 다음 방문부터 **500 오류 페이지**가 나온다. 백엔드를 다시 켜면 다음 요청에서 정상 목록으로 돌아온다.
- 직접 확인하지 못한 것: 시간 기반 재검증이 실패했을 때는 Next.js의 동작상 이전 페이지가 유지된다. 15분 이상 걸려 재현하지 않았다.
