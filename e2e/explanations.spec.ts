import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { fresh } from './helpers';

// The Complexity chapter of the Algorithms course carries one explain block (index 0).
test('an explanation shows in the notebook with its question and self-assessment, and can be removed', async ({ page }) => {
  await fresh(page);
  await page.goto('notebook');
  await expect(page.locator('main')).toBeVisible();
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open('optimal-learning', 1);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = db.transaction('records', 'readwrite');
    tx.objectStore('records').put({
      key: 'explanations/algorithms:complexity:0', collection: 'explanations', id: 'algorithms:complexity:0',
      value: { courseId: 'algorithms', chapterId: 'complexity', index: 0, text: 'More data means proportionally more steps.', level: 1, savedAt: new Date().toISOString() },
      updatedAt: Date.now(),
    });
    await new Promise<void>(r => (tx.oncomplete = () => r()));
  });
  await page.reload();

  const section = page.locator('section[aria-labelledby="nb-xp"]');
  await expect(section).toContainText('More data means proportionally more steps.');
  await expect(section).toContainText('O(n)');            // the question, read from the chapter
  await expect(section).toContainText('Partly');          // the self-assessment
  await expect(section.getByRole('link', { name: /open in the chapter/i })).toHaveAttribute('href', /courses\/algorithms#complexity/);

  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(axe.violations.map(v => `${v.id} (${v.nodes.length})`)).toEqual([]);

  await section.getByRole('button', { name: /delete explanation/i }).click();
  await expect(section).toHaveCount(0);
  await page.reload();
  await expect(page.locator('section[aria-labelledby="nb-xp"]')).toHaveCount(0);
});

test('the notebook shows the question of an explanation in French too (dark)', async ({ page }) => {
  await fresh(page, 'fr', 'dark');
  await page.goto('notebook');
  await expect(page.locator('main')).toBeVisible();
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open('optimal-learning', 1);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = db.transaction('records', 'readwrite');
    tx.objectStore('records').put({
      key: 'explanations/algorithms:complexity:0', collection: 'explanations', id: 'algorithms:complexity:0',
      value: { courseId: 'algorithms', chapterId: 'complexity', index: 0, text: 'Plus de données, plus d’étapes.', savedAt: new Date().toISOString() },
      updatedAt: Date.now(),
    });
    await new Promise<void>(r => (tx.oncomplete = () => r()));
  });
  await page.reload();
  const section = page.locator('section[aria-labelledby="nb-xp"]');
  await expect(section).toContainText('Avec vos mots');
  await expect(section).toContainText('Pas encore évalué');
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(axe.violations.map(v => `${v.id} (${v.nodes.length})`)).toEqual([]);
});
