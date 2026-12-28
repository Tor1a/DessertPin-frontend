import { describe, expect, it } from 'vitest';
import { buildStorePatch, isStoreDeletable, normalizeInstagramHandle, parseAreaForm, parseStoreForm, pruneAreaIds } from './storeForm';
import type { AdminStore } from './types';

const base = {
  name: ' A카페 ',
  address: '부천시 원미구',
  lat: '37.5',
  lng: '126.7',
  instagram: '',
  orderUrl: '',
  areaIds: [1],
};

describe('normalizeInstagramHandle', () => {
  it('골뱅이를 떼어 낸다', () => {
    expect(normalizeInstagramHandle('@cafe.a')).toBe('cafe.a');
  });
  it('주소에서 계정만 뽑는다', () => {
    expect(normalizeInstagramHandle('https://www.instagram.com/cafe.a/')).toBe('cafe.a');
    expect(normalizeInstagramHandle('instagram.com/cafe.a?igsh=abc')).toBe('cafe.a');
  });
  it('게시물 주소 같은 예약 경로는 null', () => {
    for (const seg of ['p', 'reel', 'reels', 'stories', 'explore', 'tv']) {
      expect(normalizeInstagramHandle(`https://instagram.com/${seg}/abc`)).toBeNull();
      expect(normalizeInstagramHandle(`instagram.com/${seg}/abc/`)).toBeNull();
    }
    expect(normalizeInstagramHandle('p')).toBe('p');
  });
  it('비었거나 형식이 틀리면 null', () => {
    expect(normalizeInstagramHandle('  ')).toBeNull();
    expect(normalizeInstagramHandle('cafe a')).toBeNull();
  });
});

describe('parseStoreForm', () => {
  it('값을 다듬어 통과시킨다', () => {
    const r = parseStoreForm(base);
    expect(r).toEqual({
      ok: true,
      value: { name: 'A카페', address: '부천시 원미구', lat: 37.5, lng: 126.7, areaIds: [1] },
    });
    if (r.ok) expect('instagramHandle' in r.value).toBe(false);
  });
  it('인스타그램 계정을 정규화해 담는다', () => {
    const r = parseStoreForm({ ...base, instagram: '@cafe.a' });
    expect(r.ok && r.value.instagramHandle).toBe('cafe.a');
  });
  it('위도가 숫자가 아니면 거부한다', () => {
    expect(parseStoreForm({ ...base, lat: 'abc' })).toEqual({
      ok: false,
      message: '위도는 -90에서 90 사이의 숫자여야 합니다',
    });
    expect(parseStoreForm({ ...base, lat: '' }).ok).toBe(false);
    expect(parseStoreForm({ ...base, lat: '91' }).ok).toBe(false);
  });
  it('경도 범위를 벗어나면 거부한다', () => {
    expect(parseStoreForm({ ...base, lng: '181' })).toEqual({
      ok: false,
      message: '경도는 -180에서 180 사이의 숫자여야 합니다',
    });
  });
  it('이름이 비면 거부한다', () => {
    expect(parseStoreForm({ ...base, name: '  ' })).toEqual({
      ok: false,
      message: '매장 이름을 입력하세요',
    });
  });
  it('주소가 비면 거부한다', () => {
    expect(parseStoreForm({ ...base, address: ' ' })).toEqual({
      ok: false,
      message: '주소를 입력하세요',
    });
  });
  it('인스타그램 형식이 틀리면 거부한다', () => {
    expect(parseStoreForm({ ...base, instagram: 'cafe a' })).toEqual({
      ok: false,
      message: '인스타그램 계정 형식이 올바르지 않습니다',
    });
  });
});

