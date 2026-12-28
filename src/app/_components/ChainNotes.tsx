import { monthDay } from "@/lib/publicFormat";
import type { ChainNote } from "@/lib/types";

export default function ChainNotes({ notes }: { notes: ChainNote[] }) {
  if (notes.length === 0) {
    return null;
  }
  return (
    <div className="mt-6 space-y-1 rounded-card bg-sunken px-4 py-3 text-caption text-ink-2">
      {notes.map((note) => (
        <p key={`${note.brandName}/${note.sourceUrl}`}>
          {note.brandName}에서도 판매 중 (<span className="tabular-nums">{monthDay(note.checkedOn)}</span> 확인,{" "}
          <a
            href={note.sourceUrl}
            rel="noopener noreferrer nofollow"
            target="_blank"
            className="rounded-sm font-semibold text-ink underline decoration-line-strong underline-offset-2 hover:decoration-ink"
          >
            출처
          </a>
          )
        </p>
      ))}
    </div>
  );
}
