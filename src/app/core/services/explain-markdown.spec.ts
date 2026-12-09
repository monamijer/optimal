import { EXPLAIN_MAX, parseExplain, renderExplain } from './explain-markdown';

describe('explain blocks', () => {
  const src = 'Explain why a hash table lookup is fast.\n---\nThe key is hashed to a bucket index.\n\nCollisions are rare.';

  it('splits the prompt and the model answer on the separator line', () => {
    expect(parseExplain(src)).toEqual({ prompt: 'Explain why a hash table lookup is fast.', model: 'The key is hashed to a bucket index.\n\nCollisions are rare.' });
  });

  it('rejects blocks without separator or with an empty side', () => {
    expect(parseExplain('only a prompt')).toBeNull();
    expect(parseExplain('---\nmodel')).toBeNull();
    expect(parseExplain('prompt\n---\n  ')).toBeNull();
  });

  it('renders a form with the model answer hidden until the learner wrote something', () => {
    const html = renderExplain(src, k => k, 2) ?? '';
    expect(html).toContain('data-xi="2"');
    expect(html).toContain(`maxlength="${EXPLAIN_MAX}"`);
    expect(html).toMatch(/<div class="xp-after" hidden>/);
    expect(html.indexOf('hash table lookup')).toBeLessThan(html.indexOf('xp-after'));
    expect(html.indexOf('The key is hashed')).toBeGreaterThan(html.indexOf('xp-after'));
    expect((html.match(/class="xp-rate"/g) ?? []).length).toBe(3);
  });

  it('leaves invalid blocks to the default renderer', () => {
    expect(renderExplain('no separator')).toBeNull();
  });
});