describe('parseStoreForm 예약·주문 링크', () => {
  const FORMAT = '예약·주문 링크는 http:// 또는 https://로 시작해야 합니다';

  it('앞뒤 공백을 떼고 담는다', () => {
    const r = parseStoreForm({ ...base, orderUrl: '  https://booking.naver.com/x ' });
    expect(r.ok && r.value.orderUrl).toBe('https://booking.naver.com/x');
  });
  it('비어 있으면 담지 않는다', () => {
    const r = parseStoreForm({ ...base, orderUrl: '' });
    expect(r.ok).toBe(true);
    if (r.ok) expect('orderUrl' in r.value).toBe(false);
  });
  it('http(s)로 시작하지 않으면 거부한다', () => {
    for (const orderUrl of ['booking.naver.com/x', 'javascript:alert(1)']) {
      expect(parseStoreForm({ ...base, orderUrl })).toEqual({ ok: false, message: FORMAT });
    }
  });
  it('대문자 스킴은 서버가 받지 않으므로 거부한다', () => {
    expect(parseStoreForm({ ...base, orderUrl: 'HTTPS://booking.naver.com/x' })).toEqual({ ok: false, message: FORMAT });
  });
  it('중간에 공백이 있거나 스킴만 있으면 거부한다', () => {
    for (const orderUrl of ['https://a.kr/x y', 'https://']) {
      expect(parseStoreForm({ ...base, orderUrl })).toEqual({ ok: false, message: FORMAT });
    }
  });
  it('2000자까지 받고 2001자는 거부한다', () => {
    const url = (length: number) => 'https://a.kr/'.padEnd(length, 'a');
    expect(parseStoreForm({ ...base, orderUrl: url(2000) }).ok).toBe(true);
    expect(parseStoreForm({ ...base, orderUrl: url(2001) })).toEqual({
      ok: false,
      message: '예약·주문 링크는 2000자 이하여야 합니다',
    });
  });
});

describe('parseAreaForm', () => {
  const area = { slug: 'bucheon-station', name: ' 부천역 ', centerLat: '37.48', centerLng: '126.78' };
  it('값을 다듬어 통과시킨다', () => {
    expect(parseAreaForm(area)).toEqual({
      ok: true,
      value: { slug: 'bucheon-station', name: '부천역', centerLat: 37.48, centerLng: 126.78 },
    });
  });
  it('slug 형식이 틀리면 거부한다', () => {
    for (const slug of ['', 'Bad', 'a_b', '-a', 'a-', 'a--b', 'a b']) {
      expect(parseAreaForm({ ...area, slug })).toEqual({
        ok: false,
        message: 'slug는 영문 소문자, 숫자, 하이픈만 쓸 수 있습니다',
      });
    }
  });
  it('이름이 비면 거부한다', () => {
    expect(parseAreaForm({ ...area, name: ' ' })).toEqual({ ok: false, message: '상권 이름을 입력하세요' });
  });
  it('좌표는 매장 폼과 같은 규칙이다', () => {
    for (const v of ['0x10', '1e1', '', 'abc', '91']) {
      expect(parseAreaForm({ ...area, centerLat: v })).toEqual({
        ok: false,
        message: '위도는 -90에서 90 사이의 숫자여야 합니다',
      });
    }
    expect(parseAreaForm({ ...area, centerLng: '181' })).toEqual({
      ok: false,
      message: '경도는 -180에서 180 사이의 숫자여야 합니다',
    });
  });
});

