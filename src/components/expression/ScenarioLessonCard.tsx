import { ScenarioLesson } from "../../types/expression";
import { LearningStatus } from "../../types/learning";

export function ScenarioLessonCard({
  lesson,
  active,
  status,
  statusLabel,
  onSelect,
}: {
  lesson: ScenarioLesson;
  active: boolean;
  status: LearningStatus;
  statusLabel: string;
  onSelect: () => void;
}) {
  return (
    <button className={active ? "learning-card active" : "learning-card"} type="button" onClick={onSelect}>
      <span>{lesson.title}</span>
      <strong>{lesson.scenario}</strong>
      <p>{lesson.goal}</p>
      <small className={`status-pill ${status === "difficult" ? "hard" : status}`}>{statusLabel}</small>
    </button>
  );
}
