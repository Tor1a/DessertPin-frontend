'use client';

import { useRef, useState, type ReactNode } from 'react';

export type SheetSnap = 'peek' | 'full';

/**
 * 모바일 지도 화면의 바텀시트. 손잡이를 끌거나 눌러 peek ↔ full을 오간다.
 * peekHeight만큼만 보이는 상태가 기본이다.
 */
export function BottomSheet({
  snap,
  onSnap,
  peekHeight,
  header,
  children,
  floating,
}: {
  snap: SheetSnap;
  onSnap: (s: SheetSnap) => void;
  peekHeight: number;
  header: ReactNode;
  children: ReactNode;
  /** 시트 바로 위에 붙어 함께 움직이는 요소 (목록 보기 버튼) */
  floating?: ReactNode;
}) {
  const [delta, setDelta] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ y: number; moved: boolean } | null>(null);

  const onDown = (e: React.PointerEvent) => {
    start.current = { y: e.clientY, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    const d = e.clientY - start.current.y;
    if (Math.abs(d) > 4 && !start.current.moved) {
      start.current.moved = true;
      setDragging(true);
    }
    setDelta(snap === 'full' ? Math.max(0, d) : Math.min(0, d));
  };
  const onUp = () => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    if (!s.moved) onSnap(snap === 'full' ? 'peek' : 'full');
    else if (snap === 'peek' && delta < -60) onSnap('full');
    else if (snap === 'full' && delta > 60) onSnap('peek');
    setDelta(0);
    setDragging(false);
  };

  const transform =
    snap === 'full' ? `translateY(${delta}px)` : `translateY(calc(100% - ${peekHeight}px + ${delta}px))`;

  return (
    <section
      aria-label="매장 목록 시트"
      className={`absolute inset-x-0 bottom-0 z-40 flex h-[86%] flex-col rounded-t-sheet border-t border-line bg-surface shadow-[0_-8px_30px_rgb(43_31_26/0.14)] ${
        dragging ? '' : 'transition-transform duration-300 ease-out-soft'
      }`}
      style={{ transform }}
    >
      {floating && <div className="absolute inset-x-0 -top-16 flex justify-center">{floating}</div>}
      <div
        className="shrink-0 cursor-grab touch-none px-4 pt-2 active:cursor-grabbing"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <button
          type="button"
          onClick={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSnap(snap === 'full' ? 'peek' : 'full');
            }
          }}
          aria-expanded={snap === 'full'}
          aria-label={snap === 'full' ? '목록 접기' : '목록 펼치기'}
          className="mx-auto grid h-6 w-16 place-items-center"
        >
          <span className="h-1.5 w-10 rounded-full bg-line-strong" />
        </button>
        {header}
      </div>
      <div className={`min-h-0 flex-1 overscroll-contain px-2 pb-6 ${snap === 'full' ? 'overflow-y-auto' : 'overflow-hidden'}`}>
        {children}
      </div>
    </section>
  );
}
