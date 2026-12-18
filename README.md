# DessertPin 프론트엔드

- Next.js 16.5.3 (App Router, TypeScript), React 19.3.1, Vitest 5.1.2
- `cacheComponents`는 켜지 않았다. 공개 페이지는 라우트 세그먼트 `revalidate`(홈 900초, 메뉴 페이지 1800초)와 `/internal/revalidate`의 `revalidatePath`로 갱신한다.

## 실행

```bash
npm run dev      # http://localhost:3000, /api/* 는 SPRING_ORIGIN(기본 http://localhost:8081)으로 전달
npm test
npm run lint
REVALIDATE_SECRET=... npm run build
```

환경변수: `SPRING_ORIGIN`(Next.js 서버 전용), `REVALIDATE_SECRET`(Spring과 같은 값).
