// 지도 핀 위에 항상 띄우는 매장 이름표.
// 카카오 지도 레벨은 숫자가 클수록 넓게 보인다. 이 레벨보다 넓게 보면 이름표가 겹치므로 숨긴다.
export const LABEL_MAX_LEVEL = 6;

export type PinLabelData = { name: string; detail?: string };

// 고른 매장의 이름표는 지도를 넓게 봐도 남긴다.
export function labelVisible(level: number, selected: boolean): boolean {
  return selected || level <= LABEL_MAX_LEVEL;
}

// 핀 끝에서 오른쪽으로 핀 반 폭 + 틈, 위로 핀 머리 높이만큼 옮겨 핀 머리 옆에 놓는다.
const BASE_CLASS =
  "ml-4 -translate-y-6 flex max-w-44 cursor-pointer flex-col items-start rounded-chip border px-2.5 py-1 text-left text-caption leading-tight shadow-card whitespace-nowrap";
const NORMAL_CLASS = "border-line-strong bg-surface font-semibold text-ink";
const SELECTED_CLASS = "border-ink bg-ink font-bold text-white";

// 매장 이름이 HTML로 해석되지 않게 textContent로만 넣는다.
export function createPinLabel(pin: PinLabelData, onClick: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  const name = document.createElement("span");
  name.className = "max-w-full overflow-hidden text-ellipsis";
  name.textContent = pin.name;
  button.append(name);
  if (pin.detail) {
    const detail = document.createElement("span");
    detail.dataset.detail = "";
    detail.className = "font-medium opacity-80";
    detail.textContent = pin.detail;
    detail.hidden = true;
    button.append(detail);
  }
  button.addEventListener("click", onClick);
  setPinLabelState(button, { selected: false, visible: true });
  return button;
}

// 고른 매장이면 진하게 칠하고 구매 방식을 함께 보인다.
export function setPinLabelState(label: HTMLElement, state: { selected: boolean; visible: boolean }) {
  label.className = `${BASE_CLASS} ${state.selected ? SELECTED_CLASS : NORMAL_CLASS}`;
  label.hidden = !state.visible;
  label.setAttribute("aria-pressed", String(state.selected));
  const detail = label.querySelector<HTMLElement>("[data-detail]");
  if (detail) {
    detail.hidden = !state.selected;
  }
}
