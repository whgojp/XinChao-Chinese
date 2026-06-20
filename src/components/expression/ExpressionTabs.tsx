export type ExpressionTab = "patterns" | "grammar" | "lessons";

const tabs: Array<{ id: ExpressionTab; label: string }> = [
  { id: "patterns", label: "句型模板" },
  { id: "grammar", label: "语法点" },
  { id: "lessons", label: "场景课文" },
];

export function ExpressionTabs({ activeTab, onChange }: { activeTab: ExpressionTab; onChange: (tab: ExpressionTab) => void }) {
  return (
    <div className="category-row expression-tabs" aria-label="表达分支">
      {tabs.map((tab) => (
        <button key={tab.id} className={activeTab === tab.id ? "active" : ""} type="button" onClick={() => onChange(tab.id)}>
          {tab.label}
        </button>
      ))}
    </div>
  );
}
