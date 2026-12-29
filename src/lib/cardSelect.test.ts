// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { clickedControl } from './cardSelect';

function card() {
  const li = document.createElement('li');
  li.innerHTML =
    '<h2>가게</h2><p><span>설명</span></p><a href="#">길찾기</a><button>예약하기</button>' +
    '<details><summary>정보가 달라졌나요?</summary><form><input /></form></details>';
  return li;
}

describe('clickedControl', () => {
  it('카드의 글자를 누르면 조작이 아니다', () => {
    const li = card();
    expect(clickedControl(li.querySelector('h2'), li)).toBe(false);
    expect(clickedControl(li.querySelector('span'), li)).toBe(false);
    expect(clickedControl(li, li)).toBe(false);
  });

  it('링크·버튼·제보 폼을 누르면 조작이다', () => {
    const li = card();
    expect(clickedControl(li.querySelector('a'), li)).toBe(true);
    expect(clickedControl(li.querySelector('button'), li)).toBe(true);
    expect(clickedControl(li.querySelector('summary'), li)).toBe(true);
    expect(clickedControl(li.querySelector('input'), li)).toBe(true);
  });

  it('카드 바깥의 조작 요소는 세지 않는다', () => {
    const outer = document.createElement('a');
    const li = card();
    outer.append(li);
    expect(clickedControl(li.querySelector('h2'), li)).toBe(false);
  });
});
