import { expect, Page } from '@playwright/test';

/** Starts every test in English and light mode, in a fresh browser profile (nothing stored). */
export async function fresh(page: Page, lang: 'en' | 'fr' = 'en', theme: 'light' | 'dark' = 'light'): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(([l, t]) => {
    try {
      if (!sessionStorage.getItem('e2e-init')) {
        localStorage.setItem('optimal_lang', l);
        localStorage.setItem('theme', t);
        sessionStorage.setItem('e2e-init', '1');
      }
    } catch { /* storage unavailable */ }
  }, [lang, theme]);
  return errors;
}

/** Waits for the first chapter of a course to be rendered. */
export async function openFirstChapter(page: Page, course = 'algorithms'): Promise<void> {
  await page.goto(`courses/${course}`);
  await expect(page.locator('.course-main h2, .course-main h1').first()).toBeVisible();
}

/** Answers the first quiz of the chapter with its first option and checks it. */
export async function answerFirstQuiz(page: Page): Promise<void> {
  const quiz = page.locator('form.quiz').first();
  await quiz.scrollIntoViewIfNeeded();
  await quiz.locator('input').first().check();
  await quiz.locator('.quiz-check').click();
}
