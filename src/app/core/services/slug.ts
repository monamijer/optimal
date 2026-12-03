/**
 * Heading text to anchor id: lower case, accents and punctuation removed, spaces to dashes.
 * Kept apart from MarkdownService so code that only needs ids (search) does not pull the Markdown
 * renderer and its sanitizer into the initial bundle.
 */
export function toSlug(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}
