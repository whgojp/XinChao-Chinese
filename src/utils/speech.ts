function speakMandarin(text: string) {
  if (!("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const zhVoice =
    voices.find((voice) => voice.lang.toLowerCase().startsWith("zh-cn")) ||
    voices.find((voice) => voice.lang.toLowerCase().startsWith("zh"));

  if (zhVoice) utterance.voice = zhVoice;
  utterance.lang = zhVoice?.lang || "zh-CN";
  utterance.rate = 0.78;
  utterance.pitch = 1;
  window.speechSynthesis.speak(utterance);
}

type AudioKind = "initial" | "final" | "syllable";

const toneMarks: Record<string, [string, string]> = {
  ā: ["a", "1"],
  á: ["a", "2"],
  ǎ: ["a", "3"],
  à: ["a", "4"],
  ē: ["e", "1"],
  é: ["e", "2"],
  ě: ["e", "3"],
  è: ["e", "4"],
  ê: ["ê", "5"],
  ī: ["i", "1"],
  í: ["i", "2"],
  ǐ: ["i", "3"],
  ì: ["i", "4"],
  ō: ["o", "1"],
  ó: ["o", "2"],
  ǒ: ["o", "3"],
  ò: ["o", "4"],
  ū: ["u", "1"],
  ú: ["u", "2"],
  ǔ: ["u", "3"],
  ù: ["u", "4"],
  ǖ: ["ü", "1"],
  ǘ: ["ü", "2"],
  ǚ: ["ü", "3"],
  ǜ: ["ü", "4"],
};

export function pinyinToAudioKey(pinyin: string) {
  const compact = pinyin.trim().toLowerCase().replace(/\s+/g, "");
  let tone = compact.match(/[1-5]$/)?.[0] || "";
  let normalized = "";

  for (const char of compact.replace(/[1-5]$/, "")) {
    const marked = toneMarks[char];
    if (marked) {
      normalized += marked[0];
      tone = marked[1];
    } else {
      normalized += char;
    }
  }

  return `${normalized.replace("ê", "e")}${tone || "5"}`;
}

function audioKeyVariants(key: string) {
  const normalized = key.trim().toLowerCase().replace(/\s+/g, "").replace("ê", "e");
  const numeric = pinyinToAudioKey(normalized);
  const base = numeric.replace(/[1-5]$/, "");
  const variants = [numeric, normalized, base, `${base}5`];
  return [...new Set(variants.flatMap((item) => [item, item.replace(/ü/g, "v"), item.replace(/v/g, "ü")]))];
}

function candidatesFor(kind: AudioKind, audioKey: string, allowFinalFallback: boolean) {
  if (kind === "initial") return [`/audio/initials/${audioKey}.mp3`];
  if (kind === "final") return [`/audio/finals/${audioKey}.mp3`, `/audio/finals/${audioKey}.wav`];

  const candidates = audioKeyVariants(audioKey).map((key) => `/audio/syllables/${key}.mp3`);
  if (allowFinalFallback) {
    candidates.push(...audioKeyVariants(audioKey.replace(/[1-5]$/, "")).flatMap((key) => {
      const finalKey = key.replace(/[1-5]$/, "");
      return [`/audio/finals/${finalKey}.mp3`, `/audio/finals/${finalKey}.wav`];
    }));
  }
  return [...new Set(candidates)];
}

export async function playPinyinAudio({
  audioKey,
  fallbackAudioKey,
  fallbackText,
  allowFinalFallback = true,
  kind = "syllable",
}: {
  audioKey: string;
  fallbackAudioKey?: string;
  fallbackText: string;
  allowFinalFallback?: boolean;
  kind?: AudioKind;
}) {
  const candidates = [
    ...candidatesFor(kind, audioKey, allowFinalFallback),
    ...(fallbackAudioKey ? candidatesFor("syllable", fallbackAudioKey, false) : []),
  ];

  for (const src of candidates) {
    try {
      const audio = new Audio(src);
      audio.preload = "auto";
      await audio.play();
      return;
    } catch {
      // Try next static asset before falling back to browser speech.
    }
  }

  speakMandarin(fallbackText);
}
