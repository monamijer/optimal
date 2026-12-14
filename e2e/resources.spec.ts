import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import { fresh } from './helpers';

const BLOCK = [
  '```resources',
  '- title: Installation guide',
  '  url: https://wiki.archlinux.org/title/Installation_guide',
  '  source: archwiki',
  '  kind: reference',
  '  why: The official step list.',
  '  checked: 2026-12-13',
  '- title: A very long title that has to wrap on a narrow screen without widening the whole page at all',
  '  url: https://example.org/a/very/long/path/that/keeps/going/and/going/and/going/without/any/break/at/all/really',
  '  source: blog',
  '  kind: detour',
  '  why: Why init systems exist.',
  '  checked: 2026-12-01',
  '```',
].join('\n');

/** The real chapters carry no resources block yet: add one to the first chapter, as the course files will. */
async function withBlock(page: Page, block: string): Promise<void> {
  await page.route('**/courses/algorithms/introduction*.md', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()) + '\n\n' + block + '\n' });
  });
}

test('a resources block lists links that open in a new tab, with no overflow at 320px and axe clean (EN light)', async ({ page }) => {
  await fresh(page);
  await withBlock(page, BLOCK);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('courses/algorithms');
  const block = page.locator('aside.resources');
  await block.scrollIntoViewIfNeeded();
  await expect(block).toContainText('Further reading');
  const first = block.locator('.res-link').first();
  await expect(first).toHaveAttribute('href', 'https://wiki.archlinux.org/title/Installation_guide');
  await expect(first).toHaveAttribute('target', '_blank');
  await expect(first).toHaveAttribute('rel', /noopener/);
  await expect(first).toHaveAttribute('rel', /noreferrer/);
  await expect(block.locator('.res-detour .res-kind')).toHaveText('Detour');
  await expect(block.locator('.res-item').first()).toContainText('ArchWiki');
  await expect(block.locator('.res-item').first()).toContainText('wiki.archlinux.org');
  await expect(block.locator('time').first()).toHaveAttribute('datetime', '2026-12-13');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const axe = await new AxeBuilder({ page }).include('aside.resources').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(axe.violations.map(v => `${v.id} (${v.nodes.length})`)).toEqual([]);
});

test('labels follow the language and the dark theme stays accessible (FR dark)', async ({ page }) => {
  await fresh(page, 'fr', 'dark');
  await withBlock(page, BLOCK);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('courses/algorithms');
  const block = page.locator('aside.resources');
  await block.scrollIntoViewIfNeeded();
  await expect(block).toContainText('Pour aller plus loin');
  await expect(block.locator('.res-detour .res-kind')).toHaveText('Détour');
  await expect(block.locator('.res-checked').first()).toContainText('Vérifié le');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const axe = await new AxeBuilder({ page }).include('aside.resources').withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(axe.violations.map(v => `${v.id} (${v.nodes.length})`)).toEqual([]);
});

test('a block with an unsafe link is not turned into a list and produces no javascript: link', async ({ page }) => {
  await fresh(page);
  await withBlock(page, BLOCK.replace('https://wiki.archlinux.org/title/Installation_guide', 'javascript:alert(1)'));
  await page.goto('courses/algorithms');
  await expect(page.locator('.course-main h2, .course-main h1').first()).toBeVisible();
  await expect(page.locator('aside.resources')).toHaveCount(0);
  await expect(page.locator('.course-main a[href^="javascript:"]')).toHaveCount(0);
});
