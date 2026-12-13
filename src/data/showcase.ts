import rawCases from '../../evaluations/cases.json';
import type { EvaluationCase } from '../types';

/** The three dataset cases shown on the page. */
export const SHOWCASE_IDS = ['ID-011', 'ID-007', 'ID-019'] as const;
export type ShowcaseId = (typeof SHOWCASE_IDS)[number];

const cases = rawCases as unknown as EvaluationCase[];
export const showcase = Object.fromEntries(
  SHOWCASE_IDS.map((id) => [id, cases.find((c) => c.id === id)!]),
) as Record<ShowcaseId, EvaluationCase>;