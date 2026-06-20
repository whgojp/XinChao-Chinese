import { createEmptyCard, fsrs, Rating, State, type Card } from "ts-fsrs";
import { LearningRecord, LearningStatus, ReviewCardState, ReviewRating } from "../types/learning";

const scheduler = fsrs({
  request_retention: 0.9,
  maximum_interval: 3650,
  enable_fuzz: true,
  enable_short_term: false,
});

function serializeCard(card: Card): ReviewCardState {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review?.toISOString(),
  };
}

function deserializeCard(card?: ReviewCardState, now = new Date()): Card {
  if (!card) return createEmptyCard(now);
  return {
    due: new Date(card.due),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state as State,
    last_review: card.last_review ? new Date(card.last_review) : undefined,
  };
}

function ratingForStatus(status: LearningStatus): ReviewRating {
  if (status === "mastered") return "good";
  if (status === "difficult") return "again";
  if (status === "learning") return "hard";
  return "hard";
}

function fsrsRatingForReview(rating: ReviewRating) {
  if (rating === "again") return Rating.Again;
  if (rating === "hard") return Rating.Hard;
  if (rating === "easy") return Rating.Easy;
  return Rating.Good;
}

export function createLearningRecord(status: LearningStatus, now = new Date()): LearningRecord {
  const timestamp = now.toISOString();
  return {
    status,
    firstSeenAt: timestamp,
    updatedAt: timestamp,
    reviewCount: 0,
    mistakeCount: 0,
  };
}

export function scheduleLearningRecord(current: LearningRecord | undefined, status: LearningStatus, now = new Date()): LearningRecord {
  const base = current || createLearningRecord("new", now);
  const rating = ratingForStatus(status);
  const result = scheduler.next(deserializeCard(base.fsrsCard, now), now, fsrsRatingForReview(rating));
  const timestamp = now.toISOString();

  return {
    ...base,
    status,
    updatedAt: timestamp,
    reviewCount: base.reviewCount + 1,
    mistakeCount: status === "difficult" ? base.mistakeCount + 1 : base.mistakeCount,
    lastReviewedAt: timestamp,
    nextReviewAt: result.card.due.toISOString(),
    lastRating: rating,
    fsrsCard: serializeCard(result.card),
  };
}

export function isReviewDue(record: LearningRecord, now = new Date()) {
  if (record.status === "difficult") return true;
  if (!record.nextReviewAt) return false;
  return new Date(record.nextReviewAt).getTime() <= now.getTime();
}
