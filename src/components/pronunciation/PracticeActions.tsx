import { AlertTriangle, CheckCircle2, RotateCcw } from "lucide-react";
import { LearningStatus } from "../../types/learning";
import { PronunciationLang } from "../../types/pronunciation";
import { pronunciationMessages } from "../../i18n/pronunciation";

export function PracticeActions({ lang, onSetStatus }: { lang: PronunciationLang; onSetStatus: (status: LearningStatus) => void }) {
  const t = pronunciationMessages[lang];

  return (
    <div className="confusing-actions">
      <button type="button" onClick={() => onSetStatus("mastered")}>
        <CheckCircle2 size={16} />{t.markMastered}
      </button>
      <button type="button" onClick={() => onSetStatus("difficult")}>
        <AlertTriangle size={16} />{t.markDifficult}
      </button>
      <button type="button" onClick={() => onSetStatus("learning")}>
        <RotateCcw size={16} />{t.resumeLearning}
      </button>
    </div>
  );
}
