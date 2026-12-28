import type { Metadata, Viewport } from 'next';
import AdminNav from './AdminNav';
import './admin.css';

export const metadata: Metadata = {
  title: '디저트핀 관리자',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: '#faf8f5',
};

// 관리자 화면에도 공개 화면과 같은 디자인 시스템을 입힌다(.dp-admin으로 한정).
export default function AdminLayout({ children }: LayoutProps<'/admin'>) {
  return (
    <div className="dp-root dp-admin flex min-h-dvh w-full flex-1 flex-col">
      <AdminNav />
      {children}
    </div>
  );
}
