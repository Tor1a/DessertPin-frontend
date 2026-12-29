// 카카오 지도 JavaScript SDK를 불러온다. 타입은 쓰는 멤버만 적는다.
export type KakaoLatLng = object;
export type KakaoLatLngBounds = { extend(position: KakaoLatLng): void };
export type KakaoMapInstance = {
  // 여백은 위·오른쪽·아래·왼쪽 순서의 픽셀이다.
  setBounds(bounds: KakaoLatLngBounds, top?: number, right?: number, bottom?: number, left?: number): void;
  getLevel(): number;
  panTo(position: KakaoLatLng): void;
};
export type KakaoMarker = { setZIndex(zIndex: number): void };
export type KakaoCustomOverlay = { setZIndex(zIndex: number): void };

export type KakaoMapsApi = {
  Map: new (container: HTMLElement, options: { center: KakaoLatLng; level?: number }) => KakaoMapInstance;
  LatLng: new (lat: number, lng: number) => KakaoLatLng;
  LatLngBounds: new () => KakaoLatLngBounds;
  Marker: new (options: { map: KakaoMapInstance; position: KakaoLatLng; title?: string }) => KakaoMarker;
  CustomOverlay: new (options: {
    map: KakaoMapInstance;
    position: KakaoLatLng;
    content: HTMLElement;
    xAnchor?: number;
    yAnchor?: number;
    zIndex?: number;
    clickable?: boolean;
  }) => KakaoCustomOverlay;
  event: {
    addListener(target: KakaoMarker, type: 'click', handler: () => void): void;
    addListener(target: KakaoMapInstance, type: 'zoom_changed', handler: () => void): void;
  };
};

type KakaoGlobal = { kakao?: { maps: KakaoMapsApi & { load(callback: () => void): void } } };

const LOAD_TIMEOUT_MS = 10_000;

let loading: Promise<KakaoMapsApi> | null = null;

export function loadKakaoMaps(appKey: string): Promise<KakaoMapsApi> {
  if (!appKey) {
    return Promise.reject(new Error('카카오 지도 키가 없습니다'));
  }
  loading ??= new Promise<KakaoMapsApi>((resolve, reject) => {
    const script = document.createElement('script');
    let settled = false;
    // 실패하면 기억한 promise와 스크립트를 지워 다음 호출이 다시 시도한다.
    // 이미 끝난 시도의 늦은 콜백은 새 시도를 건드리지 않는다.
    const fail = () => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      loading = null;
      script.remove();
      reject(new Error('카카오 지도를 불러오지 못했습니다'));
    };
    const succeed = (maps: KakaoMapsApi) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      resolve(maps);
    };
    // 스크립트나 maps.load가 끝내 답하지 않는 경우
    const timer = setTimeout(fail, LOAD_TIMEOUT_MS);
    script.src = `//dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(appKey)}&autoload=false`;
    script.onload = () => {
      const maps = (window as unknown as KakaoGlobal).kakao?.maps;
      if (!maps) {
        fail();
        return;
      }
      try {
        maps.load(() => succeed(maps));
      } catch {
        fail();
      }
    };
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return loading;
}
