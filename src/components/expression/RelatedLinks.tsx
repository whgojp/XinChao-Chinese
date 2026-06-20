type RelatedLinkItem = {
  id: string;
  title: string;
  meta?: string;
};

export function RelatedLinks({
  title,
  items,
  onSelect,
}: {
  title: string;
  items: RelatedLinkItem[];
  onSelect: (id: string) => void;
}) {
  return (
    <div className="expression-related">
      <span className="panel-kicker">{title}</span>
      <div className="practice-list">
        {items.length ? (
          items.map((item) => (
            <button key={item.id} type="button" onClick={() => onSelect(item.id)}>
              {item.title}{item.meta ? ` · ${item.meta}` : ""}
            </button>
          ))
        ) : (
          <button type="button" disabled>暂无关联</button>
        )}
      </div>
    </div>
  );
}
