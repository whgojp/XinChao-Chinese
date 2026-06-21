import { Volume2 } from "lucide-react";
import { localizedText, MinimalPair, PronunciationLang } from "../../types/pronunciation";

function PairToken({ pinyin, word }: { pinyin?: string; word?: string }) {
  if (!pinyin) return null;
  return (
    <span className="pair-token">
      <strong>{pinyin}</strong>
      {word && <small>{word}</small>}
    </span>
  );
}

export function MinimalPairList({ pairs, lang, playLabel, onPlayPair }: { pairs: MinimalPair[]; lang: PronunciationLang; playLabel: string; onPlayPair?: (pair: MinimalPair) => void }) {
  return (
    <div className="minimal-pair-list">
      {pairs.map((pair) => (
        <div className="minimal-pair-row" key={`${pair.left}-${pair.middle || ""}-${pair.right}`}>
          <div className="pair-values">
            <PairToken pinyin={pair.left} word={pair.leftWord} />
            {pair.middle && <PairToken pinyin={pair.middle} word={pair.middleWord} />}
            <PairToken pinyin={pair.right} word={pair.rightWord} />
          </div>
          <button type="button" onClick={() => onPlayPair?.(pair)} aria-label={`${playLabel} ${pair.left} ${pair.right}`}>
            <Volume2 size={15} />
          </button>
          {pair.note && <small className="pair-note">{localizedText(pair.note, lang)}</small>}
        </div>
      ))}
    </div>
  );
}
