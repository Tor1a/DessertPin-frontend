import { createBrowserStore } from './browserStore';

export const AREA_REQUESTS_KEY = 'dessertpin.areaRequests';
const PATH = '/api/public/area-requests';
const REMEMBER_MS = 30 * 24 * 60 * 60 * 1000;

export type AreaRequestBody = { visitorId: string; areaSlug: string; menuSlug: string };

export const areaRequestStore = createBrowserStore(AREA_REQUESTS_KEY);

// 저장값({"상권/메뉴": 요청 시각})에서 30일이 지나지 않은 것만 남긴다.
function recentRequests(raw: string | null, now: Date): Record<string, string> {
  try {
    const saved: unknown = JSON.parse(raw ?? 'null');
    return Object.fromEntries(
      Object.entries(saved ?? {}).filter(
        (entry): entry is [string, string] =>
          typeof entry[1] === 'string' && now.getTime() - Date.parse(entry[1]) < REMEMBER_MS,
      ),
    );
  } catch {
    return {};
  }
}

export function requestedRecently(raw: string | null, key: string, now: Date): boolean {
  return Object.hasOwn(recentRequests(raw, now), key);
}

export function rememberRequest(raw: string | null, key: string, now: Date): string {
  return JSON.stringify({ ...recentRequests(raw, now), [key]: now.toISOString() });
}

// 서버는 저장하지 않은 요청에도 204를 준다.
export async function sendAreaRequest(body: AreaRequestBody): Promise<boolean> {
  try {
    const res = await fetch(PATH, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.status === 204;
  } catch {
    return false;
  }
}
