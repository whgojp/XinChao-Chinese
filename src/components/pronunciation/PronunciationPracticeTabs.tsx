import { pronunciationTabLabels } from "../../i18n/pronunciation";
import { PronunciationLang, PronunciationPracticeTab } from "../../types/pronunciation";

const tabs: PronunciationPracticeTab[] = ["similar-sounds", "tone-sandhi", "mistakes"];

export function PronunciationPracticeTabs({ lang, activeTab, onChange }: { lang: PronunciationLang; activeTab: PronunciationPracticeTab; onChange: (tab: PronunciationPracticeTab) => void }) {
  return (
    <div className="pronunciation-practice-tabs" role="tablist" aria-label={pronunciationTabLabels[lang][activeTab]}>
      {tabs.map((tab) => (
        <button key={tab} className={tab === activeTab ? "active" : ""} type="button" role="tab" aria-selected={tab === activeTab} onClick={() => onChange(tab)}>
          {pronunciationTabLabels[lang][tab]}
        </button>
      ))}
    </div>
  );
}
