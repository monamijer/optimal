import { expect, test } from '@playwright/test';
import { fresh, openFirstChapter } from './helpers';

/** Selects the first paragraph of the chapter with a triple click, like a learner would with the mouse. */
async function selectFirstParagraph(page: import('@playwright/test').Page): Promise<string> {
  // A short paragraph of the chapter body (selections longer than 600 characters are ignored on purpose).
  const p = page.locator('section.doc-section p').filter({ hasText: /^.{40,400}$/s }).first();
  await p.scrollIntoViewIfNeeded();
  await p.click({ clickCount: 3 });
  return ((await p.textContent()) ?? '').trim().slice(0, 30);
}

test('a highlight with a note is painted, survives a reload and appears in the notebook', async ({ page }) => {
  await fresh(page);
  await openFirstChapter(page);
  const start = await selectFirstParagraph(page);
  await page.getByRole('toolbar').getByRole('button', { name: /note/i }).click();
  await page.locator('#hl-note').fill('My own words about this');
  await page.getByRole('button', { name: /^save$/i }).click();
  await expect(page.locator('mark.hl').first()).toBeVisible();

  await page.reload();
  await expect(page.locator('mark.hl').first()).toBeVisible();

  await page.goto('notebook');
  await expect(page.getByLabel(/note for this passage/i)).toHaveValue('My own words about this');
  await expect(page.locator('main')).toContainText(start.slice(0, 15));
});
