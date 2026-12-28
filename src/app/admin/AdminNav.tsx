'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function AdminNav() {
  const pathname = usePathname();
  if (pathname === '/admin/login') return null;
  return (
    <nav aria-label="관리자 메뉴">
      <Link href="/admin/menus">메뉴</Link> <Link href="/admin/discoveries">새 후보</Link>{' '}
      <Link href="/admin/stores">매장</Link> <Link href="/admin/survey">조사</Link>{' '}
      <Link href="/admin/searches">검색어</Link>
    </nav>
  );
}
