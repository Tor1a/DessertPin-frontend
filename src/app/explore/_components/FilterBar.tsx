'use client';

import type { TrendTag } from '../_data/stores';
import { BagIcon, ClockIcon } from './icons';

type Props = {
  tags: TrendTag[];
  activeTag: TrendTag | null;
  onTag: (tag: TrendTag | null) => void;
  openNow: boolean;
  onOpenNow: () => void;
  takeout: boolean;
  onTakeout: () => void;
};

const chipBase =
  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-chip border px-3.5 text-label font-semibold whitespace-nowrap transition-[background-color,border-color,color] duration-150 active:scale-[0.97]';
const chipOff = 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink';
const chipOn = 'border-ink bg-ink text-white';

/** 트렌드 키워드 칩. 디저트 태그는 하나만, 오픈중·포장가능은 따로 켜고 끈다. */
export function FilterBar({ tags, activeTag, onTag, openNow, onOpenNow, takeout, onTakeout }: Props) {
  return (
    <nav aria-label="트렌드 키워드 필터" className="relative">
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 py-3 lg:px-6">
        <button
          type="button"
          aria-pressed={activeTag === null}
          onClick={() => onTag(null)}
          className={`${chipBase} ${activeTag === null ? chipOn : chipOff}`}
        >
          전체
        </button>
        {tags.map((tag) => {
          const on = activeTag === tag;
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={on}
              onClick={() => onTag(on ? null : tag)}
              className={`${chipBase} ${on ? chipOn : chipOff}`}
            >
              <span className={on ? 'text-white/70' : 'text-coral-ink'} aria-hidden="true">
                #
              </span>
              {tag}
            </button>
          );
        })}

        <span className="mx-1 h-5 w-px shrink-0 bg-line-strong" aria-hidden="true" />

        <button
          type="button"
          aria-pressed={openNow}
          onClick={onOpenNow}
          className={`${chipBase} ${
            openNow ? 'border-pistachio-ink bg-pistachio-ink text-white' : chipOff
          }`}
        >
          <ClockIcon size={16} />
          지금오픈중
        </button>
        <button
          type="button"
          aria-pressed={takeout}
          onClick={onTakeout}
          className={`${chipBase} ${takeout ? 'border-pistachio-ink bg-pistachio-ink text-white' : chipOff}`}
        >
          <BagIcon size={16} />
          포장가능
        </button>
        <span className="w-2 shrink-0" aria-hidden="true" />
      </div>
      {/* 가로 스크롤이 더 있다는 단서 */}
      <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-cream to-transparent lg:hidden" />
    </nav>
  );
}
