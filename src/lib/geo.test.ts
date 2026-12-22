import { describe, expect, it, vi } from 'vitest';
import { requestPosition } from './geo';

const fakeGeo = (getCurrentPosition: Geolocation['getCurrentPosition']) =>
  ({ getCurrentPosition }) as Geolocation;

describe('requestPosition', () => {
  it('성공하면 위경도를 돌려준다', async () => {
    const geo = fakeGeo((success) =>
      success({ coords: { latitude: 37.5, longitude: 127 } } as GeolocationPosition),
    );
    await expect(requestPosition(geo)).resolves.toEqual({ lat: 37.5, lng: 127 });
  });

  it('오류 콜백이면 reject', async () => {
    const geo = fakeGeo((_success, error) => error?.({ code: 1, message: 'denied' } as GeolocationPositionError));
    await expect(requestPosition(geo)).rejects.toMatchObject({ message: 'denied' });
  });

  it('geolocation이 없으면 reject', async () => {
    await expect(requestPosition(undefined)).rejects.toThrow('위치');
  });

  it('timeout을 넘긴다', async () => {
    const spy = vi.fn<Geolocation['getCurrentPosition']>((success) =>
      success({ coords: { latitude: 0, longitude: 0 } } as GeolocationPosition),
    );
    await requestPosition(fakeGeo(spy));
    expect(spy.mock.calls[0][2]).toEqual({ timeout: 10000 });
  });
});
