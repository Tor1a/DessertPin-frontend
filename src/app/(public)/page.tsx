import EmptyNote from "@/app/_components/EmptyNote";
import HomeNews from "@/app/_components/HomeNews";
import MyAreaBar from "@/app/_components/MyAreaBar";
import SearchForm from "@/app/_components/SearchForm";
import TrendingDesserts from "@/app/_components/TrendingDesserts";
import { loadAreas, loadHome } from "@/lib/homeMenus";

export const revalidate = 900;

const SECTION_TITLE = "text-title font-bold text-ink";

export default async function Home() {
  const [home, areas] = await Promise.all([loadHome(), loadAreas()]);
  return (
    <main className="w-full flex-1">
      <div className="border-b border-line bg-gradient-to-b from-coral-soft/60 to-cream">
        <div className="mx-auto max-w-[1280px] px-4 pt-10 pb-10 lg:px-8 lg:pt-16 lg:pb-14">
          <h1 className="text-display font-extrabold text-ink lg:text-[2.75rem] lg:leading-[1.15]">요즘 뜨는 디저트</h1>
          <div className="mt-5 max-w-2xl lg:mt-7">
            <SearchForm />
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[1280px] space-y-12 px-4 pt-8 pb-16 lg:space-y-14 lg:px-8 lg:pt-12">
        <section aria-labelledby="home-trending">
          <h2 id="home-trending" className={SECTION_TITLE}>
            지금 유행 중
          </h2>
          <div className="mt-4">
            {home.trending.length > 0 ? (
              <TrendingDesserts menus={home.trending} />
            ) : (
              <EmptyNote title="아직 유행 중인 디저트가 없어요" />
            )}
          </div>
        </section>
        {/* 상권은 유행 디저트를 내 동네로 좁혀 보는 보조 수단이다 */}
        <div>
          <HomeNews arrivals={home.arrivals} hasAreas={areas.length > 0} fallback={null} />
          <MyAreaBar areas={areas} />
        </div>
      </div>
    </main>
  );
}
