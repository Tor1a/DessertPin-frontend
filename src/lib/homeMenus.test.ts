import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('./spring', () => ({ fetchPublicMenus: vi.fn() }));

import { loadHomeMenus } from './homeMenus';
import { fetchPublicMenus } from './spring';

const fetchMenus = vi.mocked(fetchPublicMenus);
const menus = [{ slug: 'dujjonku', name: '두쫀쿠', status: 'TRENDING' as const }];

describe('loadHomeMenus', () => {
  beforeEach(() => {
    fetchMenus.mockReset();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('빌드 단계에서 조회가 실패하면 빈 목록으로 빌드한다', async () => {
    vi.stubEnv('NEXT_PHASE', 'phase-production-build');
    fetchMenus.mockRejectedValue(new Error('down'));
    await expect(loadHomeMenus()).resolves.toEqual([]);
  });

  it('NEXT_PHASE가 없으면 조회 실패를 그대로 올린다', async () => {
    vi.stubEnv('NEXT_PHASE', '');
    fetchMenus.mockRejectedValue(new Error('down'));
    await expect(loadHomeMenus()).rejects.toThrow('down');
  });

  it('실행 단계(phase-production-server)에서도 조회 실패를 그대로 올린다', async () => {
    vi.stubEnv('NEXT_PHASE', 'phase-production-server');
    fetchMenus.mockRejectedValue(new Error('down'));
    await expect(loadHomeMenus()).rejects.toThrow('down');
  });

  it.each(['phase-production-build', 'phase-production-server'])('%s에서 성공하면 TRENDING 목록을 돌려준다', async (phase) => {
    vi.stubEnv('NEXT_PHASE', phase);
    fetchMenus.mockResolvedValue(menus);
    await expect(loadHomeMenus()).resolves.toEqual(menus);
    expect(fetchMenus).toHaveBeenCalledWith('TRENDING');
  });
});
