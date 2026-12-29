// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { LABEL_MAX_LEVEL, createPinLabel, labelVisible, setPinLabelState } from './mapLabels';

describe('labelVisible', () => {
  it('가까이 보면 이름표를 보인다', () => {
    expect(labelVisible(LABEL_MAX_LEVEL, false)).toBe(true);
    expect(labelVisible(3, false)).toBe(true);
  });

  it('넓게 보면 이름표를 숨긴다', () => {
    expect(labelVisible(LABEL_MAX_LEVEL + 1, false)).toBe(false);
  });

  it('고른 매장은 넓게 봐도 보인다', () => {
    expect(labelVisible(LABEL_MAX_LEVEL + 5, true)).toBe(true);
  });
});

describe('createPinLabel', () => {
  it('매장 이름을 글자 그대로 넣는다', () => {
    const label = createPinLabel({ name: '<img src=x onerror=alert(1)>가게' }, () => {});
    expect(label.textContent).toBe('<img src=x onerror=alert(1)>가게');
    expect(label.querySelector('img')).toBeNull();
  });

  it('누르면 콜백을 부른다', () => {
    const onClick = vi.fn();
    createPinLabel({ name: '가게' }, onClick).click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('구매 방식은 고른 매장에만 보인다', () => {
    const label = createPinLabel({ name: '가게', detail: '방문 구매 · 예약' }, () => {});
    const detail = label.querySelector<HTMLElement>('[data-detail]')!;
    expect(detail.textContent).toBe('방문 구매 · 예약');
    expect(detail.hidden).toBe(true);
    expect(label.getAttribute('aria-pressed')).toBe('false');

    setPinLabelState(label, { selected: true, visible: true });
    expect(detail.hidden).toBe(false);
    expect(label.getAttribute('aria-pressed')).toBe('true');
  });

  it('보이지 않게 하면 숨긴다', () => {
    const label = createPinLabel({ name: '가게' }, () => {});
    setPinLabelState(label, { selected: false, visible: false });
    expect(label.hidden).toBe(true);
  });
});
