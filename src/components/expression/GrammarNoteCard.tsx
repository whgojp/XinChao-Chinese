import { GrammarNote } from "../../types/expression";
import { LearningStatus } from "../../types/learning";

export function GrammarNoteCard({
  note,
  active,
  status,
  statusLabel,
  onSelect,
}: {
  note: GrammarNote;
  active: boolean;
  status: LearningStatus;
  statusLabel: string;
  onSelect: () => void;
}) {
  return (
    <button className={active ? "learning-card active" : "learning-card"} type="button" onClick={onSelect}>
      <span>{note.title}</span>
      <strong>{note.structure}</strong>
      <p>{note.explanation}</p>
      <small className={`status-pill ${status === "difficult" ? "hard" : status}`}>{statusLabel}</small>
    </button>
  );
}
