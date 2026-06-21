import { LearningStatus } from "../../types/learning";
import { ConfusingSoundGroup, localizedText, PronunciationLang } from "../../types/pronunciation";
import { pronunciationMessages, pronunciationStatusLabels } from "../../i18n/pronunciation";

export function SimilarSoundCard({ group, lang, status, selected, onSelect }: { group: ConfusingSoundGroup; lang: PronunciationLang; status: LearningStatus; selected: boolean; onSelect: () => void }) {
  const t = pronunciationMessages[lang];

  return (
    <button className={selected ? "confusing-card active" : "confusing-card"} type="button" onClick={onSelect}>
      <div className="confusing-card-head">
        <strong>{group.title}</strong>
        <span className={`confusing-status ${status}`}>{pronunciationStatusLabels[lang][status]}</span>
      </div>
      <div className="confusing-card-meta">
        <span>{localizedText(group.categoryLabel, lang)}</span>
        <span className={group.priority === "P0" ? "priority-hot" : ""}>{group.priority}</span>
        <span>{group.minimalPairs.length} {t.practiceCount}</span>
      </div>
      <p>{localizedText(group.summary, lang)}</p>
    </button>
  );
}
