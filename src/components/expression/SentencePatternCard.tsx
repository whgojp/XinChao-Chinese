import { SentencePattern } from "../../types/expression";
import { LearningStatus } from "../../types/learning";

export function SentencePatternCard({
  pattern,
  active,
  status,
  statusLabel,
  onSelect,
}: {
  pattern: SentencePattern;
  active: boolean;
  status: LearningStatus;
  statusLabel: string;
  onSelect: () => void;
}) {
  return (
    <button className={active ? "learning-card active" : "learning-card"} type="button" onClick={onSelect}>
      <span>{pattern.title}</span>
      <strong>{pattern.pattern}</strong>
      <p>{pattern.function}</p>
      <small className={`status-pill ${status === "difficult" ? "hard" : status}`}>{statusLabel}</small>
    </button>
  );
}
