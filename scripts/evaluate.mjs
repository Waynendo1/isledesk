// Offline helper for testing a model by hand. It makes no API calls.
//
//   node scripts/evaluate.mjs prompts <new-file.json>   write a run file to fill in
//   node scripts/evaluate.mjs score <filled-file.json>  sort the outputs for human review
//
// The patterns only sort outputs for a reader. A result comes from the
// fields a person fills in for all 30 outputs: "human_review" (correct or error)
// and "unsupported_additions" (yes or no), for fees, promises or details that the
// source does not contain. The patterns cannot see such additions.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { checkFacts } from '../src/utils/factCheck.ts';

const cases = JSON.parse(readFileSync(new URL('../evaluations/cases.json', import.meta.url), 'utf8'));
const NAMES = { zh: 'Chinese', en: 'English', ru: 'Russian' };
const HINTS = {
  changed: 'CHANGED  a contradicting wording was found',
  unclear: 'UNCLEAR  an expected wording was not found',
  kept: 'NO FLAG  no predefined difference found, review manually',
};
const fail = (message) => {
  console.error(message);
  process.exit(1);
};

const [command, file] = process.argv.slice(2);

if (command === 'prompts' && file) {
  if (existsSync(file)) fail(`${file} already exists. Choose a new name so no results are lost.`);
  // Expected facts and reference texts stay out, so the model cannot see the answers.
  const run = {
    model: '',
    date: '',
    settings: '',
    outputs: cases.map((c) => ({
      id: c.id,
      prompt: `Translate this service message from ${NAMES[c.source_language]} to ${NAMES[c.target_language]}. Reply with the translation only.\n\n${c.source}`,
      output: '',
      human_review: '',
      unsupported_additions: '',
      notes: '',
    })),
  };
  writeFileSync(file, `${JSON.stringify(run, null, 2)}\n`);
  console.log(`Wrote ${run.outputs.length} prompts to ${file}.`);
  console.log('Fill in model, date and every output, then run score.');
} else if (command === 'score' && file) {
  const run = JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
  if (!run.model || !run.date) fail('Fill in "model" and "date" first.');

  const outputs = new Map(run.outputs.map((o) => [o.id, o]));
  if (outputs.size !== run.outputs.length) fail('An ID appears more than once.');
  const unknown = [...outputs.keys()].filter((id) => !cases.some((c) => c.id === id));
  if (unknown.length) fail(`Unknown IDs: ${unknown.join(', ')}`);
  const missing = cases.filter((c) => !outputs.get(c.id)?.output?.trim()).map((c) => c.id);
  if (missing.length) fail(`No output for: ${missing.join(', ')}`);
  const invalid = run.outputs.filter((o) => !['', 'correct', 'error', undefined].includes(o.human_review)).map((o) => o.id);
  if (invalid.length) fail(`human_review must be "correct" or "error": ${invalid.join(', ')}`);
  const invalidAdditions = run.outputs.filter((o) => !['', 'yes', 'no', undefined].includes(o.unsupported_additions)).map((o) => o.id);
  if (invalidAdditions.length) fail(`unsupported_additions must be "yes" or "no": ${invalidAdditions.join(', ')}`);
  const inconsistent = run.outputs.filter((o) => o.human_review === 'correct' && o.unsupported_additions === 'yes').map((o) => o.id);
  if (inconsistent.length) fail(`An output with unsupported additions cannot be "correct": ${inconsistent.join(', ')}`);

  const rows = cases.map((c) => ({ c, o: outputs.get(c.id), review: checkFacts(outputs.get(c.id).output, c.checks) }));
  for (const verdict of ['changed', 'unclear', 'kept']) {
    const group = rows.filter((r) => r.review.verdict === verdict);
    if (!group.length) continue;
    console.log(`\n${HINTS[verdict]}: ${group.length}`);
    for (const { c, o, review } of group) {
      const facts = review.results.filter((r) => r.status !== 'kept').map((r) => `${r.fact} ${r.status}`);
      console.log(`\n${c.id}${facts.length ? ` (${facts.join(', ')})` : ''}\n  source: ${c.source}\n  output: ${o.output.trim()}\n  human:  ${o.human_review || 'NOT REVIEWED'}, unsupported additions: ${o.unsupported_additions || 'NOT REVIEWED'}`);
    }
  }

  const reviewed = rows.filter((r) => r.o.human_review && r.o.unsupported_additions);
  console.log(`\n${run.model}, ${run.date}`);
  if (reviewed.length < rows.length) {
    console.log(`Human review: ${reviewed.length} of ${rows.length}. There is no result yet.`);
    console.log('Read every output, including those with no flag. Set human_review to "correct" or "error" and unsupported_additions to "yes" or "no".');
  } else {
    const correct = reviewed.filter((r) => r.o.human_review === 'correct').length;
    const additions = reviewed.filter((r) => r.o.unsupported_additions === 'yes').length;
    const missed = reviewed.filter((r) => r.o.human_review === 'error' && r.review.verdict === 'kept').length;
    const wronglyFlagged = reviewed.filter((r) => r.o.human_review === 'correct' && r.review.verdict === 'changed').length;
    console.log(`Human review: ${correct} of ${rows.length} judged correct in this one run.`);
    console.log(`Unsupported additions: ${additions} of ${rows.length} outputs.`);
    console.log(`Checker mistakes: ${missed} errors not flagged, ${wronglyFlagged} correct outputs marked as changed.`);
  }
} else {
  fail('Usage: node scripts/evaluate.mjs prompts|score <file.json>');
}
