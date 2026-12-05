import { Injectable } from '@angular/core';
import type { HLJSApi } from 'highlight.js';

/** Language names used in the course fences, mapped to the highlight.js modules loaded on demand. */
const LANGUAGES: Record<string, () => Promise<{ default: unknown }>> = {
  c: () => import('highlight.js/lib/languages/c'),
  sql: () => import('highlight.js/lib/languages/sql'),
  bash: () => import('highlight.js/lib/languages/bash'),
  php: () => import('highlight.js/lib/languages/php'),
  javascript: () => import('highlight.js/lib/languages/javascript'),
  html: () => import('highlight.js/lib/languages/xml'),
};

/**
 * Colors code blocks in place. highlight.js and each language are separate lazy chunks,
 * so a page without code (or in a language we do not color) downloads nothing.
 * The code text is already escaped by the Markdown renderer; highlight.js only wraps tokens in <span>s.
 */
@Injectable({ providedIn: 'root' })
export class SyntaxHighlightService {
  private core?: Promise<HLJSApi>;
  private registered = new Set<string>();

  async highlight(root: HTMLElement): Promise<void> {
    const wanted = new Map<HTMLElement, string>();
    root.querySelectorAll<HTMLElement>('pre code[class*="language-"]:not([data-highlighted])').forEach(el => {
      const lang = /(?:^|\s)language-([\w-]+)/.exec(el.className)?.[1];
      if (lang && lang in LANGUAGES) wanted.set(el, lang);
    });
    if (wanted.size === 0) return;
    const hljs = await this.load();
    for (const lang of new Set(wanted.values())) await this.register(hljs, lang);
    wanted.forEach((_, el) => { if (el.isConnected) hljs.highlightElement(el); });
  }

  private load(): Promise<HLJSApi> {
    return (this.core ??= import('highlight.js/lib/core').then(m => m.default));
  }

  private async register(hljs: HLJSApi, lang: string): Promise<void> {
    if (this.registered.has(lang)) return;
    const mod = await LANGUAGES[lang]();
    hljs.registerLanguage(lang, mod.default as Parameters<HLJSApi['registerLanguage']>[1]);
    this.registered.add(lang);
  }
}
