import { ConfusingSoundGroup } from "../../types/pronunciation";
import { LearningStatus } from "../../types/learning";

const statusLabels: Record<LearningStatus, string> = {
  new: "未学",
  learning: "学习中",
  mastered: "已掌握",
  difficult: "易错",
};

const priorityLabels = {
  P0: "高频优先",
  P1: "常见掌握",
  P2: "后续学习",
  P3: "可先跳过",
};

export function ConfusingSoundCard({ group, status, selected, onSelect }: { group: ConfusingSoundGroup; status: LearningStatus; selected: boolean; onSelect: () => void }) {
  return (
    <button className={selected ? "confusing-card active" : "confusing-card"} type="button" onClick={onSelect}>
      <div className="confusing-card-head">
        <strong>{group.title}</strong>
        <span className={`confusing-status ${status}`}>{statusLabels[status]}</span>
      </div>
      <div className="confusing-card-meta">
        <span>{group.categoryLabel}</span>
        <span className={group.priority === "P0" ? "priority-hot" : ""}>{group.priority} {priorityLabels[group.priority]}</span>
      </div>
      <p>{group.summary}</p>
      <small>{group.minimalPairs.length} 组练习</small>
    </button>
  );
}
