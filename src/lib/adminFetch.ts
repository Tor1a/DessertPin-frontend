export class AdminApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
    this.code = code;
  }
}

const CSRF_PATH = '/api/admin/csrf';
const LOGIN_PATH = '/api/admin/login';
const LOGOUT_PATH = '/api/admin/logout';

// 토큰은 변수에 캐시하지 않고 매번 쿠키에서 읽는다(로그인·로그아웃 때 서버가 만료시킨다).
function readCsrfToken(): string | null {
  for (const part of document.cookie.split('; ')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq) === 'XSRF-TOKEN') {
      const value = part.slice(eq + 1);
      return value ? decodeURIComponent(value) : null;
    }
  }
  return null;
}

async function ensureCsrfToken(): Promise<string | null> {
  const existing = readCsrfToken();
  if (existing) return existing;
  await fetch(CSRF_PATH, { credentials: 'same-origin' });
  return readCsrfToken();
}

async function toError(res: Response): Promise<AdminApiError> {
  let code = 'UNKNOWN';
  let message = `요청에 실패했습니다 (${res.status})`;
  try {
    const body = await res.json();
    if (body && typeof body.code === 'string') code = body.code;
    if (body && typeof body.message === 'string') message = body.message;
  } catch {
    // JSON이 아닌 본문(프록시 오류 등)은 기본값을 쓴다.
  }
  return new AdminApiError(res.status, code, message);
}

export async function adminFetch<T>(
  path: string,
  init: { method?: string; body?: unknown } = {},
): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers();
  // FormData는 브라우저가 boundary를 넣은 Content-Type을 직접 붙여야 한다.
  const form = init.body instanceof FormData ? init.body : null;
  if (init.body !== undefined && !form) headers.set('Content-Type', 'application/json');
  if (method !== 'GET') {
    const token = await ensureCsrfToken();
    if (token) headers.set('X-XSRF-TOKEN', token);
  }

  const res = await fetch(path, {
    method,
    headers,
    credentials: 'same-origin',
    body: form ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined),
  });

  if (!res.ok) {
    if (res.status === 401 && path !== LOGIN_PATH) {
      // 전체 새로고침으로 이동해 메모리 상태를 버린다(라우터 밖 모듈이라 useRouter를 쓸 수 없다).
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign('/admin/login');
    }
    throw await toError(res);
  }

  if (method === 'POST' && (path === LOGIN_PATH || path === LOGOUT_PATH)) {
    await fetch(CSRF_PATH, { credentials: 'same-origin' });
  }

  // 204와 202(실행 요청 등)는 본문이 없다.
  if (res.status === 204 || res.status === 202) return undefined as T;
  return (await res.json()) as T;
}
