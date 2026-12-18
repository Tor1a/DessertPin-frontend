import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fetchPublicMenu } from "@/lib/spring";

export const revalidate = 1800;

// 빌드 때는 아무것도 만들지 않고 첫 요청 때 생성한다. 빌드 때 없던 slug도 허용(dynamicParams 기본값 true).
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const menu = await fetchPublicMenu(slug);
  return { title: menu ? menu.name : "디저트핀" };
}

export default async function MenuPage({ params }: Props) {
  const { slug } = await params;
  const menu = await fetchPublicMenu(slug);
  if (!menu) {
    notFound();
  }
  return (
    <main>
      <h1>{menu.name}</h1>
      <p>
        {menu.status === "ARCHIVED"
          ? "현재 확인된 판매처 없음"
          : "아직 판매처를 확인하지 못했어요"}
      </p>
    </main>
  );
}