describe('buildStorePatch', () => {
  const original: AdminStore = {
    id: 's1',
    name: 'A카페',
    address: '부천시 원미구',
    lat: 37.5,
    lng: 126.7,
    instagramHandle: 'cafe.a',
    orderUrl: null,
    storeType: 'INDEPENDENT',
    checkTier: 'WEEKLY',
    status: 'ACTIVE',
    published: true,
    everPublished: true,
    lastCheckedAt: null,
    areaIds: [1, 2],
  };
  const same = { name: 'A카페', address: '부천시 원미구', lat: '37.5', lng: '126.7', instagram: '@cafe.a', orderUrl: '', areaIds: [2, 1] };

  it('바뀐 내용이 없으면 거부한다(공백, 숫자 표기, 순서 차이는 같은 값)', () => {
    expect(buildStorePatch(original, same)).toEqual({ ok: false, message: '바뀐 내용이 없습니다' });
    expect(
      buildStorePatch(original, { ...same, name: ' A카페 ', lat: '37.50', lng: '126.700', instagram: 'https://www.instagram.com/cafe.a/' }),
    ).toEqual({ ok: false, message: '바뀐 내용이 없습니다' });
  });
  it('바뀐 필드만 담는다', () => {
    expect(buildStorePatch(original, { ...same, name: ' B카페 ' })).toEqual({ ok: true, patch: { name: 'B카페' } });
    expect(buildStorePatch(original, { ...same, address: '서울' })).toEqual({ ok: true, patch: { address: '서울' } });
    expect(buildStorePatch(original, { ...same, lat: '37.6', lng: '127' })).toEqual({
      ok: true,
      patch: { lat: 37.6, lng: 127 },
    });
  });
  it('인스타그램: 바뀌면 정규화해 담고, 비우면 빈 문자열로 지운다', () => {
    expect(buildStorePatch(original, { ...same, instagram: '@new_cafe' })).toEqual({
      ok: true,
      patch: { instagramHandle: 'new_cafe' },
    });
    expect(buildStorePatch(original, { ...same, instagram: '  ' })).toEqual({
      ok: true,
      patch: { instagramHandle: '' },
    });
  });
  it('계정이 없던 매장에서 계속 비어 있으면 담지 않는다', () => {
    const none = { ...original, instagramHandle: null };
    expect(buildStorePatch(none, { ...same, instagram: '' })).toEqual({ ok: false, message: '바뀐 내용이 없습니다' });
    expect(buildStorePatch(none, { ...same, instagram: 'x' })).toEqual({ ok: true, patch: { instagramHandle: 'x' } });
  });
  it('예약·주문 링크: 비우면 빈 문자열로 지우고, 바뀌면 담고, 같으면 담지 않는다', () => {
    const linked = { ...original, orderUrl: 'https://a.kr' };
    expect(buildStorePatch(linked, { ...same, orderUrl: '' })).toEqual({ ok: true, patch: { orderUrl: '' } });
    expect(buildStorePatch(original, { ...same, orderUrl: 'https://b.kr' })).toEqual({
      ok: true,
      patch: { orderUrl: 'https://b.kr' },
    });
    expect(buildStorePatch(linked, { ...same, orderUrl: ' https://a.kr ' })).toEqual({
      ok: false,
      message: '바뀐 내용이 없습니다',
    });
  });
  it('상권은 집합으로 비교하고 다르면 배열로 담는다(비우기 포함)', () => {
    expect(buildStorePatch(original, { ...same, areaIds: [1, 2, 3] })).toEqual({
      ok: true,
      patch: { areaIds: [1, 2, 3] },
    });
    expect(buildStorePatch(original, { ...same, areaIds: [] })).toEqual({ ok: true, patch: { areaIds: [] } });
  });
  it('parseStoreForm의 검증 메시지를 그대로 쓴다', () => {
    expect(buildStorePatch(original, { ...same, name: ' ' })).toEqual({ ok: false, message: '매장 이름을 입력하세요' });
    expect(buildStorePatch(original, { ...same, lat: 'abc' })).toEqual({
      ok: false,
      message: '위도는 -90에서 90 사이의 숫자여야 합니다',
    });
    expect(buildStorePatch(original, { ...same, instagram: '!!' })).toEqual({
      ok: false,
      message: '인스타그램 계정 형식이 올바르지 않습니다',
    });
  });
});

describe('isStoreDeletable', () => {
  it('한 번도 공개하지 않은 매장만 지울 수 있다', () => {
    expect(isStoreDeletable({ published: false, everPublished: false })).toBe(true);
    expect(isStoreDeletable({ published: true, everPublished: true })).toBe(false);
  });

  it('공개했다가 비공개로 돌린 매장도 지울 수 없다', () => {
    expect(isStoreDeletable({ published: false, everPublished: true })).toBe(false);
  });
});

describe('pruneAreaIds', () => {
  it('지워진 상권의 id는 선택에서 뺀다', () => {
    expect(pruneAreaIds([1, 2, 3], [{ id: 1 }, { id: 3 }])).toEqual([1, 3]);
    expect(pruneAreaIds([2], [])).toEqual([]);
  });

  it('바뀐 것이 없으면 같은 배열을 돌려준다', () => {
    const selected = [1, 3];
    expect(pruneAreaIds(selected, [{ id: 1 }, { id: 3 }, { id: 4 }])).toBe(selected);
  });
});
