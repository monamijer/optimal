import { TestBed } from '@angular/core/testing';
import { FR } from './fr';
import { EN } from './en';
import { I18nService } from './i18n.service';

describe('I18nService', () => {
  let i18n: I18nService;
  beforeEach(() => {
    localStorage.removeItem('optimal_lang');
    TestBed.configureTestingModule({});
    i18n = TestBed.inject(I18nService);
    i18n.setLang('fr');
  });

  it('every French key exists in English and vice versa', () => {
    const base = (dictionary: Record<string, string>) => Object.keys(dictionary).filter((key) => !key.endsWith('.one')).sort();
    expect(base(EN)).toEqual(base(FR));
  });

  it('translates, interpolates and falls back to the key', () => {
    expect(i18n.t('nav.courses')).toBe('Cours');
    i18n.setLang('en');
    expect(i18n.t('nav.courses')).toBe('Courses');
    expect(i18n.t('home.read', { n: 40 })).toBe('40% read');
    expect(i18n.t('no.such.key')).toBe('no.such.key');
  });

  it('formats numbers for the active locale and sets <html lang>', () => {
    expect(i18n.num(1_000_000)).toBe('1 000 000');
    i18n.setLang('en');
    expect(i18n.num(1_000_000)).toBe('1,000,000');
    expect(document.documentElement.lang).toBe('en');
  });

  it('cycles to the next language', () => {
    expect(i18n.nextLang()).toBe('en');
  });

  it('uses the singular for one completed chapter on the dashboard', () => {
    expect(i18n.t('dash.overall.of', { count: 1, done: 1, total: 46 })).toBe('1 chapitre terminé sur 46');
    expect(i18n.t('dash.chapters', { count: 1, done: 1, total: 9 })).toBe('1 chapitre sur 9');
    expect(i18n.t('dash.chapters', { count: 3, done: 3, total: 9 })).toBe('3 chapitres sur 9');
    i18n.setLang('en');
    expect(i18n.t('dash.overall.of', { count: 1, done: 1, total: 46 })).toBe('1 of 46 chapters done');
  });
});
