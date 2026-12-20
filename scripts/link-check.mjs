/**
 * Weekly link check for the "resources" blocks of the courses (see docs/COURSE-LINUX-ARCH.md, decision 3).
 *
 * It only reads: it requests each external link once, never changes a file, and never deploys.
 * A site that refuses automated requests (ArchWiki sits behind bot protection) is reported as
 * "not verifiable", never as "broken": only a clear "gone" answer (404, 410, a name that no longer
 * resolves) counts as broken. A redirect is reported as "moved" so the link can be updated.
 *
 * Usage: node scripts/link-check.mjs [--out report.md] [--json report.json] [--dir public/courses]
 */
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const USER_AGENT = 'OptimalLinkCheck/1.0 (+https://github.com/monamijer/optimal)';
const SNIPPET_BYTES = 64 * 1024;
const CHALLENGE = /anubis|making sure you(?:'|’)re not a bot|just a moment|attention required|are you a robot|verify you are human/i;

/** Every link of every resources block of one Markdown source. */
export function extractLinks(source, file = '') {
  const links = [];
  for (const block of source.matchAll(/```resources\n([\s\S]*?)```/g)) {
    let current = null;
    for (const line of block[1].replace(/\r/g, '').split('\n')) {
      const m = /^(-\s+|\s+)([a-z]+):\s*(.*)$/.exec(line);
      if (!m) continue;
      if (m[1].startsWith('-')) {
        current = { file, title: '', url: '' };
        links.push(current);
      }
      if (!current) continue;
      if (m[2] === 'title') current.title = m[3].trim();
      if (m[2] === 'url') current.url = m[3].trim();
    }
  }
  return links.filter(l => /^https:\/\//.test(l.url));
}

export function collectLinks(dir) {
  const out = [];
  const walk = (d) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith('.md')) out.push(...extractLinks(readFileSync(p, 'utf8'), p));
    }
  };
  walk(dir);
  return out;
}

const sameLocation = (a, b) => {
  try {
    const x = new URL(a), y = new URL(b);
    const path = (u) => decodeURIComponent(u.pathname).replace(/\/+$/, '');
    return x.host.replace(/^www\./, '') === y.host.replace(/^www\./, '') && path(x) === path(y) && x.search === y.search;
  } catch { return a === b; }
};

/** Turn what a request produced into a state. Pure, so it can be tested without a network. */
export function classify(url, outcome) {
  if (outcome.error) {
    const code = outcome.error;
    if (code === 'ENOTFOUND') return { state: 'broken', detail: 'the host name no longer resolves', dns: true };
    return { state: 'unverifiable', detail: `network error (${code})` };
  }
  const { status, finalUrl, snippet = '' } = outcome;
  if (status === 404 || status === 410) return { state: 'broken', detail: `HTTP ${status}` };
  if (status >= 200 && status < 300) {
    if (CHALLENGE.test(snippet)) return { state: 'unverifiable', detail: 'bot protection page' };
    if (finalUrl && !sameLocation(url, finalUrl)) return { state: 'moved', detail: finalUrl };
    return { state: 'ok', detail: `HTTP ${status}` };
  }
  if ([401, 403, 405, 429, 451].includes(status)) return { state: 'unverifiable', detail: `HTTP ${status}, the site refuses automated requests` };
  return { state: 'unverifiable', detail: `HTTP ${status}` };
}

async function readSnippet(res) {
  try {
    if (res.body && typeof res.body.getReader === 'function') {
      const reader = res.body.getReader();
      const chunks = [];
      let size = 0;
      while (size < SNIPPET_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        size += value.length;
      }
      await reader.cancel().catch(() => {});
      return new TextDecoder().decode(Buffer.concat(chunks.map(c => Buffer.from(c)))).slice(0, SNIPPET_BYTES);
    }
    return (await res.text()).slice(0, SNIPPET_BYTES);
  } catch { return ''; }
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

export async function checkUrl(url, { fetchImpl = fetch, timeoutMs = 15000, retryDelayMs = 2000 } = {}) {
  let last = { error: 'UNKNOWN' };
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt) await sleep(retryDelayMs);
    try {
      const res = await fetchImpl(url, {
        redirect: 'follow',
        headers: { 'user-agent': USER_AGENT, accept: 'text/html,*/*;q=0.5' },
        signal: AbortSignal.timeout(timeoutMs),
      });
      last = { status: res.status, finalUrl: res.url, snippet: await readSnippet(res) };
      if (res.status < 500) break;
    } catch (err) {
      const code = err?.cause?.code ?? (err?.name === 'TimeoutError' || err?.name === 'AbortError' ? 'TIMEOUT' : err?.code ?? 'FETCH_FAILED');
      last = { error: String(code) };
      if (code === 'ENOTFOUND' && attempt === 1) break;
    }
  }
  return classify(url, last);
}

