import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { fresh } from './helpers';

for (const [theme, label] of [['light', 'light'], ['dark', 'dark']] as const) {
  test(`Linux fundamentals, chapter 1: quizzes, cards and further reading render (${label}, 320px, axe)`, async ({ page }) => {
    const errors = await fresh(page, 'en', theme);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('courses/linux_fundamentals');
    await expect(page.locator('.course-main h1').first()).toContainText('What Linux is');
    const block = page.locator('aside.resources');
    await block.scrollIntoViewIfNeeded();
    await expect(block.locator('.res-link')).toHaveCount(3);
    await expect(block.locator('.res-detour')).toHaveCount(1);
    for (const link of await block.locator('.res-link').all()) {
      await expect(link).toHaveAttribute('href', /^https:\/\//);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener/);
    }
    await expect(page.locator('form.quiz')).toHaveCount(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    const axe = await new AxeBuilder({ page }).include('.course-main').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(axe.violations.map(v => `${v.id} (${v.nodes.length})`)).toEqual([]);
    expect(errors).toEqual([]);
  });
}
