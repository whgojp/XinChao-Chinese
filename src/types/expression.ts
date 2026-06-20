import { LearningStatus } from "./learning";

export type LearningLevel = "beginner" | "elementary";

export type ExpressionExample = {
  sentence: string;
  pinyin: string;
  translation: string;
};

export type SentencePattern = {
  id: string;
  title: string;
  pattern: string;
  function: string;
  structure: string;
  examples: ExpressionExample[];
  substitutionWords: string[];
  practicePrompt: string;
  relatedGrammarIds: string[];
  relatedLessonIds: string[];
  status: LearningStatus;
};

export type GrammarNote = {
  id: string;
  title: string;
  explanation: string;
  structure: string;
  examples: ExpressionExample[];
  commonMistakes: Array<{
    wrong: string;
    correct: string;
    note: string;
  }>;
  relatedPatternIds: string[];
  relatedLessonIds: string[];
  level: LearningLevel;
  status: LearningStatus;
};

export type ScenarioLesson = {
  id: string;
  title: string;
  scenario: string;
  goal: string;
  level: LearningLevel;
  dialogue: Array<{
    speaker: string;
    sentence: string;
    pinyin: string;
    translation: string;
  }>;
  vocabulary: Array<{
    word: string;
    pinyin: string;
    translation: string;
  }>;
  patternIds: string[];
  grammarIds: string[];
  practiceTasks: string[];
  status: LearningStatus;
};
