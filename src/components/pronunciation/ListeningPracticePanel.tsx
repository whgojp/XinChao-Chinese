import { Play, Shuffle, Volume2 } from "lucide-react";
import { useMemo, useState } from "react";
import { MinimalPair } from "../../types/pronunciation";

type Choice = "left" | "right" | "middle";

export function ListeningPracticePanel({ pairs }: { pairs: MinimalPair[] }) {
  const [activePairIndex, setActivePairIndex] = useState(0);
  const [playing, setPlaying] = useState<Choice | "random" | null>(null);
  const [choice, setChoice] = useState<Choice | null>(null);
  const activePair = pairs[activePairIndex] || pairs[0];
  const choices = useMemo(
    () =>
      [
        { id: "left" as const, label: activePair?.left },
        activePair?.middle ? { id: "middle" as const, label: activePair.middle } : null,
        { id: "right" as const, label: activePair?.right },
      ].filter(Boolean) as Array<{ id: Choice; label: string }>,
    [activePair],
  );

  function randomPlay() {
    const nextIndex = Math.floor(Math.random() * Math.max(1, pairs.length));
    const available = choices.map((item) => item.id);
    setActivePairIndex(nextIndex);
    setChoice(null);
    setPlaying(available[Math.floor(Math.random() * available.length)] || "left");
  }

  if (!activePair) return null;

  return (
    <section className="training-panel">
      <div className="training-panel-head">
        <strong>听辨练习</strong>
        <span>{activePairIndex + 1} / {pairs.length}</span>
      </div>
      <div className="listening-actions">
        <button className={playing === "left" ? "active" : ""} type="button" onClick={() => setPlaying("left")}><Volume2 size={15} />播放左侧音</button>
        <button className={playing === "right" ? "active" : ""} type="button" onClick={() => setPlaying("right")}><Volume2 size={15} />播放右侧音</button>
        <button className={playing === "random" ? "active" : ""} type="button" onClick={randomPlay}><Shuffle size={15} />随机播放</button>
      </div>
      <div className="choice-row">
        {choices.map((item) => (
          <button key={item.id} className={choice === item.id ? "selected" : ""} type="button" onClick={() => setChoice(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <p>{choice ? `已选择：${choices.find((item) => item.id === choice)?.label}` : "先播放，再选择你听到的音。"}</p>
      <button className="next-drill-button" type="button" onClick={() => { setActivePairIndex((current) => (current + 1) % pairs.length); setChoice(null); setPlaying(null); }}>
        <Play size={15} />下一组
      </button>
    </section>
  );
}
