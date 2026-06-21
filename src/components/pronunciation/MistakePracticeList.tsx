import { ArrowRight } from "lucide-react";
import { LearningStatus } from "../../types/learning";
import { ConfusingSoundGroup, localizedText, PronunciationLang, SoundChangeRule } from "../../types/pronunciation";
import { pronunciationMessages } from "../../i18n/pronunciation";

type MistakeItem =
  | { kind: "similar"; item: ConfusingSoundGroup; status: LearningStatus }
  | { kind: "sound-change"; item: SoundChangeRule; status: LearningStatus };

export function MistakePracticeList({ items, lang, onOpen }: { items: MistakeItem[]; lang: PronunciationLang; onOpen: (item: MistakeItem) => void }) {
  const t = pronunciationMessages[lang];

  if (items.length === 0) {
    return (
      <div className="confusing-empty">
        <strong>{t.mistakes}</strong>
        <p>{t.noMistakes}</p>
      </div>
    );
  }

  return (
    <div className="mistake-practice-list">
      {items.map((entry) => {
        const title = entry.kind === "similar" ? entry.item.title : localizedText(entry.item.title, lang);
        const category = localizedText(entry.item.categoryLabel, lang);
        const summary = entry.kind === "similar" ? localizedText(entry.item.coreDifference, lang) : localizedText(entry.item.rule, lang);

        return (
          <button key={`${entry.kind}-${entry.item.id}`} className="mistake-practice-card" type="button" onClick={() => onOpen(entry)}>
            <div>
              <span className="practice-type-pill">{entry.kind === "similar" ? t.similarSoundType : t.soundChangeType}</span>
              <strong>{title}</strong>
              <small>{category}</small>
              <p>{summary}</p>
            </div>
            <span className="open-detail-label">{t.openDetail}<ArrowRight size={15} /></span>
          </button>
        );
      })}
    </div>
  );
}
