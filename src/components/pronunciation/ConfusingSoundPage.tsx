import { useEffect, useMemo, useState } from "react";
import { confusingSoundGroups } from "../../data/confusingSounds";
import { LearningStatus } from "../../types/learning";
import { ConfusingSoundFilter, MinimalPair } from "../../types/pronunciation";
import { ConfusingSoundCard } from "./ConfusingSoundCard";
import { ConfusingSoundDetail } from "./ConfusingSoundDetail";
import { ConfusingSoundFilterTabs } from "./ConfusingSoundFilterTabs";

type LearningStoreLike = Record<string, { status: LearningStatus }>;

function statusKey(id: string) {
  return `confusing:${id}`;
}

function statusFor(store: LearningStoreLike, id: string, fallback: LearningStatus) {
  return store[statusKey(id)]?.status || fallback;
}

export function ConfusingSoundPage({
  learningStore,
  onSetStatus,
  onPlayPair,
}: {
  learningStore: LearningStoreLike;
  onSetStatus: (key: string, status: LearningStatus) => void;
  onPlayPair?: (pair: MinimalPair) => void;
}) {
  const [filter, setFilter] = useState<ConfusingSoundFilter>("all");
  const [selectedId, setSelectedId] = useState(confusingSoundGroups[0]?.id || "");
  const filteredGroups = useMemo(
    () =>
      confusingSoundGroups.filter((group) => {
        const status = statusFor(learningStore, group.id, group.status);
        if (filter === "all") return true;
        if (filter === "difficult") return status === "difficult";
        return group.category === filter;
      }),
    [filter, learningStore],
  );
  const selectedGroup = filteredGroups.find((group) => group.id === selectedId) || filteredGroups[0] || confusingSoundGroups[0];
  const masteredCount = confusingSoundGroups.filter((group) => statusFor(learningStore, group.id, group.status) === "mastered").length;
  const difficultCount = confusingSoundGroups.filter((group) => statusFor(learningStore, group.id, group.status) === "difficult").length;

  useEffect(() => {
    if (selectedGroup && selectedGroup.id !== selectedId) setSelectedId(selectedGroup.id);
  }, [selectedGroup, selectedId]);

  return (
    <section className="learning-page confusing-workbench">
      <div className="module-header confusing-header">
        <div>
          <span className="panel-kicker">XinChao Chinese</span>
          <h2>易混音训练</h2>
          <p>通过听辨、跟读和最小对立音练习，掌握容易混淆的中文发音。</p>
        </div>
        <div className="confusing-stats" aria-label="易混音训练统计">
          <div><span>训练组</span><strong>{confusingSoundGroups.length}</strong></div>
          <div><span>已掌握</span><strong>{masteredCount}</strong></div>
          <div><span>易错</span><strong>{difficultCount}</strong></div>
        </div>
      </div>

      <ConfusingSoundFilterTabs activeFilter={filter} onChange={setFilter} />

      <div className="confusing-layout">
        <div className="confusing-card-list">
          {filteredGroups.length ? (
            filteredGroups.map((group) => {
              const status = statusFor(learningStore, group.id, group.status);
              return (
                <ConfusingSoundCard
                  key={group.id}
                  group={group}
                  status={status}
                  selected={selectedGroup?.id === group.id}
                  onSelect={() => setSelectedId(group.id)}
                />
              );
            })
          ) : (
            <div className="confusing-empty">
              <strong>暂无易错项</strong>
              <p>把训练组标记为易错后，会出现在这里。</p>
            </div>
          )}
        </div>

        {selectedGroup && (
          <ConfusingSoundDetail
            group={selectedGroup}
            status={statusFor(learningStore, selectedGroup.id, selectedGroup.status)}
            onSetStatus={(status) => onSetStatus(statusKey(selectedGroup.id), status)}
            onPlayPair={onPlayPair}
          />
        )}
      </div>
    </section>
  );
}
