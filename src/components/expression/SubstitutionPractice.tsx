import { useMemo, useState } from "react";

export function SubstitutionPractice({ prompt, words }: { prompt: string; words: string[] }) {
  const [selectedWord, setSelectedWord] = useState(words[0] || "");
  const sentence = useMemo(() => prompt.replace("______", selectedWord || "______"), [prompt, selectedWord]);

  return (
    <div className="substitution-practice">
      <span className="panel-kicker">替换练习</span>
      <div className="practice-sentence">{sentence}</div>
      <div className="practice-list">
        {words.map((word) => (
          <button key={word} className={selectedWord === word ? "active" : ""} type="button" onClick={() => setSelectedWord(word)}>
            {word}
          </button>
        ))}
      </div>
    </div>
  );
}
