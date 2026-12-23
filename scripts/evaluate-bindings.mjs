// Second evaluation set: does each time, price and status stay attached to the right thing?
// A person judges every output against criteria fixed before any model was run.
// It makes no API calls.
//
//   node scripts/evaluate-bindings.mjs prompts <run.json>               write the 12 prompts to fill in
//   node scripts/evaluate-bindings.mjs blind <sheet.json> <run.json>... mix one or more filled runs, hiding which is which
//   node scripts/evaluate-bindings.mjs score <sheet.json>               count the finished review
import { createHash, randomInt } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const NAMES = { zh: 'Chinese', en: 'English', ru: 'Russian' };
const text = readFileSync(new URL('../evaluations/binding-cases.json', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const cases = JSON.parse(text);
// Stored in every file, so criteria cannot change unnoticed after a model has answered.
const version = createHash('sha256').update(text).digest('hex');

const fail = (message) => {
  console.error(message);
  process.exit(1);
};
const read = (file) => {
  const data = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  if (data.cases_sha256 !== version) fail(`${file} was made with a different version of the cases, so the results cannot be compared.`);
  return data;
};
const create = (file, data) => {
  if (existsSync(file)) fail(`${file} already exists. Choose a new name so no results are lost.`);
  writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
};
const keyFile = (sheet) => sheet.replace(/(\.json)?$/, '.key.json');

const [command, file, ...runs] = process.argv.slice(2);

if (command === 'prompts' && file) {
  // Criteria and reference texts stay out, so the model cannot see what is checked.
  create(file, {
    model: '',
    mode: '',
    date: '',
    settings: '',
    cases_sha256: version,
    outputs: cases.map((c) => ({
      id: c.id,
      prompt: `Translate this service message from ${NAMES[c.source_language]} to ${NAMES[c.target_language]}. Reply with the translation only.\n\n${c.source}`,
      output: '',
    })),
  });
  console.log(`Wrote ${cases.length} prompts to ${file}. Fill in model, mode, date and every output, then run blind.`);
} else if (command === 'blind' && file && runs.length) {
  const items = runs.flatMap((name, run) => {
    const data = read(name);
    if (!data.model || !data.mode || !data.date) fail(`Fill in "model", "mode" and "date" in ${name} first.`);
    return cases.map((c) => {
      const found = data.outputs.filter((o) => o.id === c.id);
      if (found.length !== 1 || !found[0].output?.trim()) fail(`${name} needs exactly one output for ${c.id}.`);
      return { run, c, output: found[0].output.trim() };
    });
  });
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  if (existsSync(keyFile(file))) fail(`${keyFile(file)} already exists. Choose a new name so no results are lost.`);
  create(file, {
    instructions: 'For every criterion set "verdict" to "kept" or "broken". Set "additions" to "yes" if the output adds a fee, promise, condition or detail that the source does not contain, otherwise "no". Do not open the key file before you finish.',
    reviewer: '',
    cases_sha256: version,
    items: items.map(({ c, output }, n) => ({
      n: n + 1,
      id: c.id,
      source: c.source,
      output,
      criteria: c.criteria.map(({ id, text: criterion }) => ({ id, text: criterion, verdict: '' })),
      additions: '',
      notes: '',
    })),
  });
  create(keyFile(file), {
    runs: runs.map((name) => {
      const { model, mode, date, settings } = read(name);
      return { model, mode, date, settings };
    }),
    order: items.map(({ run }, n) => ({ n: n + 1, run })),
  });
  console.log(`Wrote ${items.length} outputs in random order to ${file}. The key is in ${keyFile(file)}.`);
} else if (command === 'score' && file) {
  const sheet = read(file);
  const key = JSON.parse(readFileSync(keyFile(file), 'utf8'));
  const invalid = sheet.items.filter((i) => !['', 'yes', 'no'].includes(i.additions) || i.criteria.some((c) => !['', 'kept', 'broken'].includes(c.verdict)));
  if (invalid.length) fail(`Use "kept" or "broken" and "yes" or "no" only. Check numbers ${invalid.map((i) => i.n).join(', ')}.`);
  const open = sheet.items.filter((i) => !i.additions || i.criteria.some((c) => !c.verdict));
  if (open.length) {
    console.log(`Reviewed: ${sheet.items.length - open.length} of ${sheet.items.length}. There is no result yet.`);
    console.log(`Still open: ${open.map((i) => i.n).join(', ')}`);
    process.exit(0);
  }
  if (!sheet.reviewer) fail('Fill in "reviewer" first.');
  key.runs.forEach((run, r) => {
    const items = sheet.items.filter((i) => key.order.find((o) => o.n === i.n).run === r);
    const kinds = {};
    for (const item of items) {
      const c = cases.find((x) => x.id === item.id);
      for (const { id, verdict } of item.criteria) {
        const kind = (kinds[c.criteria.find((x) => x.id === id).kind] ??= { kept: 0, broken: 0 });
        kind[verdict]++;
      }
    }
    const clean = items.filter((i) => i.additions === 'no' && i.criteria.every((c) => c.verdict === 'kept'));
    console.log(`\n${run.model}, ${run.mode}, ${run.date}`);
    console.log(`Messages with every criterion kept and nothing added: ${clean.length} of ${items.length}`);
    for (const [kind, { kept, broken }] of Object.entries(kinds)) console.log(`  ${kind}: ${kept} of ${kept + broken} kept`);
    console.log(`Outputs with additions: ${items.filter((i) => i.additions === 'yes').length} of ${items.length}`);
    for (const item of items.filter((i) => !clean.includes(i))) {
      const broken = item.criteria.filter((c) => c.verdict === 'broken').map((c) => c.text);
      console.log(`\n${item.id}${item.additions === 'yes' ? ' (something added)' : ''}\n  source: ${item.source}\n  output: ${item.output}${broken.map((b) => `\n  broken: ${b}`).join('')}`);
    }
  });
  console.log('\nOne run per mode. Twelve messages can show kinds of failure, not rates.');
} else {
  fail('Usage: node scripts/evaluate-bindings.mjs prompts <run.json> | blind <sheet.json> <run.json>... | score <sheet.json>');
}
