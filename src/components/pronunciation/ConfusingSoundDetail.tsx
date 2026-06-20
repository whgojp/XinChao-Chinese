import { BookOpen, CheckCircle2, Flag, Target } from "lucide-react";
import { LearningStatus } from "../../types/learning";
import { ConfusingSoundGroup, MinimalPair } from "../../types/pronunciation";
import { ListeningPracticePanel } from "./ListeningPracticePanel";
import { MinimalPairList } from "./MinimalPairList";
import { ShadowingPracticePanel } from "./ShadowingPracticePanel";

const statusLabels: Record<LearningStatus, string> = {
  new: "未学",
  learning: "学习中",
  mastered: "已掌握",
  difficult: "易错",
};

export function ConfusingSoundDetail({
  group,
  status,
  onSetStatus,
  onPlayPair,
}: {
  group: ConfusingSoundGroup;
  status: LearningStatus;
  onSetStatus: (status: LearningStatus) => void;
  onPlayPair?: (pair: MinimalPair) => void;
}) {
  return (
    <aside className="confusing-detail">
      <div className="confusing-detail-title">
        <span className="panel-kicker">易混音训练</span>
        <div>
          <h3>{group.title}</h3>
          <span className={`confusing-status ${status}`}>{statusLabels[status]}</span>
        </div>
      </div>

      <section className="detail-block hero-block">
        <span>{group.categoryLabel}</span>
        <strong>{group.coreDifference}</strong>
      </section>

      <section className="detail-block">
        <h4>发音方法</h4>
        <p>{group.pronunciationMethod}</p>
      </section>

      <section className="detail-block warning-block">
        <h4>常见错误</h4>
        <p>{group.commonMistake}</p>
      </section>

      <section className="detail-block">
        <h4>对比例词 / 最小对立音</h4>
        <MinimalPairList pairs={group.minimalPairs} onPlayPair={onPlayPair} />
      </section>

      <ListeningPracticePanel pairs={group.minimalPairs} />
      <ShadowingPracticePanel />

      <section className="detail-block">
        <h4>练习任务</h4>
        <ul className="task-list">
          {group.practiceTasks.map((task) => <li key={task}>{task}</li>)}
        </ul>
      </section>

      <section className="detail-block">
        <h4>学习操作</h4>
        <div className="confusing-actions">
          <button type="button" onClick={() => onSetStatus("mastered")}><CheckCircle2 size={16} />标记已掌握</button>
          <button type="button" onClick={() => onSetStatus("difficult")}><Flag size={16} />标记易错</button>
          <button type="button" onClick={() => onSetStatus("learning")}><BookOpen size={16} />恢复学习中</button>
        </div>
      </section>

      <button className="primary-action" type="button" onClick={() => onSetStatus(status === "mastered" ? "learning" : "mastered")}>
        <Target size={17} />{status === "mastered" ? "继续练习" : "完成本组训练"}
      </button>
    </aside>
  );
}
