// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const scripts = () => Array.from(document.head.querySelectorAll('script'));

// 모듈이 promise를 기억하므로 테스트마다 새로 불러온다.
async function load(key: string) {
  const { loadKakaoMaps } = await import('./kakaoMap');
  return { promise: loadKakaoMaps(key), loadKakaoMaps };
}

function fakeSdk() {
  const maps = { load: (cb: () => void) => cb() };
  Object.assign(window, { kakao: { maps } });
  return maps;
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  document.head.innerHTML = '';
  Reflect.deleteProperty(window, 'kakao');
});

describe('loadKakaoMaps', () => {
  it('키가 비면 스크립트를 넣지 않고 reject', async () => {
    const { promise } = await load('');
    await expect(promise).rejects.toThrow('키');
    expect(scripts()).toHaveLength(0);
  });

  it('키를 인코딩해 SDK 주소를 만든다', async () => {
    await load('a&b');
    expect(scripts()).toHaveLength(1);
    expect(scripts()[0].getAttribute('src')).toBe('//dapi.kakao.com/v2/maps/sdk.js?appkey=a%26b&autoload=false');
  });

  it('onload 뒤 kakao.maps.load가 끝나면 maps를 돌려준다', async () => {
    const { promise } = await load('k');
    const maps = fakeSdk();
    scripts()[0].dispatchEvent(new Event('load'));
    await expect(promise).resolves.toBe(maps);
  });

  it('여러 번 불러도 스크립트는 하나', async () => {
    const { promise, loadKakaoMaps } = await load('k');
    const second = loadKakaoMaps('k');
    expect(scripts()).toHaveLength(1);
    const maps = fakeSdk();
    scripts()[0].dispatchEvent(new Event('load'));
    await expect(promise).resolves.toBe(maps);
    await expect(second).resolves.toBe(maps);
    await expect(loadKakaoMaps('k')).resolves.toBe(maps);
    expect(scripts()).toHaveLength(1);
  });

  it('onerror면 reject하고 스크립트를 지워 다음 호출이 다시 시도한다', async () => {
    const { promise, loadKakaoMaps } = await load('k');
    const first = scripts()[0];
    first.dispatchEvent(new Event('error'));
    await expect(promise).rejects.toThrow('지도');
    expect(scripts()).toHaveLength(0);

    void loadKakaoMaps('k');
    expect(scripts()).toHaveLength(1);
    expect(scripts()[0]).not.toBe(first);
  });

  it('onload 뒤에도 kakao가 없으면 reject', async () => {
    const { promise } = await load('k');
    scripts()[0].dispatchEvent(new Event('load'));
    await expect(promise).rejects.toThrow('지도');
    expect(scripts()).toHaveLength(0);
  });
});
