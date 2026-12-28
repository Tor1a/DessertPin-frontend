import type { LatLng } from './types';

// 위치는 브라우저 안에서만 쓰고 서버로 보내지 않는다.
export function requestPosition(geo: Geolocation | undefined, timeoutMs = 10000): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (!geo) {
      reject(new Error('위치 정보를 쓸 수 없는 브라우저입니다'));
      return;
    }
    geo.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      reject,
      { timeout: timeoutMs },
    );
  });
}
