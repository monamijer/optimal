import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fresh } from './helpers';

const intro = readFileSync('public/courses/algorithms/introduction.md', 'utf8');
const quizzes = [...intro.matchAll(/```quiz\n([\s\S]*?)```/g)].map(m => m[1]);

/** Answers the Introduction quizzes so the Algorithms course counts as started (the goals show on a started dashboard). */
async function startAlgorithms(page: Page): Promise<void> {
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

const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

for (const [lang, theme, texts] of [
  ['en', 'light', { title: 'Finish a course by a date', set: 'Set goal', left: /chapters? left/, days: /28 days left/, pace: /a week/, remove: 'Remove goal' }],
  ['fr', 'dark', { title: 'Terminer un cours avant une date', set: 'Fixer l’objectif', left: /chapitres? restants?/, days: /28 jours restants/, pace: /par semaine/, remove: 'Supprimer l’objectif' }],
] as const) {
  test(`course goal (${lang}, ${theme}): set a date, see the pace, keep it after a reload, remove it`, async ({ page }) => {
    await fresh(page, lang, theme);
    await startAlgorithms(page);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('dashboard');
    const section = page.locator('section[aria-labelledby="cgoal-h"]');
    await expect(section.getByRole('heading', { name: texts.title })).toBeVisible();

    // A date in the past is refused with a message, nothing is stored.
    await section.locator('#cgoal-day').fill(inDays(-1));
    await section.getByRole('button', { name: texts.set }).click();
    await expect(section.getByRole('alert')).toBeVisible();
    await expect(section.locator('li')).toHaveCount(0);

    await section.locator('#cgoal-course').selectOption('algorithms');
    await section.locator('#cgoal-day').fill(inDays(28));
    await section.getByRole('button', { name: texts.set }).click();
    const item = section.locator('li');
    await expect(item).toHaveCount(1);
    await expect(item).toContainText(texts.left);
    await expect(item).toContainText(texts.days);
    await expect(item).toContainText(texts.pace);
    await expect(section.getByRole('alert')).toHaveCount(0);

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    const axe = await new AxeBuilder({ page }).include('section[aria-labelledby="cgoal-h"]').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axe.violations.map(v => `${v.id} (${v.nodes.length})`)).toEqual([]);

    await page.reload();
    await expect(page.locator('section[aria-labelledby="cgoal-h"] li')).toHaveCount(1);
    await page.locator('section[aria-labelledby="cgoal-h"]').getByRole('button', { name: texts.remove }).click();
    await expect(page.locator('section[aria-labelledby="cgoal-h"] li')).toHaveCount(0);
  });
}
