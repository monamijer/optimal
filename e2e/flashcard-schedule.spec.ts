import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fresh } from './helpers';

const intro = readFileSync('public/courses/algorithms/introduction.md', 'utf8');
const blocks = (md: string) => [...md.matchAll(/```quiz\n([\s\S]*?)```/g)].map(m => m[1]);
const quizzes = blocks(intro);
const introFr = blocks(readFileSync('public/courses/algorithms/introduction.fr.md', 'utf8'));
/** First line of a quiz block, in the page language: the text of the card front. */
const question = (i: number, lang: 'en' | 'fr') => (lang === 'fr' ? introFr : quizzes)[i].split('\n')[0].replace(/`/g, '').slice(0, 40);

/** Answers every quiz of the Introduction correctly, so its questions become cards. */
async function passIntroduction(page: Page): Promise<void> {
  await page.goto('courses/algorithms');
  const forms = page.locator('form.quiz');
  await expect(forms).toHaveCount(quizzes.length);
  for (let i = 0; i < quizzes.length; i++) {
    const options = quizzes[i].split('\n').filter(l => /^- \[[ x]\]/.test(l));
    const form = forms.nth(i);
    await form.scrollIntoViewIfNeeded();
    for (let o = 0; o < options.length; o++) if (options[o].startsWith('- [x]')) await form.locator('input').nth(o).check();
    await form.locator('.quiz-check').click();
    await expect(form.locator('input').first()).toBeDisabled();
  }
}

/** Writes one rating per card; `daysAgo` and `streak` decide when it is due. */
async function seedRatings(page: Page, ratings: { index: number; level: number; streak: number; daysAgo: number }[]): Promise<void> {
  await page.evaluate(async list => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open('optimal-learning', 1);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = db.transaction('records', 'readwrite');
    for (const x of list) {
      const id = `algorithms:introduction:${x.index}`;
      tx.objectStore('records').put({
        key: `flashcards/${id}`, collection: 'flashcards', id,
        value: { courseId: 'algorithms', chapterId: 'introduction', index: x.index, level: x.level, at: new Date(Date.now() - x.daysAgo * 86_400_000).toISOString(), times: 1, streak: x.streak },
        updatedAt: Date.now(),
      });
    }
    await new Promise<void>(r => (tx.oncomplete = () => r()));
  }, ratings);
}

for (const [lang, theme, dueText] of [['en', 'light', '1 due for review today.'], ['fr', 'dark', '1 à revoir aujourd’hui.']] as const) {
  test(`flashcards (${lang}, ${theme}): the card due for review comes first and the deck shows how many are due`, async ({ page }) => {
    await fresh(page, lang, theme);
    await passIntroduction(page);
    // Card 1: "almost" 3 days ago, due after 2 days, so due. Card 0: "knew it" yesterday (streak 2), due in 6 days.
    // The others: "knew it" now (streak 4), due in 30 days.
    await seedRatings(page, quizzes.map((_, index) => index === 1
      ? { index, level: 1, streak: 0, daysAgo: 3 }
      : index === 0 ? { index, level: 2, streak: 2, daysAgo: 1 } : { index, level: 2, streak: 4, daysAgo: 0 }));
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('flashcards');
    const deck = page.locator('.fc-decks li', { hasText: /algorithms|algorithmes/i }).first();
    await expect(deck.locator('.fc-due')).toHaveText(dueText);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations.map(v => v.id)).toEqual([]);

    await deck.getByRole('link').click();
    await expect(page.locator('.fc-front')).toContainText(question(1, lang));
    await page.getByRole('button').filter({ hasText: /show|reveal|voir|afficher/i }).first().click();
    await page.locator('.fc-rate-btn').nth(2).click();
    await expect(page.locator('.fc-front')).toContainText(question(0, lang));
  });
}
