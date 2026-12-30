import { describe, expect, it } from 'vitest';
import {
  busiestRegion,
  groupAreasByRegion,
  initialRegion,
  withRegions,
} from './areaRegions';
import type { PublicArea } from './types';

const a = (slug: string, region: string): PublicArea => ({
  slug,
  name: slug,
  region,
});

describe('groupAreasByRegion', () => {
  it('서울·경기·인천 순서로 묶고, 나머지는 이름순, 기타는 맨 뒤다', () => {
    const groups = groupAreasByRegion([
      a('etc', '기타'),
      a('busan', '부산'),
      a('songdo', '인천'),
      a('suwon', '경기'),
      a('daegu', '대구'),
      a('seongsu', '서울'),
      a('mangwon', '서울'),
    ]);
    expect(groups.map((g) => g.region)).toEqual([
      '서울',
      '경기',
      '인천',
      '대구',
      '부산',
      '기타',
    ]);
    // 지역 안에서는 받은 순서(이름순)를 지킨다
    expect(groups[0].areas.map((x) => x.slug)).toEqual(['seongsu', 'mangwon']);
  });

  it('상권이 없으면 빈 목록이다', () => {
    expect(groupAreasByRegion([])).toEqual([]);
  });
});

describe('initialRegion', () => {
  const groups = groupAreasByRegion([a('seongsu', '서울'), a('suwon', '경기')]);

  it('기본 관심 상권의 지역을 먼저 연다', () => {
    expect(initialRegion(groups, ['suwon'])).toBe('경기');
  });

  it('저장한 상권이 없거나 목록에 없으면 첫 지역을 연다', () => {
    expect(initialRegion(groups, [])).toBe('서울');
    expect(initialRegion(groups, ['gone'])).toBe('서울');
  });

  it('지역이 없으면 null이다', () => {
    expect(initialRegion([], ['suwon'])).toBeNull();
  });
});

describe('withRegions · busiestRegion', () => {
  it('공개 상권 목록에서 지역을 붙이고, 모르는 상권은 기타다', () => {
    const all = [a('seongsu', '서울'), a('suwon', '경기')];
    const counts = [
      { slug: 'suwon', name: '수원', storeCount: 2, latestFirstSeenOn: null },
      { slug: 'gone', name: '사라짐', storeCount: 1, latestFirstSeenOn: null },
    ];
    expect(withRegions(counts, all).map((x) => x.region)).toEqual([
      '경기',
      '기타',
    ]);
  });

  it('매장 수 합이 가장 큰 지역, 같으면 앞 지역이다', () => {
    const groups = groupAreasByRegion([
      { ...a('seongsu', '서울'), storeCount: 3 },
      { ...a('suwon', '경기'), storeCount: 2 },
      { ...a('gwanggyo', '경기'), storeCount: 2 },
    ]);
    expect(busiestRegion(groups)).toBe('경기');
    expect(
      busiestRegion(
        groupAreasByRegion([
          { ...a('x', '서울'), storeCount: 1 },
          { ...a('y', '경기'), storeCount: 1 },
        ]),
      ),
    ).toBe('서울');
    expect(busiestRegion([])).toBeNull();
  });
});
