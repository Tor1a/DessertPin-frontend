import type { Metadata, Viewport } from "next";
import "./explore.css";

export const metadata: Metadata = {
  title: "디저트핀 · 지금 뜨는 디저트 매장 찾기",
  description: "두바이 초콜릿, 수건 케이크, 소금빵… SNS에서 뜨는 디저트를 파는 매장을 지도에서 찾고 웨이팅·품절 여부를 확인하세요.",
};

export const viewport: Viewport = {
  themeColor: "#faf8f5",
};

export default function ExploreLayout({ children }: LayoutProps<"/explore">) {
  return children;
}
