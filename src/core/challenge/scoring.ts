import { angleDiff } from '../angle';
import { rhumbDistanceNm } from '../geo';
import type { Answer, Task } from './types';

export type Rating = 'green' | 'yellow' | 'orange' | 'red';

export interface TaskResult {
  taskId: string;
  answer: Answer;
  /** Absolute error in the task's unit. */
  error: number;
  unit: 'nm' | '°';
  /** Error relative to the task's tolerance. */
  ratio: number;
  rating: Rating;
  /** 0–100. */
  score: number;
}

export const RATING_EMOJI: Record<Rating, string> = {
  green: '🟩',
  yellow: '🟨',
  orange: '🟧',
  red: '🟥',
};

export const RATING_LABEL: Record<Rating, string> = {
  green: 'Expert',
  yellow: 'Good seamanship',
  orange: "You'd find the harbour",
  red: 'Check your working',
};

export function ratingFor(ratio: number): Rating {
  if (ratio <= 1) return 'green';
  if (ratio <= 2) return 'yellow';
  if (ratio <= 4) return 'orange';
  return 'red';
}

/**
 * Smooth score: 100 up to half the tolerance, then 25 points less per doubling of the error
 * (75 at the tolerance, 50 at 2×, 25 at 4×, 0 at 8×).
 */
export function scoreFor(ratio: number): number {
  if (ratio <= 0.5) return 100;
  return Math.max(0, Math.round(100 - 25 * (Math.log2(ratio) + 1)));
}

function errorOf(task: Task, answer: Answer): number {
  if (task.type === 'position' && answer.type === 'position') {
    return rhumbDistanceNm(task.truth, answer.pos);
  }
  if (task.type === 'direction' && answer.type === 'direction') {
    return Math.abs(angleDiff(answer.deg, task.truth));
  }
  if (task.type === 'distance' && answer.type === 'distance') {
    return Math.abs(answer.nm - task.truth);
  }
  throw new Error(`Answer type ${answer.type} does not match task type ${task.type}`);
}

export function scoreTask(task: Task, answer: Answer): TaskResult {
  const error = errorOf(task, answer);
  const ratio = error / task.tolerance;
  return {
    taskId: task.id,
    answer,
    error,
    unit: task.type === 'direction' ? '°' : 'nm',
    ratio,
    rating: ratingFor(ratio),
    score: scoreFor(ratio),
  };
}

export function overallScore(results: readonly TaskResult[]): number {
  if (results.length === 0) return 0;
  return Math.round(results.reduce((s, r) => s + r.score, 0) / results.length);
}

export function formatError(result: Pick<TaskResult, 'error' | 'unit'>): string {
  return result.unit === '°' ? `${result.error.toFixed(0)}°` : `${result.error.toFixed(1)} nm`;
}
