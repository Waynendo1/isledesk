import { describe, expect, it } from 'vitest';
import rawCases from '../evaluations/cases.json';
import { messages } from '../src/locales';
import { SHOWCASE_IDS } from '../src/data/showcase';
import { LANGS, type EvaluationCase } from '../src/types';
import { checkFacts } from '../src/utils/factCheck';

const cases = rawCases as unknown as EvaluationCase[];

// This tests the checker and the dataset. It says nothing about any model.
describe('evaluation dataset', () => {
  it('has 30 unique cases split as planned', () => {
    expect(new Set(cases.map((c) => c.id)).size).toBe(30);
    const counts: Record<string, number> = {};
    for (const c of cases) counts[c.category] = (counts[c.category] ?? 0) + 1;
    expect(counts).toEqual({
      factual_consistency: 6,
      price_accuracy: 4,
      booking_status: 4,
      source_reliability: 4,
      human_escalation: 4,
      itinerary_constraints: 4,
      missing_information: 4,
    });
  });

  it.each(cases.map((c) => [c.id, c] as const))('%s: accepts the faithful text, rejects the drifted one', (_, c) => {
    expect(c.source_language).not.toBe(c.target_language);
    expect(LANGS).toContain(c.source_language);
    expect(LANGS).toContain(c.target_language);
    expect(checkFacts(c.reference, c.checks).results.filter((r) => r.status !== 'kept')).toEqual([]);
    expect(checkFacts(c.drifted, c.checks).verdict).not.toBe('kept');
  });

  it('has a translated label for every fact shown on the page', () => {
    for (const id of SHOWCASE_IDS) {
      const found = cases.find((c) => c.id === id);
      expect(found).toBeDefined();
      for (const lang of LANGS) {
        for (const check of found!.checks) expect(messages[lang].check.facts).toHaveProperty(check.fact);
      }
    }
  });
});