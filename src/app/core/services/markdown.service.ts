import { toSlug } from './slug';
import { Injectable, inject } from '@angular/core';
import { I18nService } from '../i18n/i18n.service';
import { marked } from "marked";
import DOMPurify from "dompurify"
import { renderQuiz } from "./quiz-markdown";
import { renderFlashcard } from "./flashcard-markdown";
import { renderExplain } from "./explain-markdown";
import { renderResources } from "./resources-markdown";
import { ParsedExercise, parseExercise, renderExercise } from './exercise-markdown';

/**
 * Links of the "resources" block leave Optimal: they open in a new tab and never pass the opener along.
 * `target` is not kept by DOMPurify, so it is added after sanitising, for those links only.
 */
let resourceLinksHooked = false;
function hookResourceLinks(): void {
  if (resourceLinksHooked) return;
  resourceLinksHooked = true;
  DOMPurify.addHook('afterSanitizeAttributes', (node: any) => {
    if (node.nodeName === 'A' && node.classList?.contains('res-link')) {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }
  });
}

@Injectable({
  providedIn: 'root'
})
export class MarkdownService {
  private i18n = inject(I18nService);
  /** Position of the next quiz block while a chapter is being rendered. */
  private quizIndex = 0;
  private exerciseIndex = 0;
  private explainIndex = 0;

  constructor(){
    hookResourceLinks();
    marked.setOptions({
      async: false
    });
    const renderer = new marked.Renderer();

    renderer.heading = (heading)=>{
      const text = heading.tokens
        .filter((t: any)=> t.type === 'text')
        .map((t:any)=> t.text)
        .join('');
      const id = this.toSlug(text);
      return `<h${heading.depth} id="${id}">${text}</h${heading.depth}>`;

    };
    // Fenced block "quiz" becomes an interactive question; any other block is rendered as usual
    const defaultCode = renderer.code.bind(renderer);
    renderer.code = (code) =>
      (code.lang === 'quiz' ? renderQuiz(code.text, k => this.i18n.t(k), this.quizIndex++) : null) ??
      (code.lang === 'flashcard' ? renderFlashcard(code.text, k => this.i18n.t(k)) : null) ??
      (code.lang === 'explain' ? renderExplain(code.text, k => this.i18n.t(k), this.explainIndex++) : null) ??
      (code.lang === 'resources' ? renderResources(code.text, k => this.i18n.t(k)) : null) ??
      (code.lang === 'exercise' ? renderExercise(code.text, k => this.i18n.t(k), this.exerciseIndex++) : null) ??
      // Long lines scroll sideways: the block must be reachable with the keyboard. A copy button sits above each block.
      this.codeBlock(defaultCode(code).replace(/^<pre/, '<pre tabindex="0"'));
    // A wide table scrolls sideways inside its own region instead of widening the page; the region is reachable with the keyboard.
    // `function`, not an arrow: marked calls the override with the real renderer as `this` (it holds the parser).
    const i18n = this.i18n;
    renderer.table = function (this: any, table) {
      return `<div class="table-wrap" role="region" tabindex="0" aria-label="${i18n.t('md.table')}">${marked.Renderer.prototype.table.call(this, table)}</div>`;
    };
    marked.use({ renderer });
  }
  toSlug(text: string): string {
    return toSlug(text);
  }
    /** `quizBase` is the position of the first quiz of `content` in its chapter (used when only some quizzes are shown). */
    parse(content: string, quizBase = 0, exerciseBase = 0): string{
      this.quizIndex = quizBase;
      this.exerciseIndex = exerciseBase;
      this.explainIndex = 0;
      const raw = marked.parse(content) as string;
      return DOMPurify.sanitize(raw, {
        ADD_ATTR: ['id']
      });
    }
    /** Sources of the quiz blocks of a chapter, in order (their position is their identity). */
    extractQuizzes(content: string): string[] {
      return marked.lexer(content)
        .filter((t: any) => t.type === 'code' && t.lang === 'quiz')
        .map((t: any) => t.text as string);
    }
    /** Sources of the explain blocks of a chapter, in order (their position is their identity). */
    extractExplanations(content: string): string[] {
      return marked.lexer(content)
        .filter((t: any) => t.type === 'code' && t.lang === 'explain')
        .map((t: any) => t.text as string);
    }
    /** Sources of the flashcard blocks of a chapter, in order (their position is their identity). */
    extractFlashcards(content: string): string[] {
      return marked.lexer(content)
        .filter((t: any) => t.type === 'code' && t.lang === 'flashcard')
        .map((t: any) => t.text as string);
    }
    /** The exercises of a chapter, in order (the same order as the forms rendered by `parse`). */
    extractExercises(content: string): (ParsedExercise | null)[] {
      return marked.lexer(content)
        .filter((t: any) => t.type === 'code' && t.lang === 'exercise')
        .map((t: any) => parseExercise(t.text as string));
    }
  /** Wraps a rendered code block with its copy button. The label is a CSS pseudo-element, so it never becomes page text. */
  private codeBlock(pre: string): string {
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    return `<div class="code-block"><button type="button" class="code-copy" data-label="${esc(this.i18n.t('code.copy'))}" aria-label="${esc(this.i18n.t('code.aria'))}"></button>${pre}<span class="visually-hidden code-status" role="status"></span></div>`;
  }

    getHeadings(content: string){
      const tokens = marked.lexer(content);
      return tokens
        .filter(t=>t.type==='heading')
        .map((t: any)=>({
          id: this.toSlug(t.text),
          text: t.text,
          level: t.depth
        }));
    }
}
