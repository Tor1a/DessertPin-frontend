import { monthDay } from './publicFormat';
import type { SignalProgress, SignalType, TypeProgress } from './types';

// 서버의 승격 안내(InsufficientSignalsException)와 같은 이름. 신호 표의 SIGNAL_LABELS는 설명이 붙은 긴 이름이라 따로 둔다.
const NAMES: Record<SignalType, string> = {
  SUPPLY: '공급',
  EXTERNAL_DEMAND: '외부 수요',
  INTERNAL_DEMAND: '내부 수요',
  OBSERVATION: '관찰',
};

// 화면 순서는 서버가 보내는 enum 순서와 다르다.
const ORDER: SignalType[] = ['SUPPLY', 'EXTERNAL_DEMAND', 'OBSERVATION', 'INTERNAL_DEMAND'];

function ordered(p: SignalProgress): TypeProgress[] {
  return [...p.types].sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
}

function typeText(t: TypeProgress): string {
  // 공급·관찰은 서로 다른 출처 수를 세고, 수요는 하나면 인정이라 표시만 한다.
  if (t.type === 'SUPPLY' || t.type === 'OBSERVATION') return `${t.counted}/${t.required}곳`;
  return t.qualified ? '✓' : '—';
}

export function progressLine(p: SignalProgress): string {
  return ordered(p)
    .map((t) => `${NAMES[t.type]} ${typeText(t)}`)
    .join(' · ');
}

export function progressStatus(p: SignalProgress): string {
  return p.promotable ? '승격 가능' : `${p.typesNeeded}종 더 필요`;
}

export function expiryLines(p: SignalProgress): string[] {
  return ordered(p).flatMap((t) =>
    t.earliestExpiry === null ? [] : [`${NAMES[t.type]} ${monthDay(t.earliestExpiry)} 만료`],
  );
}
