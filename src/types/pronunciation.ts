import { LearningPriority, LearningStatus } from "./learning";

export type ConfusingSoundCategory = "aspiration" | "retroflex" | "alveolar" | "palatal" | "nasal" | "u-umlaut";

export type MinimalPair = {
  left: string;
  right: string;
  middle?: string;
  leftWord?: string;
  rightWord?: string;
  middleWord?: string;
  note?: string;
};

export type ConfusingSoundGroup = {
  id: string;
  title: string;
  category: ConfusingSoundCategory;
  categoryLabel: string;
  priority: LearningPriority;
  summary: string;
  coreDifference: string;
  pronunciationMethod: string;
  commonMistake: string;
  minimalPairs: MinimalPair[];
  practiceTasks: string[];
  status: LearningStatus;
};

export type ConfusingSoundFilter = ConfusingSoundCategory | "all" | "difficult";
