import { LearningStatus } from "../../types/learning";
import { ConfusingSoundGroup, PronunciationLang } from "../../types/pronunciation";
import { SimilarSoundCard } from "./SimilarSoundCard";

export function SimilarSoundList({ groups, lang, selectedId, statusFor, onSelect }: { groups: ConfusingSoundGroup[]; lang: PronunciationLang; selectedId: string; statusFor: (id: string, fallback: LearningStatus) => LearningStatus; onSelect: (id: string) => void }) {
  return (
    <div className="confusing-card-list">
      {groups.map((group) => (
        <SimilarSoundCard
          key={group.id}
          group={group}
          lang={lang}
          status={statusFor(group.id, group.status)}
          selected={group.id === selectedId}
          onSelect={() => onSelect(group.id)}
        />
      ))}
    </div>
  );
}
