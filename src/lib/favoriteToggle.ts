import { readFavorites, toggleMenu, type Fav } from './favorites';
import { sendUsage } from './usage';

// 관심 메뉴를 저장하거나 빼고 이용 기록을 남긴다. 화면에서는 toggleMenu 대신 이것을 쓴다.
// false면 가득 차서 저장하지 않은 것
export function toggleMenuAndRecord(item: Fav): boolean {
  const saved = readFavorites().menus.some((menu) => menu.slug === item.slug);
  const ok = toggleMenu(item);
  if (ok) sendUsage({ type: saved ? 'FAVORITE_REMOVE' : 'FAVORITE_ADD' });
  return ok;
}
