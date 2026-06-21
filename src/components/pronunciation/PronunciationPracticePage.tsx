import { useMemo, useState } from "react";
import { confusingSoundGroups } from "../../data/confusingSounds";
import { soundChangeRules } from "../../data/soundChangeRules";
import { LearningRecord, LearningStatus } from "../../types/learning";
import { MinimalPair, PronunciationLang, PronunciationPracticeTab } from "../../types/pronunciation";
import { PronunciationPracticeTabs } from "./PronunciationPracticeTabs";
import { SimilarSoundDetail } from "./SimilarSoundDetail";
import { SimilarSoundList } from "./SimilarSoundList";
import { SoundChangeRuleDetail } from "./SoundChangeRuleDetail";
import { SoundChangeRuleList } from "./SoundChangeRuleList";
import { MistakePracticeList } from "./MistakePracticeList";

type LearningStore = Record<string, LearningRecord>;

function itemStatusKey(kind: "confusing" | "sound-change", id: string) {
  return `${kind}:${id}`;
}

function statusFor(store: LearningStore, key: string, fallback: LearningStatus) {
  return store[key]?.status || fallback;
}

export function PronunciationPracticePage({ lang, learningStore, onSetStatus, onPlayPair }: { lang: PronunciationLang; learningStore: LearningStore; onSetStatus: (key: string, status: LearningStatus) => void; onPlayPair?: (pair: MinimalPair) => void }) {
  const [activeTab, setActiveTab] = useState<PronunciationPracticeTab>("similar-sounds");
  const [selectedSimilarId, setSelectedSimilarId] = useState(confusingSoundGroups[0]?.id || "");
  const [selectedRuleId, setSelectedRuleId] = useState(soundChangeRules[0]?.id || "");

  const similarStatus = (id: string, fallback: LearningStatus) => statusFor(learningStore, itemStatusKey("confusing", id), fallback);
  const ruleStatus = (id: string, fallback: LearningStatus) => statusFor(learningStore, itemStatusKey("sound-change", id), fallback);

  const selectedSimilar = confusingSoundGroups.find((group) => group.id === selectedSimilarId) || confusingSoundGroups[0];
  const selectedRule = soundChangeRules.find((rule) => rule.id === selectedRuleId) || soundChangeRules[0];
  const mistakeItems = useMemo(
    () => [
      ...confusingSoundGroups
        .map((item) => ({ kind: "similar" as const, item, status: similarStatus(item.id, item.status) }))
        .filter((entry) => entry.status === "difficult"),
      ...soundChangeRules
        .map((item) => ({ kind: "sound-change" as const, item, status: ruleStatus(item.id, item.status) }))
        .filter((entry) => entry.status === "difficult"),
    ],
    [learningStore],
  );

  return (
    <section className="learning-page confusing-workbench pronunciation-practice-page">
      <PronunciationPracticeTabs lang={lang} activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === "similar-sounds" && selectedSimilar && (
        <div className="confusing-layout">
          <SimilarSoundList groups={confusingSoundGroups} lang={lang} selectedId={selectedSimilar.id} statusFor={similarStatus} onSelect={setSelectedSimilarId} />
          <SimilarSoundDetail
            group={selectedSimilar}
            lang={lang}
            status={similarStatus(selectedSimilar.id, selectedSimilar.status)}
            onSetStatus={(status) => onSetStatus(itemStatusKey("confusing", selectedSimilar.id), status)}
            onPlayPair={onPlayPair}
          />
        </div>
      )}

      {activeTab === "tone-sandhi" && selectedRule && (
        <div className="confusing-layout">
          <SoundChangeRuleList rules={soundChangeRules} lang={lang} selectedId={selectedRule.id} statusFor={ruleStatus} onSelect={setSelectedRuleId} />
          <SoundChangeRuleDetail
            rule={selectedRule}
            lang={lang}
            status={ruleStatus(selectedRule.id, selectedRule.status)}
            onSetStatus={(status) => onSetStatus(itemStatusKey("sound-change", selectedRule.id), status)}
          />
        </div>
      )}

      {activeTab === "mistakes" && (
        <div className="confusing-layout mistakes-layout">
          <MistakePracticeList
            items={mistakeItems}
            lang={lang}
            onOpen={(entry) => {
              if (entry.kind === "similar") {
                setSelectedSimilarId(entry.item.id);
                setActiveTab("similar-sounds");
                return;
              }
              setSelectedRuleId(entry.item.id);
              setActiveTab("tone-sandhi");
            }}
          />
          {selectedSimilar && (
            <SimilarSoundDetail
              group={selectedSimilar}
              lang={lang}
              status={similarStatus(selectedSimilar.id, selectedSimilar.status)}
              onSetStatus={(status) => onSetStatus(itemStatusKey("confusing", selectedSimilar.id), status)}
              onPlayPair={onPlayPair}
            />
          )}
        </div>
      )}
    </section>
  );
}
