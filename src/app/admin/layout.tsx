import type { Metadata } from 'next';
import AdminNav from './AdminNav';

export const metadata: Metadata = {
  title: '디저트핀 관리자',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
  return (
    <>
      <AdminNav />
      {children}
    </>
  );
}
