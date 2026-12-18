import Link from "next/link";
import { loadHomeMenus } from "@/lib/homeMenus";

export const revalidate = 900;

export default async function Home() {
  const menus = await loadHomeMenus();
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
