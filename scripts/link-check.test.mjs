import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { extractLinks, collectLinks, classify, checkUrl, runChecks, summarise, renderReport, applyNetworkSanity } from './link-check.mjs';

const block = '# T\n```resources\n- title: One | pipe\n  url: https://example.org/a\n  source: other\n  kind: reference\n  why: x\n  checked: 2026-12-20\n- title: Two\n  url: https://wiki.archlinux.org/title/Foo\n  source: archwiki\n  kind: detour\n  why: y\n  checked: 2026-12-20\n```\n';

const res = (status, { url, text = '' } = {}) => ({ status, url, text: async () => text });
const fake = (...answers) => { const calls = []; const f = async (u) => { calls.push(u); const a = answers.shift(); if (a instanceof Error) throw a; return a; }; f.calls = calls; return f; };
const fast = { retryDelayMs: 0, timeoutMs: 1000 };

test('extractLinks reads every entry of every resources block and ignores other fences', () => {
  const links = extractLinks(block + '```quiz\nurl: https://not-a-resource.example\n```\n', 'public/courses/x/a.md');
  assert.deepEqual(links.map(l => [l.title, l.url, l.file]), [
    ['One | pipe', 'https://example.org/a', 'public/courses/x/a.md'],
    ['Two', 'https://wiki.archlinux.org/title/Foo', 'public/courses/x/a.md'],
  ]);
});

test('extractLinks drops anything that is not https', () => {
  assert.deepEqual(extractLinks('```resources\n- title: t\n  url: http://example.org\n```\n'), []);
});

test('collectLinks walks nested folders and only reads Markdown', () => {
  const dir = mkdtempSync(join(tmpdir(), 'links-'));
  mkdirSync(join(dir, 'c1'));
  writeFileSync(join(dir, 'c1', 'a.md'), block);
  writeFileSync(join(dir, 'c1', 'course.json'), '{"url": "https://ignored.example"}');
  assert.equal(readdirSync(dir).length, 1);
  assert.equal(collectLinks(dir).length, 2);
});

test('classify: gone is broken, refusals are not verifiable, a redirect is moved', () => {
  assert.equal(classify('https://a.org/x', { status: 404 }).state, 'broken');
  assert.equal(classify('https://a.org/x', { status: 410 }).state, 'broken');
  assert.equal(classify('https://a.org/x', { error: 'ENOTFOUND' }).state, 'broken');
  for (const status of [401, 403, 405, 429, 451, 500, 503]) assert.equal(classify('https://a.org/x', { status }).state, 'unverifiable', String(status));
  assert.equal(classify('https://a.org/x', { error: 'TIMEOUT' }).state, 'unverifiable');
  assert.equal(classify('https://a.org/x', { status: 200, finalUrl: 'https://a.org/x' }).state, 'ok');
  assert.equal(classify('https://a.org/x', { status: 200, finalUrl: 'https://a.org/x/' }).state, 'ok');
  assert.equal(classify('https://www.a.org/x', { status: 200, finalUrl: 'https://a.org/x' }).state, 'ok');
  assert.deepEqual(classify('https://a.org/x', { status: 200, finalUrl: 'https://a.org/y' }), { state: 'moved', detail: 'https://a.org/y' });
});

test('classify: a bot-protection page with status 200 is never "ok"', () => {
  const out = classify('https://wiki.archlinux.org/title/Foo', { status: 200, finalUrl: 'https://wiki.archlinux.org/title/Foo', snippet: '<title>Making sure you’re not a bot!</title> Protected by Anubis' });
  assert.deepEqual(out, { state: 'unverifiable', detail: 'bot protection page' });
});

test('checkUrl: returns ok, broken and moved from the response', async () => {
  assert.equal((await checkUrl('https://a.org/x', { ...fast, fetchImpl: fake(res(200, { url: 'https://a.org/x' })) })).state, 'ok');
  assert.equal((await checkUrl('https://a.org/x', { ...fast, fetchImpl: fake(res(404, { url: 'https://a.org/x' })) })).state, 'broken');
  assert.equal((await checkUrl('https://a.org/x', { ...fast, fetchImpl: fake(res(200, { url: 'https://a.org/new' })) })).state, 'moved');
});

test('checkUrl: retries once after a server error and after a network error', async () => {
  const a = fake(res(503, { url: 'https://a.org/x' }), res(200, { url: 'https://a.org/x' }));
  assert.equal((await checkUrl('https://a.org/x', { ...fast, fetchImpl: a })).state, 'ok');
  assert.equal(a.calls.length, 2);
  const b = fake(Object.assign(new Error('x'), { cause: { code: 'ECONNRESET' } }), res(200, { url: 'https://a.org/x' }));
  assert.equal((await checkUrl('https://a.org/x', { ...fast, fetchImpl: b })).state, 'ok');
  const c = fake(res(500, { url: 'https://a.org/x' }), res(502, { url: 'https://a.org/x' }));
  assert.equal((await checkUrl('https://a.org/x', { ...fast, fetchImpl: c })).state, 'unverifiable');
});