/** Links of one host are requested one after the other with a pause; hosts run side by side. */
export async function runChecks(links, { concurrency = 6, perHostDelayMs = 1000, ...options } = {}) {
  const byUrl = new Map();
  for (const l of links) if (!byUrl.has(l.url)) byUrl.set(l.url, []);
  for (const l of links) byUrl.get(l.url).push(l);
  const byHost = new Map();
  for (const url of byUrl.keys()) {
    const host = new URL(url).hostname;
    if (!byHost.has(host)) byHost.set(host, []);
    byHost.get(host).push(url);
  }
  const results = new Map();
  const queue = [...byHost.values()];
  const worker = async () => {
    for (let group = queue.shift(); group; group = queue.shift()) {
      for (let i = 0; i < group.length; i++) {
        if (i) await sleep(perHostDelayMs);
        results.set(group[i], await checkUrl(group[i], options));
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, byHost.size) }, worker));
  return [...byUrl.entries()].flatMap(([url, uses]) => uses.map(u => ({ ...u, ...results.get(url) })));
}

/**
 * A name that does not resolve is only evidence of a dead link when everything else resolves. If most
 * hosts fail at once, the checker has no working DNS (a sandbox, an outage): report "not verifiable".
 */
export function applyNetworkSanity(results) {
  const hosts = new Map();
  for (const r of results) {
    const host = new URL(r.url).hostname;
    hosts.set(host, (hosts.get(host) ?? false) || Boolean(r.dns));
  }
  const failing = [...hosts.values()].filter(Boolean).length;
  const networkDown = hosts.size >= 3 && failing / hosts.size >= 0.5;
  if (!networkDown) return { results, networkDown };
  return {
    networkDown,
    results: results.map(r => (r.dns ? { ...r, state: 'unverifiable', detail: 'the checker could not resolve most hosts, so no verdict', dns: false } : r)),
  };
}

export function summarise(results) {
  const count = (s) => results.filter(r => r.state === s).length;
  return { total: results.length, ok: count('ok'), moved: count('moved'), broken: count('broken'), unverifiable: count('unverifiable') };
}

export function renderReport(results, date = new Date(), { networkDown = false } = {}) {
  const s = summarise(results);
  const day = date.toISOString().slice(0, 10);
  const row = (r) => `| \`${r.file.replace(/^public\/courses\//, '')}\` | ${r.title.replace(/\|/g, '/')} | <${r.url}> | ${r.detail.replace(/\|/g, '/')} |`;
  const table = (list) => ['| Chapter | Title | Link | Detail |', '| --- | --- | --- | --- |', ...list.map(row)].join('\n');
  const of = (state) => results.filter(r => r.state === state);
  const parts = [
    `Link check of ${day}: ${s.total} links, ${s.ok} ok, ${s.moved} moved, ${s.broken} broken, ${s.unverifiable} not verifiable.`,
    '',
    ...(networkDown ? ['', '**The checker could not resolve most host names, so this run proves nothing about the links.** Run it again.'] : []),
    'This check only reads. "Not verifiable" means the site refused an automated request, not that the link is broken: review those by hand when the chapter is next updated.',
  ];
  if (s.broken) parts.push('', '## Broken', '', 'The site answered "gone" (404, 410) or the host name no longer exists. Replace or remove these.', '', table(of('broken')));
  if (s.moved) parts.push('', '## Moved', '', 'The link redirects somewhere else. Update the URL and the `checked` day after reading the new page.', '', table(of('moved')));
  if (s.unverifiable) parts.push('', '## Not verifiable', '', '<details><summary>Show the list</summary>', '', table(of('unverifiable')), '', '</details>');
  return parts.join('\n') + '\n';
}

async function main() {
  const args = process.argv.slice(2);
  const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
  const links = collectLinks(opt('--dir', 'public/courses'));
  const { results, networkDown } = applyNetworkSanity(await runChecks(links));
  const report = renderReport(results, new Date(), { networkDown });
  const out = opt('--out');
  const json = opt('--json');
  if (out) writeFileSync(out, report);
  if (json) writeFileSync(json, JSON.stringify({ summary: { ...summarise(results), networkDown }, results }, null, 2) + '\n');
  process.stdout.write(report.split('\n')[0] + '\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
