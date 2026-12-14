/**
 * "Further reading" block inside a course (a fenced block with the language "resources"):
 *
 *   ```resources
 *   - title: Installation guide
 *     url: https://wiki.archlinux.org/title/Installation_guide
 *     source: archwiki
 *     kind: reference
 *     why: The official step list; read it after the lab.
 *     checked: 2026-12-13
 *   ```
 *
 * Every entry points to a page outside Optimal. The page is built from validated fields only: titles and reasons are
 * plain text (escaped), the link must be https, and nothing here stores anything in the browser.
 * The same rules are applied at build time by scripts/generate-catalog.mjs (a test keeps both lists identical).
 */
export const RESOURCE_SOURCES = ['archwiki', 'wikipedia', 'manpage', 'github', 'stackoverflow', 'askubuntu', 'reddit', 'youtube', 'sourceforge', 'book', 'blog', 'other'] as const;
export const RESOURCE_KINDS = ['reference', 'tutorial', 'discussion', 'video', 'detour'] as const;

export type ResourceSource = (typeof RESOURCE_SOURCES)[number];
export type ResourceKind = (typeof RESOURCE_KINDS)[number];

export interface ParsedResource {
  title: string;
  url: string;
  host: string;
  source: ResourceSource;
  kind: ResourceKind;
  why: string;
  /** Day (YYYY-MM-DD) on which the maintainer last opened the page and confirmed it still says what the chapter relies on. */
  checked: string;
}

export const RESOURCE_TITLE_MAX = 120;
export const RESOURCE_WHY_MAX = 300;

const FIELDS = ['title', 'url', 'source', 'kind', 'why', 'checked'] as const;

/** A real calendar day written YYYY-MM-DD. */
export function isRealDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** https only, a host, no credentials. Returns the normalised URL and its host, or null. */
export function safeHttpsUrl(value: string): { url: string; host: string } | null {
  let u: URL;
  try { u = new URL(value); } catch { return null; }
  if (u.protocol !== 'https:' || !u.hostname || u.username || u.password) return null;
  return { url: u.href, host: u.hostname };
}

/** Entries and the problems found; `items` holds only the valid entries. */
export function parseResources(source: string): { items: ParsedResource[]; errors: string[] } {
  const raw: Record<string, string>[] = [];
  const errors: string[] = [];
  for (const line of source.replace(/\r/g, '').split('\n')) {
    if (!line.trim()) continue;
    const start = /^-\s+([a-z]+):\s*(.*)$/.exec(line);
    const more = /^\s+([a-z]+):\s*(.*)$/.exec(line);
    const m = start ?? more;
    if (!m) { errors.push(`unreadable line: "${line.trim().slice(0, 60)}"`); continue; }
    if (start) raw.push({});
    if (!raw.length) { errors.push('a field comes before the first "- " entry'); continue; }
    const entry = raw[raw.length - 1];
    if (!(FIELDS as readonly string[]).includes(m[1])) { errors.push(`entry ${raw.length}: unknown field "${m[1]}"`); continue; }
    if (m[1] in entry) { errors.push(`entry ${raw.length}: field "${m[1]}" is repeated`); continue; }
    entry[m[1]] = m[2].trim();
  }
  if (!raw.length) errors.push('no entry');

  const items: ParsedResource[] = [];
  raw.forEach((e, i) => {
    const where = `entry ${i + 1}`;
    const bad: string[] = [];
    for (const f of FIELDS) if (!e[f]) bad.push(`${where}: "${f}" is missing`);
    if (e['title'] && e['title'].length > RESOURCE_TITLE_MAX) bad.push(`${where}: "title" is longer than ${RESOURCE_TITLE_MAX} characters`);
    if (e['why'] && e['why'].length > RESOURCE_WHY_MAX) bad.push(`${where}: "why" is longer than ${RESOURCE_WHY_MAX} characters`);
    const link = e['url'] ? safeHttpsUrl(e['url']) : null;
    if (e['url'] && !link) bad.push(`${where}: "url" must be a valid https link without credentials`);
    if (e['source'] && !(RESOURCE_SOURCES as readonly string[]).includes(e['source'])) bad.push(`${where}: unknown source "${e['source']}"`);
    if (e['kind'] && !(RESOURCE_KINDS as readonly string[]).includes(e['kind'])) bad.push(`${where}: unknown kind "${e['kind']}"`);
    if (e['checked'] && !isRealDay(e['checked'])) bad.push(`${where}: "checked" must be a real day written YYYY-MM-DD`);
    if (bad.length || !link) { errors.push(...bad); return; }
    items.push({ title: e['title'], url: link.url, host: link.host, source: e['source'] as ResourceSource, kind: e['kind'] as ResourceKind, why: e['why'], checked: e['checked'] });
  });
  return { items, errors };
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Null when the block has any problem: the author then sees the raw block (the catalogue check reports it at build time). */
export function renderResources(source: string, t: (key: string) => string = k => k): string | null {
  const { items, errors } = parseResources(source);
  if (errors.length || !items.length) return null;
  const rows = items
    .map(r =>
      `<li class="res-item res-${r.kind}">` +
      `<p class="res-head"><a class="res-link" href="${escape(r.url)}">${escape(r.title)}<span class="visually-hidden"> (${escape(t('res.newtab'))})</span></a></p>` +
      `<p class="res-meta"><span class="res-kind">${escape(t(`res.kind.${r.kind}`))}</span> <span class="res-src">${escape(t(`res.src.${r.source}`))}</span> <span class="res-host">${escape(r.host)}</span></p>` +
      `<p class="res-why">${escape(r.why)}</p>` +
      `<p class="res-checked">${escape(t('res.checked'))} <time datetime="${r.checked}">${r.checked}</time></p>` +
      `</li>`
    )
    .join('');
  return `<aside class="resources" aria-label="${escape(t('res.label'))}"><p class="res-title">${escape(t('res.label'))}</p><ul class="res-list">${rows}</ul></aside>`;
}
