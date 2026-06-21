import { Play, Shuffle, Volume2 } from "lucide-react";
import { useMemo, useState } from "react";
import { pronunciationMessages } from "../../i18n/pronunciation";
import { MinimalPair, PronunciationLang } from "../../types/pronunciation";

type Choice = "left" | "right" | "middle";

export function ListeningPracticePanel({ pairs, lang }: { pairs: MinimalPair[]; lang: PronunciationLang }) {
  const [activePairIndex, setActivePairIndex] = useState(0);
  const [playing, setPlaying] = useState<Choice | "random" | null>(null);
  const [choice, setChoice] = useState<Choice | null>(null);
  const t = pronunciationMessages[lang];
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
        <strong>{t.listeningPractice}</strong>
        <span>{activePairIndex + 1} / {pairs.length}</span>
      </div>
      <div className="listening-actions">
        <button className={playing === "left" ? "active" : ""} type="button" onClick={() => setPlaying("left")}><Volume2 size={15} />{t.playLeft}</button>
        <button className={playing === "right" ? "active" : ""} type="button" onClick={() => setPlaying("right")}><Volume2 size={15} />{t.playRight}</button>
        <button className={playing === "random" ? "active" : ""} type="button" onClick={randomPlay}><Shuffle size={15} />{t.randomPlay}</button>
      </div>
      <div className="choice-row">
        {choices.map((item) => (
          <button key={item.id} className={choice === item.id ? "selected" : ""} type="button" onClick={() => setChoice(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <p>{choice ? `${t.selected}: ${choices.find((item) => item.id === choice)?.label}` : t.listenFirst}</p>
      <button className="next-drill-button" type="button" onClick={() => { setActivePairIndex((current) => (current + 1) % pairs.length); setChoice(null); setPlaying(null); }}>
        <Play size={15} />{t.nextGroup}
      </button>
    </section>
  );
}
