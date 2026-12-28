import Link from "next/link";
import HeaderSearchSlot from "@/app/_components/HeaderSearchSlot";
import SearchForm from "@/app/_components/SearchForm";
import { PinIcon } from "@/app/explore/_components/icons";

export default function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex min-h-16 max-w-[1280px] items-center gap-3 px-4 py-2.5 lg:gap-6 lg:px-8">
        <Link href="/" className="flex min-h-11 shrink-0 items-center gap-2 rounded-control" aria-label="디저트핀 홈">
          <span className="grid size-8 place-items-center rounded-[10px] bg-coral text-white">
            <PinIcon size={18} strokeWidth={2.2} />
          </span>
          <span className="text-title font-extrabold tracking-[-0.04em] text-ink">
            디저트핀
          </span>
        </Link>
        <HeaderSearchSlot>
          <div className="ml-auto w-full max-w-md min-w-0">
            <SearchForm size="compact" />
          </div>
        </HeaderSearchSlot>
      </div>
    </header>
  );
}
