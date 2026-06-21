import { LearningStatus } from "../../types/learning";
import { PronunciationLang, SoundChangeRule } from "../../types/pronunciation";
import { SoundChangeRuleCard } from "./SoundChangeRuleCard";

export function SoundChangeRuleList({ rules, lang, selectedId, statusFor, onSelect }: { rules: SoundChangeRule[]; lang: PronunciationLang; selectedId: string; statusFor: (id: string, fallback: LearningStatus) => LearningStatus; onSelect: (id: string) => void }) {
  return (
    <div className="confusing-card-list">
      {rules.map((rule) => (
        <SoundChangeRuleCard
          key={rule.id}
          rule={rule}
          lang={lang}
          status={statusFor(rule.id, rule.status)}
          selected={rule.id === selectedId}
          onSelect={() => onSelect(rule.id)}
        />
      ))}
    </div>
  );
}
