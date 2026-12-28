import type { Viewport } from "next";
import PublicHeader from "@/app/_components/PublicHeader";
import UsageNotice from "@/app/_components/UsageNotice";
import "./public.css";

export const viewport: Viewport = {
  themeColor: "#faf8f5",
};

// 공개 화면(홈·검색·메뉴·상권 × 메뉴)에만 디자인 시스템을 입힌다. 관리자 화면은 이 그룹 밖에 있다.
export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="dp-root dp-public flex min-h-dvh w-full flex-1 flex-col">
      <PublicHeader />
      {children}
      <UsageNotice />
    </div>
  );
}
