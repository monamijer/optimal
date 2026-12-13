import { isRealDay, parseResources, renderResources, safeHttpsUrl } from './resources-markdown';

const ok = `- title: Installation guide
  url: https://wiki.archlinux.org/title/Installation_guide
  source: archwiki
  kind: reference
  why: The official step list.
  checked: 2026-12-13
- title: A talk about init
  url: https://www.youtube.com/watch?v=abc
  source: youtube
  kind: detour
  why: Why init systems exist.
  checked: 2026-12-01`;

describe('resources block', () => {
  it('parses valid entries and keeps colons inside values', () => {
    const { items, errors } = parseResources(ok);
    expect(errors).toEqual([]);
    expect(items.length).toBe(2);
    expect(items[0].host).toBe('wiki.archlinux.org');
    expect(items[1].url).toBe('https://www.youtube.com/watch?v=abc');
  });

  it('rejects non-https, credentials and unreadable links', () => {
    expect(safeHttpsUrl('http://example.com')).toBeNull();
    expect(safeHttpsUrl('javascript:alert(1)')).toBeNull();
    expect(safeHttpsUrl('https://user:pw@example.com')).toBeNull();
    expect(safeHttpsUrl('not a url')).toBeNull();
    expect(safeHttpsUrl('https://example.com/a')?.host).toBe('example.com');
  });

  it('checks real calendar days', () => {
    expect(isRealDay('2026-12-13')).toBeTrue();
    expect(isRealDay('2026-02-30')).toBeFalse();
    expect(isRealDay('13/12/2026')).toBeFalse();
  });

  it('reports missing, unknown and repeated fields and unreadable lines', () => {
    const { items, errors } = parseResources('- title: A\n  url: https://a.org\n  source: nope\n  kind: tutorial\n  checked: 2026-13-01\n  junk\n  title: B');
    expect(items).toEqual([]);
    const all = errors.join('|');
    expect(all).toContain('unreadable line');
    expect(all).toContain('field "title" is repeated');
    expect(all).toContain('"why" is missing');
    expect(all).toContain('unknown source "nope"');
    expect(all).toContain('"checked" must be a real day');
  });

  it('renders escaped text, a safe link and translated labels', () => {
    const html = renderResources(ok.replace('Installation guide', 'Guide <b>x</b> & "y"'), k => `[${k}]`)!;
    expect(html).toContain('class="resources"');
    expect(html).toContain('Guide &lt;b&gt;x&lt;/b&gt; &amp; &quot;y&quot;');
    expect(html).not.toContain('<b>');
    expect(html).toContain('href="https://wiki.archlinux.org/title/Installation_guide"');
    expect(html).toContain('[res.kind.detour]');
    expect(html).toContain('[res.src.youtube]');
    expect(html).toContain('<time datetime="2026-12-13">2026-12-13</time>');
  });

  it('renders nothing for a block with any problem', () => {
    expect(renderResources('- title: A')).toBeNull();
    expect(renderResources('')).toBeNull();
  });
});
