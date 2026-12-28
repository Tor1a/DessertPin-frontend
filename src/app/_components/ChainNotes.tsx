import { monthDay } from "@/lib/publicFormat";
import type { ChainNote } from "@/lib/types";

export default function ChainNotes({ notes }: { notes: ChainNote[] }) {
  return (
    <>
      {notes.map((note) => (
        <p key={`${note.brandName}/${note.sourceUrl}`}>
          {note.brandName}에서도 판매 중 ({monthDay(note.checkedOn)} 확인,{" "}
          <a href={note.sourceUrl} rel="noopener noreferrer nofollow" target="_blank">
            출처
          </a>
          )
        </p>
      ))}
    </>
  );
}
