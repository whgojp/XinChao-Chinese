import { ConfusingSoundFilter } from "../../types/pronunciation";

const filterTabs: Array<{ id: ConfusingSoundFilter; label: string }> = [
  { id: "all", label: "全部" },
  { id: "aspiration", label: "送气音" },
  { id: "retroflex", label: "卷舌音" },
  { id: "alveolar", label: "平舌音" },
  { id: "palatal", label: "舌面音" },
  { id: "nasal", label: "鼻音" },
  { id: "u-umlaut", label: "ü 音" },
  { id: "difficult", label: "我的易错" },
];

export function ConfusingSoundFilterTabs({ activeFilter, onChange }: { activeFilter: ConfusingSoundFilter; onChange: (filter: ConfusingSoundFilter) => void }) {
  return (
    <div className="confusing-filter-tabs" aria-label="易混音筛选">
      {filterTabs.map((tab) => (
        <button key={tab.id} className={activeFilter === tab.id ? "active" : ""} type="button" onClick={() => onChange(tab.id)}>
          {tab.label}
        </button>
      ))}
    </div>
  );
}
