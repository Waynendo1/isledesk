import type { FactCheck, TranslationReview } from '../types';

/**
 * Checks a translation against handwritten patterns for each fact.
 * It finds the errors a case describes. It does not judge fluency or style.
 */
export function checkFacts(candidate: string, checks: FactCheck[]): TranslationReview {
  const text = candidate.normalize('NFKC').replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
  const results = checks.map(({ fact, type, any }) => {
    const found = any.some((source) => new RegExp(source, 'iu').test(text));
    return { fact, passed: type === 'must' ? found : !found };
  });
  return { passed: results.every((r) => r.passed), results };
}