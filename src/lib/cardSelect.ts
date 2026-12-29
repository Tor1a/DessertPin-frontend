// 매장 카드를 누르면 지도에서 그 매장을 고른다. 카드 안의 링크·버튼·입력칸을 누른 것은 제외한다.
const CONTROLS = "a, button, input, textarea, select, label, summary, details, form";

export function clickedControl(target: EventTarget | null, card: Element): boolean {
  if (!(target instanceof Element)) {
    return false;
  }
  const control = target.closest(CONTROLS);
  return control !== null && card.contains(control);
}
