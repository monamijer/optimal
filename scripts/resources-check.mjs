/**
 * Build-time checks for the "resources" blocks of a chapter (the app side is
 * src/app/core/services/resources-markdown.ts; scripts/resources-check.test.mjs keeps both lists identical).
 */
export const RESOURCE_SOURCES = ['archwiki', 'wikipedia', 'manpage', 'github', 'stackoverflow', 'askubuntu', 'reddit', 'youtube', 'sourceforge', 'book', 'blog', 'other'];
export const RESOURCE_KINDS = ['reference', 'tutorial', 'discussion', 'video', 'detour'];
export const STALE_DAYS = 180;
const FIELDS = ['title', 'url', 'source', 'kind', 'why', 'checked'];
const TITLE_MAX = 120;
const WHY_MAX = 300;

/** A badge must not lie: for sources with a known home, the link has to go there (book, blog and other are free). */
const HOSTS = {
  archwiki: h => h === 'wiki.archlinux.org',
  wikipedia: h => /(^|\.)wikipedia\.org$/.test(h),
  manpage: h => ['man.archlinux.org', 'man7.org', 'manpages.debian.org'].includes(h),
  github: h => h === 'github.com' || h === 'gist.github.com',
  stackoverflow: h => h === 'stackoverflow.com',
  askubuntu: h => h === 'askubuntu.com',
  reddit: h => /(^|\.)reddit\.com$/.test(h),
  youtube: h => ['www.youtube.com', 'youtube.com', 'm.youtube.com', 'youtu.be'].includes(h),
  sourceforge: h => /(^|\.)sourceforge\.net$/.test(h),
};

const isRealDay = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;

/** `errors` stop the build; `warnings` do not (a stale "checked" day means the page needs a new human look). */
export function checkResourceBlocks(source, now = new Date()) {
  const errors = [];
  const warnings = [];
  for (const block of source.matchAll(/```resources\n([\s\S]*?)```/g)) {
    const entries = [];
    for (const line of block[1].replace(/\r/g, '').split('\n')) {
      if (!line.trim()) continue;
      const start = /^-\s+([a-z]+):\s*(.*)$/.exec(line);
      const more = /^\s+([a-z]+):\s*(.*)$/.exec(line);
      const m = start ?? more;
      if (!m) { errors.push(`resources: unreadable line "${line.trim().slice(0, 60)}"`); continue; }
      if (start) entries.push({});
      if (!entries.length) { errors.push('resources: a field comes before the first "- " entry'); continue; }
      const entry = entries[entries.length - 1];
      if (!FIELDS.includes(m[1])) { errors.push(`resources entry ${entries.length}: unknown field "${m[1]}"`); continue; }
      if (m[1] in entry) { errors.push(`resources entry ${entries.length}: field "${m[1]}" is repeated`); continue; }
      entry[m[1]] = m[2].trim();
    }
    if (!entries.length) errors.push('resources: the block has no entry');
    entries.forEach((e, i) => {
      const where = `resources entry ${i + 1}`;
      for (const f of FIELDS) if (!e[f]) errors.push(`${where}: "${f}" is missing`);
      if (e.title && e.title.length > TITLE_MAX) errors.push(`${where}: "title" is longer than ${TITLE_MAX} characters`);
      if (e.why && e.why.length > WHY_MAX) errors.push(`${where}: "why" is longer than ${WHY_MAX} characters`);
      let host = '';
      if (e.url) {
        try {
          const u = new URL(e.url);
          if (u.protocol !== 'https:' || !u.hostname || u.username || u.password) throw new Error('bad');
          host = u.hostname.replace(/^www\./, '');
        } catch { errors.push(`${where}: "url" must be a valid https link without credentials`); }
      }
      if (e.source && !RESOURCE_SOURCES.includes(e.source)) errors.push(`${where}: unknown source "${e.source}"`);
      else if (e.source && host && HOSTS[e.source] && !HOSTS[e.source](host)) errors.push(`${where}: source "${e.source}" does not match the host "${host}"`);
      if (e.kind && !RESOURCE_KINDS.includes(e.kind)) errors.push(`${where}: unknown kind "${e.kind}"`);
      if (e.checked) {
        if (!isRealDay(e.checked)) errors.push(`${where}: "checked" must be a real day written YYYY-MM-DD`);
        else {
          const days = (now.getTime() - Date.parse(`${e.checked}T00:00:00Z`)) / 86400000;
          if (days < -1) errors.push(`${where}: "checked" is in the future`);
          else if (days > STALE_DAYS) warnings.push(`${where} ("${e.title ?? ''}"): last checked ${e.checked}, over ${STALE_DAYS} days ago; open the page again and update the day`);
        }
      }
    });
  }
  return { errors, warnings };
}
