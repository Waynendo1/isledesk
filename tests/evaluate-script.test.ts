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
const filled = (name: string, key: 'reference' | 'drifted') => {
  const file = join(folder, name);
  // Handwritten texts stand in for model output here. This is not a model result.
  const outputs = rawCases.map((c) => ({ id: c.id, output: c[key] }));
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

  it('passes faithful texts and flags drifted ones', () => {
    expect(run('score', filled('good.json', 'reference')).text).toContain('30 of 30 passed');
    expect(run('score', filled('bad.json', 'drifted')).text).toContain('0 of 30 passed');
  });
});
