import { TestBed } from '@angular/core/testing';
import { toSlug } from './slug';
import { MarkdownService } from './markdown.service';

describe('toSlug', () => {
  it('lowercases, strips accents and punctuation, and joins words with dashes', () => {
    expect(toSlug('Étape zéro : le compilateur')).toBe('etape-zero-le-compilateur');
    expect(toSlug('  Pointers to functions  ')).toBe('pointers-to-functions');
    expect(toSlug('printf() & scanf()')).toBe('printf-scanf');
    expect(toSlug('Types de base')).toBe('types-de-base');
  });

  it('gives the same ids as MarkdownService, which the anchors of course pages rely on', () => {
    const md = TestBed.inject(MarkdownService);
    for (const t of ['Un exemple avancé : comment fonctionne malloc', 'Types de base et leurs tailles', 'assert : dire ce qui doit être vrai', 'C99 / C11 — what changed?']) {
      expect(md.toSlug(t)).toBe(toSlug(t));
    }
  });
});
