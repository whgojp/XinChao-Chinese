import { PronunciationLang } from "../../types/pronunciation";
import { pronunciationMessages } from "../../i18n/pronunciation";

export function PracticeSummaryStats({ lang, total, mastered, difficult }: { lang: PronunciationLang; total: number; mastered: number; difficult: number }) {
  const t = pronunciationMessages[lang];

  return (
    <div className="confusing-stats" aria-label={t.practiceItems}>
      <div><span>{t.practiceItems}</span><strong>{total}</strong></div>
      <div><span>{t.mastered}</span><strong>{mastered}</strong></div>
      <div><span>{t.difficult}</span><strong>{difficult}</strong></div>
    </div>
  );
}
