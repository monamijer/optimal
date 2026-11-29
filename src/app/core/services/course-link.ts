/** Chapter text may link to another course with a plain Markdown link such as `/courses/algorithms#arrays`. */
export function courseLink(href: string | null | undefined): string | null {
  if (!href || !/^\/courses\/[a-z0-9_-]+(\/[a-z0-9_-]+)?(#[\w-]*)?$/i.test(href)) return null;
  return href;
}
