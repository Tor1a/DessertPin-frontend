// 카카오 지도 JavaScript SDK를 불러온다. 타입은 쓰는 멤버만 적는다.
export type KakaoLatLng = object;
export type KakaoLatLngBounds = { extend(position: KakaoLatLng): void };
export type KakaoMapInstance = { setBounds(bounds: KakaoLatLngBounds): void };
export type KakaoMarker = object;
export type KakaoInfoWindow = { open(map: KakaoMapInstance, marker: KakaoMarker): void; close(): void };

export type KakaoMapsApi = {
  Map: new (container: HTMLElement, options: { center: KakaoLatLng; level?: number }) => KakaoMapInstance;
  LatLng: new (lat: number, lng: number) => KakaoLatLng;
  LatLngBounds: new () => KakaoLatLngBounds;
  Marker: new (options: { map: KakaoMapInstance; position: KakaoLatLng; title?: string }) => KakaoMarker;
  InfoWindow: new (options: { content: HTMLElement }) => KakaoInfoWindow;
  event: { addListener(target: KakaoMarker, type: 'click', handler: () => void): void };
};

type KakaoGlobal = { kakao?: { maps: KakaoMapsApi & { load(callback: () => void): void } } };

let loading: Promise<KakaoMapsApi> | null = null;

export function loadKakaoMaps(appKey: string): Promise<KakaoMapsApi> {
  if (!appKey) {
    return Promise.reject(new Error('카카오 지도 키가 없습니다'));
  }
  loading ??= new Promise<KakaoMapsApi>((resolve, reject) => {
    const script = document.createElement('script');
    // 실패하면 기억한 promise와 스크립트를 지워 다음 호출이 다시 시도한다.
    const fail = () => {
      loading = null;
      script.remove();
      reject(new Error('카카오 지도를 불러오지 못했습니다'));
    };
    script.src = `//dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(appKey)}&autoload=false`;
    script.onload = () => {
      const maps = (window as unknown as KakaoGlobal).kakao?.maps;
      if (!maps) {
        fail();
        return;
      }
      maps.load(() => resolve(maps));
    };
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return loading;
}
