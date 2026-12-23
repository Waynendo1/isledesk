import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import cases from '../evaluations/binding-cases.json';

const SCRIPTS: Record<string, RegExp> = { zh: /\p{Script=Han}/u, ru: /\p{Script=Cyrillic}/u, en: /[a-z]{3}/i };

// These tests cover the material and the script. No model has been run on this set.
describe('binding cases', () => {
  it('has 12 messages, two for each language direction', () => {
    expect(new Set(cases.map((c) => c.id)).size).toBe(12);
    const directions = cases.map((c) => `${c.source_language}-${c.target_language}`);
    expect(new Set(directions).size).toBe(6);
    for (const d of directions) expect(directions.filter((x) => x === d)).toHaveLength(2);
  });

  it.each(cases.map((c) => [c.id, c] as const))('%s names what breaks in its near miss', (_, c) => {
    expect(c.criteria.length).toBeGreaterThanOrEqual(3);
    expect(c.criteria.map((x) => x.id)).toEqual(c.criteria.map((_, i) => i + 1));
    expect(c.criteria.map((x) => x.id)).toContain(c.near_miss.breaks);
    expect(c.near_miss.text).not.toBe(c.reference);
    expect(c.source).toMatch(SCRIPTS[c.source_language]);
    for (const text of [c.reference, c.near_miss.text]) expect(text).toMatch(SCRIPTS[c.target_language]);
  });
});

describe('blind review script', () => {
  const dir = mkdtempSync(join(tmpdir(), 'isledesk-bindings-'));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  const at = (name: string) => join(dir, name);
  const run = (...args: string[]) => spawnSync(process.execPath, ['scripts/evaluate-bindings.mjs', ...args], { encoding: 'utf8' });
  const load = (name: string) => JSON.parse(readFileSync(at(name), 'utf8'));
  const save = (name: string, data: unknown) => writeFileSync(at(name), JSON.stringify(data));

  const fill = (name: string, mode: string) => {
    expect(run('prompts', at(name)).status).toBe(0);
    const data = load(name);
    for (const c of cases) for (const { text } of c.criteria) expect(JSON.stringify(data)).not.toContain(text);
    Object.assign(data, { model: 'Test model', mode, date: '2026-12-23' });
    // Invented outputs: the first mode copies the reference, the second the near miss.
    for (const o of data.outputs) {
      const c = cases.find((x) => x.id === o.id)!;
      o.output = mode === 'alpha' ? c.reference : c.near_miss.text;
    }
    save(name, data);
  };

  it('hides the mode, waits for a full review and counts each run separately', () => {
    fill('a.json', 'alpha');
    fill('b.json', 'beta');
    expect(run('blind', at('sheet.json'), at('a.json'), at('b.json')).status).toBe(0);
    const sheet = load('sheet.json');
    expect(sheet.items).toHaveLength(24);
    expect(JSON.stringify(sheet)).not.toMatch(/alpha|beta|Test model/);

    expect(run('score', at('sheet.json')).stdout).toContain('Reviewed: 0 of 24. There is no result yet.');

    sheet.reviewer = 'tester';
    for (const item of sheet.items) {
      const c = cases.find((x) => x.id === item.id)!;
      item.additions = 'no';
      for (const x of item.criteria) x.verdict = item.output === c.reference || x.id !== c.near_miss.breaks ? 'kept' : 'broken';
    }
    save('sheet.json', sheet);
    const { stdout } = run('score', at('sheet.json'));
    const [, alpha, beta] = stdout.split('Test model, ');
    expect(alpha).toContain('nothing added: 12 of 12');
    expect(beta).toContain('nothing added: 0 of 12');
  });

  it('refuses unknown verdicts, overwriting and changed cases', () => {
    const sheet = load('sheet.json');
    save('bad.json', { ...sheet, items: [{ ...sheet.items[0], additions: 'maybe' }] });
    writeFileSync(at('bad.key.json'), readFileSync(at('sheet.key.json')));
    expect(run('score', at('bad.json')).status).toBe(1);
    expect(run('prompts', at('a.json')).stderr).toContain('already exists');
    save('old.json', { ...load('a.json'), cases_sha256: 'x' });
    expect(run('blind', at('new.json'), at('old.json')).stderr).toContain('different version');
  });
});
