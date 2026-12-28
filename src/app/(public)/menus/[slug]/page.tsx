import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AreaChip from "@/app/_components/AreaChips";
import ChainNotes from "@/app/_components/ChainNotes";
import EmptyNote from "@/app/_components/EmptyNote";
import MenuIntro from "@/app/_components/MenuIntro";
import MenuTitle from "@/app/_components/MenuTitle";
import StoreBrowser from "@/app/_components/StoreBrowser";
import TrendEvidence from "@/app/_components/TrendEvidence";
import { emptyStoresText } from "@/lib/publicFormat";
import { recentFirstSeenLabel } from "@/lib/purchaseGuide";
import { fetchMenuPlaces, fetchPublicMenu } from "@/lib/spring";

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
  const [menu, places] = await Promise.all([fetchPublicMenu(slug), fetchMenuPlaces(slug)]);
  if (!menu || !places) {
    notFound();
  }
  // "N일 전"의 기준 시각. 서버 HTML과 하이드레이션이 같은 값을 쓰도록 한 번만 만든다.
  const now = new Date().toISOString();
  const { areas, stores, chainNotes } = places;
  const emptyText = emptyStoresText(menu.status);
  return (
    <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pt-6 pb-16 lg:px-8 lg:pt-10">
      <MenuIntro menu={menu}>
        <MenuTitle menu={menu}>{menu.name}</MenuTitle>
      </MenuIntro>
      <TrendEvidence evidence={menu.evidence} />
      {stores.length > 0 ? (
        <>
          <nav aria-labelledby="menu-areas" className="mt-5">
            <div className="no-scrollbar -mx-4 flex items-center gap-3 overflow-x-auto px-4 py-1 lg:mx-0 lg:px-0">
              <span id="menu-areas" className="shrink-0 text-caption font-semibold text-ink-3">
                상권
              </span>
              <ul className="flex gap-2 lg:flex-wrap">
                <li className="shrink-0">
                  <span
                    aria-current="page"
                    className="inline-flex h-11 items-center rounded-chip bg-ink px-4 text-label font-bold whitespace-nowrap text-white"
                  >
                    전체
                  </span>
                </li>
                {areas.map((area) => (
                  <li key={area.slug} className="shrink-0">
                    <AreaChip
                      area={area}
                      menuSlug={menu.slug}
                      suffix={recentFirstSeenLabel(area.latestFirstSeenOn, now)}
                    />
                  </li>
                ))}
              </ul>
            </div>
          </nav>
          <p className="mt-2 text-caption text-ink-3">
            상권마다 조사 범위가 달라요. 한 매장이 여러 상권에 함께 나올 수 있어요.
          </p>
          <div className="mt-4">
            <StoreBrowser stores={stores} sortKeys={["published", "mine"]} now={now} fallbackCenter={null}>
              <ChainNotes notes={chainNotes} />
            </StoreBrowser>
          </div>
        </>
      ) : (
        <>
          {emptyText && (
            <div className="mt-6 rounded-card border border-line bg-surface shadow-card">
              <EmptyNote title={emptyText} />
            </div>
          )}
          <ChainNotes notes={chainNotes} />
        </>
      )}
    </main>
  );
}
