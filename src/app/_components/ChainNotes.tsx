import { chainNoteLine } from "@/lib/chainNotes";
import { safeOrderUrl } from "@/lib/purchaseGuide";
import type { ChainNote } from "@/lib/types";

export default function ChainNotes({ notes }: { notes: ChainNote[] }) {
  if (notes.length === 0) {
    return null;
  }
  return (
    <div className="mt-6 space-y-1 rounded-card bg-sunken px-4 py-3 text-caption text-ink-2">
      {notes.map((note) => (
        <p key={`${note.brandName}/${note.sourceUrl}`} className="[overflow-wrap:anywhere]">
          {chainNoteLine(note)}
          {safeOrderUrl(note.sourceUrl) && (
            <>
              {" · "}
              <a
                href={note.sourceUrl}
                rel="noopener noreferrer nofollow"
                target="_blank"
                className="rounded-sm font-semibold text-ink underline decoration-line-strong underline-offset-2 hover:decoration-ink"
              >
                출처
              </a>
            </>
          )}
        </p>
      ))}
      <p className="pt-1">편의점·체인은 매장마다 재고가 달라요. 방문 전에 확인해 주세요.</p>
    </div>
  );
}
