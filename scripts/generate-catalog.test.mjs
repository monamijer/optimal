// Each fixture is isolated to keep validation failures independent between tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildCatalog, missingCategoryLabels } from './generate-catalog.mjs';

const valid = { title: 'T', description: 'D', icon: 'bi-x', accessLevel: 'free', chapters: ['a.md'] };

function fixture(courses) {
  const dir = mkdtempSync(join(tmpdir(), 'catalog-'));
  for (const [id, { meta, files = [] }] of Object.entries(courses)) {
    mkdirSync(join(dir, id));
    if (meta) writeFileSync(join(dir, id, 'course.json'), typeof meta === 'string' ? meta : JSON.stringify(meta));
    for (const f of files) writeFileSync(join(dir, id, f), '# x\n```quiz\n```\n');
  }
  return dir;
}

test('builds a sorted catalogue with defaults', () => {
  const dir = fixture({ b: { meta: valid, files: ['a.md'] }, a: { meta: valid, files: ['a.md'] } });
  const { courses } = buildCatalog(dir);
  assert.deepEqual(courses.map(c => c.id), ['a', 'b']);
  assert.deepEqual(courses[0].tags, []);
});

test('rejects a missing chapter file', () => {
  const dir = fixture({ a: { meta: valid, files: [] } });
  assert.throws(() => buildCatalog(dir), /chapter file "a.md" does not exist/);
});

test('rejects an invalid access level and a chapter without extension', () => {
  const dir = fixture({ a: { meta: { ...valid, accessLevel: 'gold', chapters: ['a'] }, files: ['a.md'] } });
  assert.throws(() => buildCatalog(dir), /accessLevel[\s\S]*must be a \.md file name/);
});

test('rejects a course folder without course.json and invalid JSON', () => {
  const dir = fixture({ a: {}, b: { meta: '{oops' } });
  assert.throws(() => buildCatalog(dir), /a: course\.json is missing[\s\S]*b: course\.json is not valid JSON/);
});

test('accepts answer exercises and rejects ones that mix in code sections', () => {
  const dir = fixture({ a: { meta: valid, files: ['a.md'] } });
  writeFileSync(join(dir, 'a', 'a.md'), '# x\n```quiz\n```\n```exercise\nQ?\n--- answer\n1\n```\n');
  assert.doesNotThrow(() => buildCatalog(dir));
  writeFileSync(join(dir, 'a', 'a.md'), '# x\n```quiz\n```\n```exercise\nQ?\n--- answer\n1\n--- solution\nSELECT 1\n```\n');
  assert.throws(() => buildCatalog(dir), /answer exercise cannot have code sections/);
});

test('rejects a chapter without quiz and a translation with a different number of quizzes', () => {
  const dir = fixture({ a: { meta: valid, files: ['a.md'] } });
  writeFileSync(join(dir, 'a', 'a.md'), '# x\n\nSome text.\n');
  assert.throws(() => buildCatalog(dir), /no quiz/);
});

test('rejects a code block that is never closed or swallows the next one', () => {
  const dir = fixture({ a: { meta: valid, files: ['a.md'] } });
  writeFileSync(join(dir, 'a', 'a.md'), '# x\n```quiz\n```\n```exercise\nQ?\n--- answer\n1\n--- hint\nh\n\n```exercise\nQ2?\n--- answer\n2\n```\n');
  assert.throws(() => buildCatalog(dir), /opened at line 4 is not closed before line 11/);
  writeFileSync(join(dir, 'a', 'a.md'), '# x\n```quiz\n```\n```c\nint x;\n');
  assert.throws(() => buildCatalog(dir), /opened at line 4 is never closed/);
});

test('a resources block is checked in chapters and translations; a stale day only warns', () => {
  const entry = (extra = '') => '```resources\n- title: T\n  url: https://wiki.archlinux.org/title/Pacman\n  source: archwiki\n  kind: reference\n  why: Why.\n  checked: 2026-01-01\n' + extra + '```\n';
  const dir = fixture({ a: { meta: valid, files: ['a.md'] } });
  const chapter = join(dir, 'a', 'a.md');
  writeFileSync(chapter, '# x\n' + entry() + '```quiz\n```\n');
  const warnings = [];
  buildCatalog(dir, warnings, new Date('2026-12-14T00:00:00Z'));
  assert.match(warnings.join('\n'), /a\/a\.md: resources entry 1 \("T"\): last checked 2026-01-01/);
  writeFileSync(chapter, '# x\n' + entry('  checked: 2026-01-02\n') + '```quiz\n```\n');
  assert.throws(() => buildCatalog(dir, [], new Date('2026-12-14T00:00:00Z')), /a\/a\.md: resources entry 1: field "checked" is repeated/);
  writeFileSync(chapter, '# x\n```quiz\n```\n');
  writeFileSync(join(dir, 'a', 'a.fr.md'), '# x\n```resources\n- title: T\n  url: http://x.org\n  source: blog\n  kind: video\n  why: W\n  checked: 2026-01-01\n```\n```quiz\n```\n');
  assert.throws(() => buildCatalog(dir), /a\/a\.fr\.md: resources entry 1: "url" must be a valid https link/);
});

test('reports categories without a label in both languages', () => {
  const dict = "'cat.Données': 'Données', 'cat.Données': 'Data', 'cat.Systèmes': 'Systèmes'";
  const courses = [{ category: 'Données' }, { category: 'Systèmes' }, { category: 'Systèmes' }, {}];
  assert.deepEqual(missingCategoryLabels(courses, dict), ['Systèmes']);
});
