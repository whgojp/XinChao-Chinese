export type ExpressionTab = "patterns" | "grammar" | "lessons";
export type ExpressionLang = "zh" | "en" | "vi";

const tabs: Array<{ id: ExpressionTab; label: Record<ExpressionLang, string> }> = [
  { id: "patterns", label: { zh: "句型模板", en: "Sentence Patterns", vi: "Mẫu câu" } },
  { id: "grammar", label: { zh: "语法点", en: "Grammar Points", vi: "Ngữ pháp" } },
  { id: "lessons", label: { zh: "场景课文", en: "Scenario Lessons", vi: "Bài ngữ cảnh" } },
];

export function ExpressionTabs({ lang, activeTab, onChange }: { lang: ExpressionLang; activeTab: ExpressionTab; onChange: (tab: ExpressionTab) => void }) {
  return (
    <div className="category-row expression-tabs" aria-label="表达分支">
      {tabs.map((tab) => (
        <button key={tab.id} className={activeTab === tab.id ? "active" : ""} type="button" onClick={() => onChange(tab.id)}>
          {tab.label[lang]}
        </button>
      ))}
    </div>
  );
}
