import { expect, test } from '@playwright/test';
import { answerFirstQuiz, fresh, openFirstChapter } from './helpers';

test('the first quiz answer is official, shown with feedback, and still there after a reload', async ({ page }) => {
  await fresh(page);
  await openFirstChapter(page);
  await answerFirstQuiz(page);
  const quiz = page.locator('form.quiz').first();
  await expect(quiz.locator('.quiz-feedback, [role="status"]').first()).not.toBeEmpty();
  await expect(quiz.locator('input').first()).toBeDisabled();

  await page.reload();
  await expect(page.locator('form.quiz').first().locator('input').first()).toBeDisabled();
  await expect(page.locator('form.quiz').first().locator('input').first()).toBeChecked();
});