test('checkUrl: a name that does not resolve is broken, a timeout is not', async () => {
  const dns = () => Object.assign(new Error('x'), { cause: { code: 'ENOTFOUND' } });
  assert.equal((await checkUrl('https://gone.example/x', { ...fast, fetchImpl: fake(dns(), dns()) })).state, 'broken');
  const slow = Object.assign(new Error('t'), { name: 'TimeoutError' });
  const out = await checkUrl('https://slow.example/x', { ...fast, fetchImpl: fake(slow, slow) });
  assert.deepEqual(out, { state: 'unverifiable', detail: 'network error (TIMEOUT)' });
});

test('runChecks: asks once per URL, keeps every use, and spaces requests to one host', async () => {
  const links = [
    { file: 'a.md', title: 'A', url: 'https://one.org/x' },
    { file: 'b.md', title: 'B', url: 'https://one.org/x' },
    { file: 'a.md', title: 'C', url: 'https://one.org/y' },
    { file: 'a.md', title: 'D', url: 'https://two.org/z' },
  ];
  const times = {};
  const fetchImpl = async (u) => { (times[new URL(u).hostname] ??= []).push(Date.now()); return res(200, { url: u }); };
  const out = await runChecks(links, { fetchImpl, perHostDelayMs: 60, ...fast });
  assert.equal(out.length, 4);
  assert.equal(Object.values(times).flat().length, 3);
  assert.ok(times['one.org'][1] - times['one.org'][0] >= 50);
  assert.deepEqual(summarise(out), { total: 4, ok: 4, moved: 0, broken: 0, unverifiable: 0 });
});

test('renderReport: sections appear only when they have entries, and says what "not verifiable" means', () => {
  const rows = [
    { file: 'public/courses/x/a.md', title: 'T', url: 'https://a.org/1', state: 'ok', detail: 'HTTP 200' },
    { file: 'public/courses/x/a.md', title: 'T|2', url: 'https://a.org/2', state: 'broken', detail: 'HTTP 404' },
    { file: 'public/courses/x/b.md', title: 'T3', url: 'https://a.org/3', state: 'unverifiable', detail: 'HTTP 403, the site refuses automated requests' },
  ];
  const md = renderReport(rows, new Date('2026-12-21T06:00:00Z'));
  assert.match(md, /^Link check of 2026-12-21: 3 links, 1 ok, 0 moved, 1 broken, 1 not verifiable\./);
  assert.match(md, /## Broken/);
  assert.match(md, /\| `x\/a\.md` \| T\/2 \| <https:\/\/a\.org\/2> \| HTTP 404 \|/);
  assert.match(md, /## Not verifiable/);
  assert.doesNotMatch(md, /## Moved/);
  assert.match(md, /not that the link is broken/);
});

test('the real courses yield links, all https, and no duplicate field leaks into titles', () => {
  const links = collectLinks('public/courses');
  assert.ok(links.length > 50);
  for (const l of links) { assert.match(l.url, /^https:\/\//); assert.ok(l.title.length > 0, l.url); }
});

test('applyNetworkSanity: when most hosts fail to resolve, nothing is called broken', () => {
  const mk = (host, over) => ({ file: 'a.md', title: host, url: `https://${host}/x`, state: 'ok', detail: 'HTTP 200', ...over });
  const dns = { state: 'broken', detail: 'the host name no longer resolves', dns: true };
  const down = applyNetworkSanity([mk('a.org', dns), mk('b.org', dns), mk('c.org', dns), mk('d.org')]);
  assert.equal(down.networkDown, true);
  assert.equal(down.results.filter(r => r.state === 'broken').length, 0);
  assert.equal(down.results.filter(r => r.state === 'unverifiable').length, 3);
  assert.deepEqual(down.results[0].url, 'https://a.org/x');
  assert.doesNotThrow(() => renderReport(down.results, new Date('2026-12-21T06:00:00Z'), { networkDown: true }));
  const one = applyNetworkSanity([mk('a.org', dns), mk('b.org'), mk('c.org'), mk('d.org')]);
  assert.equal(one.networkDown, false);
  assert.equal(one.results[0].state, 'broken');
  assert.equal(applyNetworkSanity([mk('a.org', dns), mk('b.org', dns)]).networkDown, false);
});

test('renderReport warns when the network was down', () => {
  const md = renderReport([], new Date('2026-12-21T06:00:00Z'), { networkDown: true });
  assert.match(md, /could not resolve most host names/);
});
