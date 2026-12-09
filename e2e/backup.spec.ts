import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { answerFirstQuiz, fresh, openFirstChapter } from './helpers';

test('export, clear the browser data, import: quiz answer and progress come back', async ({ page }, info) => {
  await fresh(page);
  await openFirstChapter(page);
  await answerFirstQuiz(page);
  await expect(page.locator('form.quiz').first().locator('input').first()).toBeDisabled();

  await page.goto('backup');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /download/i }).click();
  const file = info.outputPath('backup.json');
  await (await download).saveAs(file);
  const json = JSON.parse(await readFile(file, 'utf8'));
  expect(Object.keys(json.data ?? json.collections ?? json).length).toBeGreaterThan(0);

  // Wipe everything the app stored, as clearing site data would.
  await page.evaluate(async () => {
    for (const db of await indexedDB.databases()) if (db.name) indexedDB.deleteDatabase(db.name);
  });
  await page.goto('courses/algorithms');
  await expect(page.locator('form.quiz').first().locator('input').first()).toBeEnabled();

  await page.goto('backup');
  await page.locator('input[type=file]').setInputFiles(file);
  await page.getByRole('radio', { name: /replace/i }).check();
  await page.getByRole('button', { name: /^import/i }).click();
  await expect(page.locator('.message')).toBeVisible();

  await page.goto('courses/algorithms');
  await expect(page.locator('form.quiz').first().locator('input').first()).toBeDisabled();
});
