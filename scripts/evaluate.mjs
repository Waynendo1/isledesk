// Offline helper for testing a model by hand. It makes no API calls.
//
//   node scripts/evaluate.mjs prompts <new-file.json>   write a run file to fill in
//   node scripts/evaluate.mjs score <filled-file.json>  check the pasted outputs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { checkFacts } from '../src/utils/factCheck.ts';

const cases = JSON.parse(readFileSync(new URL('../evaluations/cases.json', import.meta.url), 'utf8'));
const NAMES = { zh: 'Chinese', en: 'English', ru: 'Russian' };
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
    })),
  };
  writeFileSync(file, `${JSON.stringify(run, null, 2)}\n`);
  console.log(`Wrote ${run.outputs.length} prompts to ${file}. Fill in model, date and every output.`);
} else if (command === 'score' && file) {
  const run = JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
  if (!run.model || !run.date) fail('Fill in "model" and "date" first.');

  const outputs = new Map(run.outputs.map((o) => [o.id, o.output?.trim()]));
  if (outputs.size !== run.outputs.length) fail('An ID appears more than once.');
  const unknown = [...outputs.keys()].filter((id) => !cases.some((c) => c.id === id));
  if (unknown.length) fail(`Unknown IDs: ${unknown.join(', ')}`);
  const missing = cases.filter((c) => !outputs.get(c.id)).map((c) => c.id);
  if (missing.length) fail(`No output for: ${missing.join(', ')}`);

  let passed = 0;
  for (const c of cases) {
    const review = checkFacts(outputs.get(c.id), c.checks);
    if (review.passed) passed += 1;
    else {
      const facts = review.results.filter((r) => !r.passed).map((r) => r.fact);
      console.log(`${c.id} flagged: ${facts.join(', ')}\n  source: ${c.source}\n  output: ${outputs.get(c.id)}`);
    }
  }
  console.log(`\n${run.model}, ${run.date}: ${passed} of ${cases.length} passed the automatic check.`);
  console.log('Read every flagged output by hand before publishing. The checker can be wrong.');
} else {
  fail('Usage: node scripts/evaluate.mjs prompts|score <file.json>');
}
