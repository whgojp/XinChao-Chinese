import { LearningStatus } from "../../types/learning";
import { localizedText, PronunciationLang, SoundChangeRule } from "../../types/pronunciation";
import { pronunciationStatusLabels } from "../../i18n/pronunciation";

export function SoundChangeRuleCard({ rule, lang, status, selected, onSelect }: { rule: SoundChangeRule; lang: PronunciationLang; status: LearningStatus; selected: boolean; onSelect: () => void }) {
  const mainExample = rule.examples[0];

  return (
    <button className={selected ? "confusing-card active" : "confusing-card"} type="button" onClick={onSelect}>
      <div className="confusing-card-head">
        <strong>{localizedText(rule.title, lang)}</strong>
        <span className={`confusing-status ${status}`}>{pronunciationStatusLabels[lang][status]}</span>
      </div>
      <div className="confusing-card-meta">
        <span>{localizedText(rule.categoryLabel, lang)}</span>
        <span className={rule.priority === "P0" ? "priority-hot" : ""}>{rule.priority}</span>
      </div>
      <p>{mainExample ? `${mainExample.writtenPinyin} → ${mainExample.spokenPinyin}` : localizedText(rule.summary, lang)}</p>
      <small>{localizedText(rule.summary, lang)}</small>
    </button>
  );
}
