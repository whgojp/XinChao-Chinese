import { LearningPriority, LearningStatus } from "./learning";

export type PronunciationLang = "zh" | "en";
export type LocalizedText = Record<PronunciationLang, string>;

export type PronunciationPracticeTab = "similar-sounds" | "tone-sandhi" | "mistakes";

export type ConfusingSoundCategory = "aspiration" | "retroflex" | "alveolar" | "palatal" | "nasal" | "u-umlaut";
export type SoundChangeCategory = "tone-basic" | "tone-sandhi" | "neutral-tone" | "erhua";

export type MinimalPair = {
  left: string;
  right: string;
  middle?: string;
  leftWord?: string;
  rightWord?: string;
  middleWord?: string;
  note?: LocalizedText;
};

export type ConfusingSoundGroup = {
  id: string;
  type: "similar-sound";
  title: string;
  category: ConfusingSoundCategory;
  categoryLabel: LocalizedText;
  priority: LearningPriority;
  summary: LocalizedText;
  coreDifference: LocalizedText;
  pronunciationMethod: LocalizedText;
  commonMistake: LocalizedText;
  minimalPairs: MinimalPair[];
  practiceTasks: LocalizedText[];
  status: LearningStatus;
};

export type SoundChangeExample = {
  word: string;
  writtenPinyin: string;
  spokenPinyin: string;
  translation?: LocalizedText;
  note?: LocalizedText;
};

export type SoundChangeRule = {
  id: string;
  type: "sound-change";
  title: LocalizedText;
  category: SoundChangeCategory;
  categoryLabel: LocalizedText;
  priority: LearningPriority;
  rule: LocalizedText;
  summary: LocalizedText;
  examples: SoundChangeExample[];
  practiceTasks: LocalizedText[];
  relatedVocabularyIds?: string[];
  relatedLessonIds?: string[];
  status: LearningStatus;
};

export type PronunciationPracticeItem = ConfusingSoundGroup | SoundChangeRule;

export function localizedText(text: LocalizedText, lang: PronunciationLang) {
  return text[lang] || text.en || text.zh;
}
