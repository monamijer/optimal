import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkResourceBlocks, RESOURCE_KINDS, RESOURCE_SOURCES } from './resources-check.mjs';

const block = (body) => '# x\n```resources\n' + body + '\n```\n';
const entry = (over = {}) => {
  const e = { title: 'Installation guide', url: 'https://wiki.archlinux.org/title/Installation_guide', source: 'archwiki', kind: 'reference', why: 'The official step list.', checked: '2026-12-13', ...over };
  return Object.entries(e).filter(([, v]) => v !== null).map(([k, v], i) => `${i ? '  ' : '- '}${k}: ${v}`).join('\n');
};
const now = new Date('2026-12-14T10:00:00Z');

test('a valid block has no error and no warning', () => {
  assert.deepEqual(checkResourceBlocks(block(entry()), now), { errors: [], warnings: [] });
});

test('chapters without a resources block are untouched', () => {
  assert.deepEqual(checkResourceBlocks('# x\n```quiz\n```\n', now), { errors: [], warnings: [] });
});

test('rejects http, credentials, unknown source and kind, missing fields and bad days', () => {
  const bad = (over) => checkResourceBlocks(block(entry(over)), now).errors.join('|');
  assert.match(bad({ url: 'http://wiki.archlinux.org/x' }), /valid https link/);
  assert.match(bad({ url: 'https://u:p@wiki.archlinux.org/x' }), /valid https link/);
  assert.match(bad({ url: 'javascript:alert(1)' }), /valid https link/);
  assert.match(bad({ source: 'tiktok' }), /unknown source "tiktok"/);
  assert.match(bad({ kind: 'podcast' }), /unknown kind "podcast"/);
  assert.match(bad({ why: null }), /"why" is missing/);
  assert.match(bad({ checked: '2026-02-30' }), /real day/);
  assert.match(bad({ title: 'x'.repeat(121) }), /"title" is longer/);
});

test('a leading www. does not break the badge check', () => {
  const r = checkResourceBlocks(block(entry({ url: 'https://www.man7.org/linux/man-pages/man7/hier.7.html', source: 'manpage' })), now);
  assert.deepEqual(r.errors, []);
});

test('a badge must match the host of its link, but book, blog and other are free', () => {
  assert.match(checkResourceBlocks(block(entry({ url: 'https://evil.example/archwiki' })), now).errors.join(), /does not match the host "evil.example"/);
  assert.deepEqual(checkResourceBlocks(block(entry({ source: 'blog', url: 'https://example.org/post' })), now).errors, []);
  assert.deepEqual(checkResourceBlocks(block(entry({ source: 'wikipedia', url: 'https://fr.wikipedia.org/wiki/Linux' })), now).errors, []);
  assert.deepEqual(checkResourceBlocks(block(entry({ source: 'youtube', kind: 'video', url: 'https://youtu.be/abc' })), now).errors, []);
});

test('a day over 180 old warns, a day in the future fails, tomorrow is tolerated', () => {
  assert.match(checkResourceBlocks(block(entry({ checked: '2026-05-01' })), now).warnings.join(), /last checked 2026-05-01/);
  assert.deepEqual(checkResourceBlocks(block(entry({ checked: '2026-06-20' })), now).warnings, []);
  assert.match(checkResourceBlocks(block(entry({ checked: '2027-03-01' })), now).errors.join(), /in the future/);
  assert.deepEqual(checkResourceBlocks(block(entry({ checked: '2026-12-15' })), now).errors, []);
});

test('reports unreadable lines, repeated fields and an empty block', () => {
  assert.match(checkResourceBlocks(block(entry() + '\n  junk'), now).errors.join(), /unreadable line/);
  assert.match(checkResourceBlocks(block(entry() + '\n  title: again'), now).errors.join(), /"title" is repeated/);
  assert.match(checkResourceBlocks(block(''), now).errors.join(), /no entry/);
});

test('source and kind lists are identical in the build check and in the app parser', () => {
  const ts = readFileSync(new URL('../src/app/core/services/resources-markdown.ts', import.meta.url), 'utf8');
  const list = name => [...new RegExp(`${name} = \\[([^\\]]*)\\]`).exec(ts)[1].matchAll(/'([a-z]+)'/g)].map(m => m[1]);
  assert.deepEqual(list('RESOURCE_SOURCES'), RESOURCE_SOURCES);
  assert.deepEqual(list('RESOURCE_KINDS'), RESOURCE_KINDS);
});
