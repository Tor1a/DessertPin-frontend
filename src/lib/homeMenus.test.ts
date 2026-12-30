import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('./spring', () => ({ fetchHome: vi.fn(), fetchPublicAreas: vi.fn() }));

import { loadAreas, loadHome } from './homeMenus';
import { fetchHome, fetchPublicAreas } from './spring';

const fetchHomeMock = vi.mocked(fetchHome);
const home = { trending: [], newlyTrending: [], arrivals: [], tracking: [{ slug: 'dujjonku', name: '두쫀쿠' }] };

describe('loadHome', () => {
  beforeEach(() => {
    fetchHomeMock.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('빌드 단계에서 조회가 실패하면 빈 홈 데이터로 빌드한다', async () => {
    vi.stubEnv('NEXT_PHASE', 'phase-production-build');
    fetchHomeMock.mockRejectedValue(new Error('down'));
    await expect(loadHome()).resolves.toEqual({ trending: [], newlyTrending: [], arrivals: [], tracking: [] });
  });

  it('NEXT_PHASE가 없으면 조회 실패를 그대로 올린다', async () => {
    vi.stubEnv('NEXT_PHASE', '');
    fetchHomeMock.mockRejectedValue(new Error('down'));
    await expect(loadHome()).rejects.toThrow('down');
  });

  it('실행 단계(phase-production-server)에서도 조회 실패를 그대로 올린다', async () => {
    vi.stubEnv('NEXT_PHASE', 'phase-production-server');
    fetchHomeMock.mockRejectedValue(new Error('down'));
    await expect(loadHome()).rejects.toThrow('down');
  });

  it.each(['phase-production-build', 'phase-production-server'])('%s에서 성공하면 홈 데이터를 돌려준다', async (phase) => {
    vi.stubEnv('NEXT_PHASE', phase);
    fetchHomeMock.mockResolvedValue(home);
    await expect(loadHome()).resolves.toEqual(home);
  });
});

describe('loadAreas', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('빌드 단계에서 조회가 실패하면 빈 목록으로 빌드한다', async () => {
    vi.stubEnv('NEXT_PHASE', 'phase-production-build');
    vi.mocked(fetchPublicAreas).mockRejectedValue(new Error('down'));
    await expect(loadAreas()).resolves.toEqual([]);
  });

  it('실행 중의 조회 실패는 그대로 올린다', async () => {
    vi.stubEnv('NEXT_PHASE', '');
    vi.mocked(fetchPublicAreas).mockRejectedValue(new Error('down'));
    await expect(loadAreas()).rejects.toThrow('down');
  });
});
