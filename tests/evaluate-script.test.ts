import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import rawCases from '../evaluations/cases.json';

const folder = mkdtempSync(join(tmpdir(), 'isledesk-'));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

const run = (...args: string[]) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, ['scripts/evaluate.mjs', ...args], { encoding: 'utf8' });
  return { status, text: stdout + stderr };
};
const filled = (name: string, key: 'reference' | 'drifted', human_review = '', unsupported_additions = '') => {
  const file = join(folder, name);
  // Handwritten texts stand in for model output here. This is not a model result.
  const outputs = rawCases.map((c) => ({ id: c.id, output: c[key], human_review, unsupported_additions }));
  writeFileSync(file, JSON.stringify({ model: 'handwritten text', date: 'test', outputs }));
  return file;
};

describe('evaluate script', () => {
  it('writes prompts without answers and never overwrites a file', () => {
    const file = join(folder, 'prompts.json');
    expect(run('prompts', file).status).toBe(0);
    const text = readFileSync(file, 'utf8');
    expect(JSON.parse(text).outputs).toHaveLength(30);
    for (const c of rawCases) expect(text).not.toContain(c.reference);
    expect(run('prompts', file).status).toBe(1);
  });

  it('refuses to score an unfilled run', () => {
    const { status, text } = run('score', join(folder, 'prompts.json'));
    expect(status).toBe(1);
    expect(text).toContain('Fill in "model" and "date"');
  });

  it('lists every output for a person and gives no result before they have read all', () => {
    const { text } = run('score', filled('unread.json', 'reference'));
    for (const c of rawCases) expect(text).toContain(`\n${c.id}`);
    expect(text).toContain('NO FLAG  no predefined difference found, review manually: 30');
    expect(text).toContain('Human review: 0 of 30. There is no result yet.');
    expect(text).not.toMatch(/passed|accuracy|%/);
  });

  it('takes the result from the human review, not from the patterns', () => {
    const { text } = run('score', filled('disagree.json', 'reference', 'error', 'yes'));
    expect(text).toContain('0 of 30 judged correct');
    expect(text).toContain('Unsupported additions: 30 of 30 outputs.');
    expect(text).toContain('30 errors not flagged');
  });

  it('needs both human answers and rejects a contradiction between them', () => {
    expect(run('score', filled('half.json', 'reference', 'correct')).text).toContain('Human review: 0 of 30. There is no result yet.');
    const { status, text } = run('score', filled('clash.json', 'reference', 'correct', 'yes'));
    expect(status).toBe(1);
    expect(text).toContain('cannot be "correct"');
  });

  it('flags every drifted text', () => {
    expect(run('score', filled('bad.json', 'drifted')).text).not.toContain('NO FLAG');
  });

  it('rejects an unknown review value', () => {
    const { status, text } = run('score', filled('typo.json', 'reference', 'ok'));
    expect(status).toBe(1);
    expect(text).toContain('human_review must be');
  });
});
