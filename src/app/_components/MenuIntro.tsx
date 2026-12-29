import type { ReactNode } from "react";
import type { PublicMenuDetail } from "@/lib/types";

// 메뉴 페이지의 사진·소개·재료·식감. 제목 묶음(children)을 받아 사진 옆(lg 미만은 아래)에 함께 놓는다.
// 판매처가 빨리 나오도록 휴대폰에서는 사진을 낮게, 재료·식감은 작은 글씨로 짧게 둔다.
export default function MenuIntro({ menu, children }: { menu: PublicMenuDetail; children: ReactNode }) {
  const { photo, description } = menu;
  const tags = [
    { label: "재료", items: menu.ingredients },
    { label: "식감", items: menu.textures },
  ].filter((tag) => tag.items.length > 0);
  if (!photo && !description && tags.length === 0) {
    return children;
  }
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-8">
      {photo && (
        <figure className="lg:w-[400px] lg:shrink-0">
          {/* 비율을 미리 잡아 사진이 늦게 와도 아래 내용이 밀리지 않게 한다 */}
          <div className="aspect-[2/1] max-h-[200px] w-full overflow-hidden rounded-card bg-sunken sm:aspect-video sm:max-h-none lg:aspect-[4/3]">
            {/* 운영자가 올린 파일을 그대로 쓰기로 해 next/image 최적화를 거치지 않는다 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt={menu.name} loading="eager" className="h-full w-full object-cover" />
          </div>
          <figcaption className="mt-1.5 text-micro text-ink-3 [overflow-wrap:anywhere]">사진: {photo.credit}</figcaption>
        </figure>
      )}
      <div className="min-w-0 flex-1">
        {children}
        {description && <p className="mt-3 text-body text-ink [overflow-wrap:anywhere]">{description}</p>}
        {tags.length > 0 && (
          <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-0.5 text-caption">
            {tags.map((tag) => (
              <div key={tag.label} className="flex min-w-0 items-baseline gap-1.5">
                <dt className="shrink-0 font-semibold text-ink-3">{tag.label}</dt>
                <dd className="min-w-0 text-ink-2 [overflow-wrap:anywhere]">{tag.items.join(" · ")}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}
