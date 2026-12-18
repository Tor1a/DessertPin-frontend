import { createHash, timingSafeEqual } from 'node:crypto';
import { revalidatePath } from 'next/cache';

function sha256(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

// 해시한 뒤 같은 길이의 버퍼끼리 비교해 길이와 내용이 시간 차로 새지 않게 한다.
function secretMatches(provided: string | null, expected: string | undefined): boolean {
  if (!expected) return false; // 비밀키가 설정되지 않았으면 어떤 요청도 거부한다
  if (!provided) return false;
  return timingSafeEqual(sha256(provided), sha256(expected));
}

function badRequest(message: string) {
  return Response.json({ code: 'BAD_REQUEST', message }, { status: 400 });
}

export async function POST(request: Request) {
  if (!secretMatches(request.headers.get('x-revalidate-secret'), process.env.REVALIDATE_SECRET)) {
    return Response.json({ code: 'UNAUTHORIZED', message: '인증에 실패했습니다.' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest('본문이 JSON이 아닙니다.');
  }

  const paths = (body as { paths?: unknown } | null)?.paths;
  if (
    !Array.isArray(paths) ||
    paths.length < 1 ||
    paths.length > 50 ||
    !paths.every((p) => typeof p === 'string' && p.startsWith('/'))
  ) {
    return badRequest('paths는 /로 시작하는 문자열 1~50개의 배열이어야 합니다.');
  }

  for (const path of paths as string[]) {
    revalidatePath(path);
  }
  return Response.json({ revalidated: paths });
}
