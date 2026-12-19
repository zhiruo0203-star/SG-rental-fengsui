import type { NoteItem } from "@/lib/types";

export function NoteTags({ pros, cons }: { pros: NoteItem[]; cons: NoteItem[] }) {
  if (pros.length === 0 && cons.length === 0) return null;
  return (
    <div className="note-tags">
      {pros.map((item) => (
        <span key={`p-${item.id}`} className="note-tag pro">+ {item.text}</span>
      ))}
      {cons.map((item) => (
        <span key={`c-${item.id}`} className="note-tag con">− {item.text}</span>
      ))}
    </div>
  );
}
