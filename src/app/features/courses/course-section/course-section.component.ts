import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input } from '@angular/core';
import { CourseSection } from '../models/courseSection.model';
import { MarkdownService } from '../../../core/services/markdown.service';
import type { ParsedExercise } from '../../../core/services/exercise-markdown';
import { ExerciseProgressService } from '../../../core/services/exercise-progress.service';
import { ExplanationService } from '../../../core/services/explanation.service';
import type { ExplainLevel } from '../../../core/services/explain-markdown';
import { SqlRunnerService } from '../../../core/services/sql-runner.service';
import { SqlTable, compareResults, isOrdered } from '../../../core/services/sql-compare';
import { isAcceptedAnswer } from '../../../core/services/exercise-markdown';
import { QuizReviewService } from '../../../core/services/quiz-review.service';
import { QuizAttemptService } from '../../../core/services/quiz-attempt.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { DomSanitizer } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { courseLink } from '../../../core/services/course-link';
import { SyntaxHighlightService } from '../../../core/services/syntax-highlight.service';

@Component({
  selector: 'app-course-section',
  imports: [],
  templateUrl: './course-section.component.html',
  styleUrl: './course-section.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CourseSectionComponent {
  private markdown = inject(MarkdownService);
  private i18n = inject(I18nService);
  private sanitizer = inject(DomSanitizer);
  private router = inject(Router);
  private review = inject(QuizReviewService);
  private attempts = inject(QuizAttemptService);
  private exProgress = inject(ExerciseProgressService);
  private explanations = inject(ExplanationService);
  private runner = inject(SqlRunnerService);
  private highlighter = inject(SyntaxHighlightService);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    // Color the code blocks (also after the chapter is rendered again, e.g. after a language change)
    effect(() => {
      this.html();
      setTimeout(() => void this.highlighter.highlight(this.host.nativeElement).catch(() => undefined));
    });
    // Mark the exercises already solved (also after the chapter is rendered again, e.g. after a language change)
    effect(() => {
      this.html();
      this.exProgress.all();
      setTimeout(() => this.markSolved());
    });
    // Put back the learner's own explanations (also after the chapter is rendered again, e.g. after a language change)
    effect(() => {
      this.html();
      this.i18n.lang();
      void this.explanations.ready.then(() => setTimeout(() => this.restoreExplanations()));
    });
    // Official quiz answers stay on screen after a reload and cannot be changed (chapter pages only).
    effect(() => {
      this.html();
      this.attempts.all();
      this.i18n.lang();
      if (this.scored()) setTimeout(() => this.restoreAnswers());
    });
  }

  /** Puts back the recorded answers of this chapter and clears forms whose round was replaced by a retake. */
  private restoreAnswers(): void {
    const courseId = this.courseId();
    if (!courseId) return;
    const chapterId = this.chapterId() ?? this.section().id;
    this.host.nativeElement.querySelectorAll<HTMLFormElement>('form.quiz').forEach(form => {
      const index = Number(form.dataset['qi'] ?? 0);
      const answer = this.attempts.answer(courseId, chapterId, index);
      if (answer) this.paintQuiz(form, answer.picked, true);
      else if (form.dataset['locked']) this.resetQuiz(form, false);
    });
  }

  /** Fills the explanation forms with what the learner already wrote; the model answer stays visible once an explanation exists. */
  private restoreExplanations(): void {
    const courseId = this.courseId();
    if (!courseId) return;
    const chapterId = this.chapterId() ?? this.section().id;
    this.host.nativeElement.querySelectorAll<HTMLFormElement>('form.explain').forEach(form => {
      const saved = this.explanations.get(courseId, chapterId, Number(form.dataset['xi'] ?? 0));
      if (!saved?.text) return;
      const input = form.querySelector<HTMLTextAreaElement>('.xp-input');
      if (input && input.value === '') input.value = saved.text;
      this.showExplainAfter(form, saved.level);
    });
  }

  private showExplainAfter(form: HTMLFormElement, level?: ExplainLevel): void {
    form.querySelector<HTMLElement>('.xp-after')?.removeAttribute('hidden');
    form.querySelectorAll<HTMLButtonElement>('.xp-rate').forEach(b =>
      b.setAttribute('aria-pressed', String(level !== undefined && Number(b.dataset['level']) === level)));
  }

  /** "Explain in your own words": the model answer appears only after the learner wrote something. */
  private onExplain(button: HTMLButtonElement, form: HTMLFormElement): void {
    const courseId = this.courseId();
    const chapterId = this.chapterId() ?? this.section().id;
    const index = Number(form.dataset['xi'] ?? 0);
    const status = form.querySelector<HTMLElement>('.xp-status');
    if (button.classList.contains('xp-rate')) {
      const level = Number(button.dataset['level']) as ExplainLevel;
      if (courseId) this.explanations.rate(courseId, chapterId, index, level);
      this.showExplainAfter(form, level);
      return;
    }
    const text = form.querySelector<HTMLTextAreaElement>('.xp-input')?.value ?? '';
    if (!text.trim()) {
      if (status) status.textContent = this.i18n.t('xp.empty');
      return;
    }
    if (courseId) this.explanations.save(courseId, chapterId, index, text);
    if (status) status.textContent = this.i18n.t(courseId ? 'xp.saved' : 'xp.shown');
    this.showExplainAfter(form, courseId ? this.explanations.get(courseId, chapterId, index)?.level : undefined);
  }

  private markSolved(): void {
    const courseId = this.courseId();
    if (!courseId) return;
    const chapterId = this.chapterId() ?? this.section().id;
    this.host.nativeElement.querySelectorAll<HTMLFormElement>('form.exercise').forEach(form => {
      form.classList.toggle('is-solved', this.exProgress.isSolved(courseId, chapterId, Number(form.dataset['ei'] ?? 0)));
    });
  }

  section = input.required<CourseSection>();
  /** When set, quiz results are recorded for spaced review. */
  courseId = input<string>();
  /** Chapter the quizzes belong to, when it differs from the section id (review page). */
  chapterId = input<string>();
  /** Position of the first quiz of this section's content in its chapter. */
  quizBase = input(0);
  /** Chapter page: the first answer to each quiz is official, stored, and cannot be changed. */
  scored = input(false);

  /** Quiz buttons live inside the (sanitised) chapter HTML, so they are handled here by delegation. */
  onClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const link = courseLink(target.closest('a')?.getAttribute('href'));
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && event.button === 0) {
      event.preventDefault();
      void this.router.navigateByUrl(link);
      return;
    }
    const copyButton = target.closest<HTMLButtonElement>('.code-copy');
    if (copyButton) {
      void this.copyCode(copyButton);
      return;
    }
    const xpButton = target.closest<HTMLButtonElement>('.xp-save, .xp-rate');
    const xpForm = xpButton?.closest<HTMLFormElement>('form.explain');
    if (xpButton && xpForm) {
      this.onExplain(xpButton, xpForm);
      return;
    }
    const exButton = target.closest<HTMLButtonElement>('.ex-check, .ex-run, .ex-hint-btn, .ex-reset, .ex-solution-btn');
    const exForm = exButton?.closest<HTMLFormElement>('form.exercise');
    if (exButton && exForm) {
      void this.onExercise(exButton, exForm);
      return;
    }
    const button = target.closest<HTMLButtonElement>('.quiz-check, .quiz-retry');
    const form = button?.closest<HTMLFormElement>('form.quiz');
    if (!button || !form) return;
    if (button.classList.contains('quiz-retry')) this.resetQuiz(form);
    else this.checkQuiz(form, button);
  }

  /** Copies exactly the code shown in the block next to the button, then confirms (visually and for screen readers). */
  private async copyCode(button: HTMLButtonElement): Promise<void> {
    const block = button.closest('.code-block');
    const pre = block?.querySelector('pre');
    const status = block?.querySelector<HTMLElement>('.code-status');
    if (!pre) return;
    const text = (pre.querySelector('code') ?? pre).textContent ?? '';
    const ok = await this.writeClipboard(text);
    const key = ok ? 'code.copied' : 'code.fail';
    button.dataset['label'] = this.i18n.t(ok ? 'code.copied' : 'code.failShort');
    button.classList.toggle('copied', ok);
    if (status) status.textContent = this.i18n.t(key);
    setTimeout(() => {
      button.dataset['label'] = this.i18n.t('code.copy');
      button.classList.remove('copied');
      if (status) status.textContent = '';
    }, 2000);
  }

  private async writeClipboard(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Insecure context or permission denied: fall back to a temporary selection.
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;top:0;left:-9999px';
      document.body.appendChild(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      area.remove();
      return ok;
    }
  }

  /** Code exercises: the SQL runs in a worker; the page only shows the verdict and the result table. */
  private async onExercise(button: HTMLButtonElement, form: HTMLFormElement): Promise<void> {
    const index = Number(form.dataset['ei'] ?? 0);
    const ex = this.markdown.extractExercises(this.section().content)[index];
    const out = form.querySelector<HTMLElement>('.ex-out')!;
    const input = form.querySelector<HTMLTextAreaElement | HTMLInputElement>('.ex-input')!;
    if (!ex) return;
    if (ex.kind === 'answer') {
      this.onAnswer(button, form, ex, input, index);
      return;
    }

    if (button.classList.contains('ex-reset')) {
      input.value = ex.starter;
      out.replaceChildren();
      return;
    }
    if (button.classList.contains('ex-hint-btn')) {
      this.showText(out, 'ex-note', ex.hint ?? '');
      return;
    }
    if (button.classList.contains('ex-solution-btn')) {
      input.value = ex.solution;
      out.replaceChildren();
      this.showText(out, 'ex-note', this.i18n.t('ex.solutionShown'));
      return;
    }

    const check = button.classList.contains('ex-check');
    const sql = input.value.trim();
    if (!sql) { this.showText(out, 'ex-bad', this.i18n.t('ex.empty')); return; }
    this.showText(out, 'ex-note', this.i18n.t('ex.running'));
    form.querySelectorAll('button').forEach(b => (b.disabled = true));
    try {
      const setup = await this.runner.expandSetup(this.courseId() ?? '', ex.setup);
      const res = await this.runner.run({ setup, learner: sql, solution: check ? ex.solution : undefined, check: ex.check });
      out.replaceChildren();
      if (res.learner.error) {
        this.showText(out, 'ex-bad', this.i18n.t('ex.error', { msg: res.learner.error }));
        if (check) this.recordExercise(form, index, false);
        return;
      }
      const table = res.learner.table ?? null;
      if (check) {
        const verdict = compareResults(res.solution?.table ?? null, table, isOrdered(ex.check ?? ex.solution));
        this.recordExercise(form, index, verdict.ok);
        if (verdict.ok) {
          this.showText(out, 'ex-good', this.i18n.t('ex.right'));
        } else {
          const expected = res.solution?.table;
          this.showText(out, 'ex-bad', this.i18n.t('ex.wrong.' + verdict.reason, { n: expected?.total ?? 0, got: table?.total ?? 0 }));
          if (!form.querySelector('.ex-solution-btn')) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'ex-solution-btn';
            b.textContent = this.i18n.t('ex.solution');
            form.querySelector('.ex-actions')!.appendChild(b);
          }
        }
      }
      if (table) out.appendChild(this.tableEl(table));
      else if (!check) this.showText(out, 'ex-note', this.i18n.t('ex.noRows'));
    } catch (e) {
      out.replaceChildren();
      const key = (e as Error).message === 'timeout' ? 'ex.timeout' : 'ex.unavailable';
      this.showText(out, 'ex-bad', this.i18n.t(key));
    } finally {
      form.querySelectorAll('button').forEach(b => (b.disabled = false));
    }
  }

  /** Short-answer exercises: nothing runs, the typed text is compared with the accepted answers. */
  private onAnswer(button: HTMLButtonElement, form: HTMLFormElement, ex: ParsedExercise, input: HTMLInputElement | HTMLTextAreaElement, index: number): void {
    const out = form.querySelector<HTMLElement>('.ex-out')!;
    out.replaceChildren();
    if (button.classList.contains('ex-reset')) { input.value = ''; return; }
    if (button.classList.contains('ex-hint-btn')) { this.showText(out, 'ex-note', ex.hint ?? ''); return; }
    if (button.classList.contains('ex-solution-btn')) {
      input.value = ex.answers?.[0] ?? '';
      this.showText(out, 'ex-note', `${this.i18n.t('ex.solutionShown')} ${ex.explain ?? ''}`.trim());
      return;
    }
    if (!input.value.trim()) { this.showText(out, 'ex-bad', this.i18n.t('ex.ans.empty')); return; }
    const ok = isAcceptedAnswer(input.value, ex.answers ?? []);
    this.recordExercise(form, index, ok);
    if (ok) {
      this.showText(out, 'ex-good', `${this.i18n.t('ex.ans.right')} ${ex.explain ?? ''}`.trim());
    } else {
      this.showText(out, 'ex-bad', this.i18n.t('ex.ans.wrong'));
      if (!form.querySelector('.ex-solution-btn')) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ex-solution-btn';
        b.textContent = this.i18n.t('ex.solution');
        form.querySelector('.ex-actions')!.appendChild(b);
      }
    }
  }

  private recordExercise(form: HTMLFormElement, index: number, ok: boolean): void {
    const courseId = this.courseId();
    if (courseId) this.exProgress.record(courseId, this.chapterId() ?? this.section().id, index, ok);
    if (ok) form.classList.add('is-solved');
  }

  private showText(out: HTMLElement, cls: string, text: string): void {
    const p = document.createElement('p');
    p.className = cls;
    p.textContent = text;
    out.appendChild(p);
  }

  /** The learner's result as a small table (built with textContent only, never innerHTML). */
  private tableEl(t: SqlTable): HTMLElement {
    const wrap = document.createElement('div');
    wrap.className = 'ex-table-wrap';
    wrap.tabIndex = 0;
    const table = document.createElement('table');
    table.className = 'ex-table';
    const head = table.createTHead().insertRow();
    for (const c of t.columns) { const th = document.createElement('th'); th.scope = 'col'; th.textContent = c; head.appendChild(th); }
    const body = table.createTBody();
    for (const row of t.rows.slice(0, 20)) {
      const tr = body.insertRow();
      for (const v of row) {
        const td = tr.insertCell();
        if (v === null) { td.textContent = 'NULL'; td.className = 'ex-null'; } else td.textContent = String(v);
      }
    }
    wrap.appendChild(table);
    const caption = document.createElement('p');
    caption.className = 'ex-count';
    caption.textContent = this.i18n.t('ex.rows', { n: t.total });
    wrap.appendChild(caption);
    return wrap;
  }

  private checkQuiz(form: HTMLFormElement, button: HTMLButtonElement): void {
    const inputs = Array.from(form.querySelectorAll<HTMLInputElement>('input'));
    const feedback = form.querySelector<HTMLElement>('.quiz-feedback')!;
    const picked = inputs.flatMap((input, i) => (input.checked ? [i] : []));
    if (!picked.length) {
      feedback.textContent = this.i18n.t('quiz.pick');
      return;
    }
    const index = Number(form.dataset['qi'] ?? 0);
    const courseId = this.courseId();
    const chapterId = this.chapterId() ?? this.section().id;
    const right = inputs.every(input => input.checked === input.hasAttribute('data-correct'));
    if (this.scored() && courseId) {
      const total = this.markdown.extractQuizzes(this.section().content).length;
      if (!this.attempts.submit(courseId, chapterId, index, total, picked, right)) {
        // Already answered officially (e.g. in another tab): show the recorded answer instead.
        const known = this.attempts.answer(courseId, chapterId, index);
        if (known) this.paintQuiz(form, known.picked, true);
        return;
      }
      this.review.record(courseId, chapterId, index, right);
      this.paintQuiz(form, picked, true);
      return;
    }
    if (courseId) this.review.record(courseId, chapterId, index, right);
    this.paintQuiz(form, picked, false);
    button.textContent = this.i18n.t('quiz.retry');
    button.classList.replace('quiz-check', 'quiz-retry');
  }

  /** Shows the verdict for the ticked options. `locked` hides the retry button: the answer is official. */
  private paintQuiz(form: HTMLFormElement, picked: number[], locked: boolean): void {
    const inputs = Array.from(form.querySelectorAll<HTMLInputElement>('input'));
    const feedback = form.querySelector<HTMLElement>('.quiz-feedback')!;
    let allRight = true;
    inputs.forEach((input, i) => {
      const shouldBe = input.hasAttribute('data-correct');
      const isPicked = picked.includes(i);
      const label = input.closest('label')!;
      label.querySelector('.quiz-mark')?.remove();
      input.checked = isPicked;
      if (isPicked !== shouldBe) allRight = false;
      label.classList.toggle('is-correct', shouldBe);
      label.classList.toggle('is-wrong', isPicked && !shouldBe);
      if (shouldBe || isPicked) {
        const mark = document.createElement('span');
        mark.className = 'quiz-mark';
        mark.textContent = this.i18n.t(shouldBe ? 'quiz.right' : 'quiz.wrong');
        label.appendChild(mark);
      }
      input.disabled = true;
    });
    const explanation = form.querySelector('.quiz-explain')?.textContent ?? '';
    const note = locked ? ` ${this.i18n.t('quiz.locked')}` : '';
    feedback.textContent = `${this.i18n.t(allRight ? 'quiz.correct' : 'quiz.almost')} ${explanation}${note}`.trim();
    feedback.classList.toggle('ok', allRight);
    if (locked) {
      form.dataset['locked'] = '1';
      form.querySelectorAll<HTMLButtonElement>('.quiz-check, .quiz-retry').forEach(b => (b.hidden = true));
    }
  }

  private resetQuiz(form: HTMLFormElement, focus = true): void {
    form.querySelectorAll<HTMLInputElement>('input').forEach(i => { i.checked = false; i.disabled = false; });
    form.querySelectorAll('.quiz-mark').forEach(m => m.remove());
    form.querySelectorAll('label').forEach(l => l.classList.remove('is-correct', 'is-wrong'));
    const feedback = form.querySelector<HTMLElement>('.quiz-feedback')!;
    feedback.textContent = '';
    feedback.classList.remove('ok');
    const button = form.querySelector<HTMLButtonElement>('.quiz-retry, .quiz-check')!;
    button.textContent = this.i18n.t('quiz.check');
    button.classList.remove('quiz-retry');
    button.classList.add('quiz-check');
    if (focus) form.querySelector<HTMLInputElement>('input')?.focus();
    delete form.dataset['locked'];
    form.querySelectorAll<HTMLButtonElement>('.quiz-check, .quiz-retry').forEach(b => (b.hidden = false));
  }

  html = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(
      this.markdown.parse(this.section().content, this.quizBase())
    )
  );
}
