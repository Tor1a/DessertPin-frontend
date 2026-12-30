// 매장 목록을 한 번에 이만큼씩 보여 준다.
export const PAGE_SIZE = 20;

// 지도에서 고른 매장(index)이 목록에 보이도록 보여 줄 개수를 늘린다. index가 -1이면 그대로다.
export function countToShow(current: number, index: number): number {
  if (index < current) return current;
  return Math.ceil((index + 1) / PAGE_SIZE) * PAGE_SIZE;
}
