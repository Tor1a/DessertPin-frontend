import Link from "next/link";
import { fetchPublicMenus } from "@/lib/spring";
import type { PublicMenu } from "@/lib/types";

export const revalidate = 900;

async function loadMenus(): Promise<PublicMenu[]> {
  try {
    return await fetchPublicMenus();
  } catch (e) {
    // 빌드 단계에서만 Spring에 닿지 못해도 빈 목록으로 빌드한다. 실행 중의 실패는 그대로 올린다.
    if (process.env.NEXT_PHASE === "phase-production-build") {
      return [];
    }
    throw e;
  }
}

export default async function Home() {
  const menus = await loadMenus();
  return (
    <main>
      <h1>요즘 뜨는 디저트</h1>
      {menus.length === 0 ? (
        <p>아직 등록된 디저트가 없어요</p>
      ) : (
        <ul>
          {menus.map((menu) => (
            <li key={menu.slug}>
              <Link href={`/menus/${menu.slug}`}>{menu.name}</Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
