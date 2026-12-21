import { describe, expect, it } from 'vitest';
import { normalizeInstagramHandle, parseAreaForm, parseStoreForm } from './storeForm';

const base = {
  name: ' A카페 ',
  address: '부천시 원미구',
  lat: '37.5',
  lng: '126.7',
  instagram: '',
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
