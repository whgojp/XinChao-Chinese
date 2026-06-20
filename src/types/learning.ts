export type LearningStatus = "new" | "learning" | "mastered" | "difficult";

export type LearningPriority = "P0" | "P1" | "P2" | "P3";

export type ToneVariant = {
  tone: number;
  pinyin: string;
  hanzi?: string;
  audioKey?: string;
};

export type PinyinItem = {
  id: string;
  pinyin: string;
  hanzi: string;
  tonePinyin: string;
  chineseMeaning: string;
  vietnameseMeaning: string;
  vietnameseTip: string;
  commonMistake: string;
  confusedWith?: string;
  practiceWords: string[];
  status: LearningStatus;
};

export type ConfusingSoundGroup = {
  id: string;
  title: string;
  chineseExplanation: string;
  vietnameseExplanation: string;
  commonMistake: string;
  difference: string;
  examples: string[];
  minimalPairs: string[];
  priority: LearningPriority;
  status: LearningStatus;
};

export type CharacterItem = {
  id: string;
  character: string;
  pinyin: string;
  tone: string;
  chineseMeaning: string;
  vietnameseMeaning: string;
  englishMeaning: string;
  examples: string[];
  sentence: {
    zh: string;
    pinyin: string;
    vi: string;
  };
  priority: LearningPriority;
  status: LearningStatus;
};

export type VocabularyItem = {
  id: string;
  word: string;
  pinyin: string;
  vietnameseMeaning: string;
  englishMeaning: string;
  category: string;
  sentence: {
    zh: string;
    pinyin: string;
    vi: string;
  };
  priority: LearningPriority;
  status: LearningStatus;
};

export type DictionaryEntryType = "character" | "word";

export type DictionarySymbolTag = "variant" | "separable" | "neutral-dot" | "parenthetical" | "sense-number" | "hyphen";

export type HskDictionaryEntry = {
  id: string;
  entry: string;
  cleanEntry: string;
  pinyin: string;
  partOfSpeech: string;
  hskLevel: string;
  order: number;
  type: DictionaryEntryType;
  symbolTags: DictionarySymbolTag[];
  priority: LearningPriority;
  status: LearningStatus;
};

export type GrammarPattern = {
  id: string;
  title: string;
  template: string;
  chineseExplanation: string;
  vietnameseExplanation: string;
  examples: Array<{
    zh: string;
    pinyin: string;
    vi: string;
  }>;
  substitutions: string[];
  priority: LearningPriority;
  status: LearningStatus;
};

export type LessonItem = {
  id: string;
  title: string;
  topic: string;
  scene: string;
  dialogue: Array<{
    speaker: string;
    zh: string;
    pinyin: string;
    vi: string;
  }>;
  vocabulary: string[];
  grammarPoints: string[];
  priority: LearningPriority;
  status: LearningStatus;
};
