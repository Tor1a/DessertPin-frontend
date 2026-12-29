'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PinIcon } from '@/app/explore/_components/icons';

const LINKS = [
  { href: '/admin', label: '홈' },
  { href: '/admin/menus', label: '메뉴' },
  { href: '/admin/discoveries', label: '새 후보' },
  { href: '/admin/stores', label: '매장' },
  { href: '/admin/survey', label: '조사' },
  { href: '/admin/searches', label: '검색어' },
  { href: '/admin/reports', label: '제보' },
] as const;

export default function AdminNav() {
  const pathname = usePathname();
  if (pathname === '/admin/login') return null;
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-col px-4 pt-2 lg:flex-row lg:items-center lg:gap-8 lg:px-8 lg:pt-0">
        <p className="flex min-h-11 shrink-0 items-center gap-2 lg:min-h-16">
          <span className="grid size-8 place-items-center rounded-[10px] bg-coral text-white">
            <PinIcon size={18} strokeWidth={2.2} />
          </span>
          <span className="text-heading font-extrabold tracking-[-0.03em] text-ink">
            디저트핀 <span className="font-semibold text-ink-2">관리자</span>
          </span>
        </p>
        <nav aria-label="관리자 메뉴" className="-mx-4 lg:mx-0 lg:self-stretch">
          <ul className="no-scrollbar flex gap-1 overflow-x-auto px-4 lg:h-full lg:px-0">
            {LINKS.map(({ href, label }) => {
              const exact = pathname === href;
              // 하위 화면(예: 메뉴 상세)에서는 '현재 페이지'가 아니라 '현재 구역'으로 알린다.
              // 홈은 모든 관리자 주소의 앞부분이므로 주소가 정확히 같을 때만 활성이다.
              const active = exact || (href !== '/admin' && pathname.startsWith(`${href}/`));
              return (
                <li key={href} className="flex shrink-0">
                  <Link
                    href={href}
                    aria-current={exact ? 'page' : active ? 'true' : undefined}
                    className={`relative flex min-h-11 items-center rounded-control px-3 text-label whitespace-nowrap transition-colors focus-visible:-outline-offset-2 after:absolute after:inset-x-3 after:bottom-0 after:h-[2.5px] after:rounded-full after:content-[''] ${
                      active ? 'font-bold text-ink after:bg-coral-ink' : 'font-medium text-ink-3 hover:text-ink'
                    }`}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
