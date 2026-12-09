import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { fresh } from './helpers';

const ROUTES = ['', 'courses', 'courses/algorithms', 'dashboard', 'statistics', 'flashcards', 'notebook', 'weak-spots', 'backup'];

for (const [lang, theme] of [['en', 'light'], ['fr', 'dark']] as const) {
  for (const route of ROUTES) {
    test(`/${route || 'home'} loads without errors and has no accessibility violations (${lang}, ${theme})`, async ({ page }) => {
      const errors = await fresh(page, lang, theme);
      await page.goto(route);
      await expect(page.locator('main').first()).toBeVisible();
      await page.waitForLoadState('networkidle');
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
      expect(results.violations.map(v => `${v.id} (${v.nodes.length})`)).toEqual([]);
      expect(errors).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  }
}

test('a direct link to a course heading opens at that heading', async ({ page }) => {
  await fresh(page);
  await page.goto('courses/algorithms');
  const link = page.locator('.course-toc a').nth(2);
  const href = await link.getAttribute('href');
  expect(href).toMatch(/\/optimal\/courses\/algorithms#/);
  await page.goto(href!.replace('/optimal/', ''));
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
});
