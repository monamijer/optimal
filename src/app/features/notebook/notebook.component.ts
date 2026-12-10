import { TPipe } from '../../core/i18n/t.pipe';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { RouterLink } from '@angular/router';
import { NotebookService, NOTE_MAX } from './notebook.service';
import { CourseService } from '../courses/services/course.service';
import { MarkdownService } from '../../core/services/markdown.service';
import { ExplanationService } from '../../core/services/explanation.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { parseExplain, ExplainLevel } from '../../core/services/explain-markdown';

/** One of the learner's own explanations with the question it answers (read from the chapter, in the active language). */
export interface ExplanationRow {
  key: string;
  courseId: string;
  chapterId: string;
  index: number;
  courseTitle: string;
  chapterTitle: string;
  prompt: string;
  text: string;
  level?: ExplainLevel;
  savedAt: string;
}

const plain = (s: string) => s.replace(/`/g, '');

@Component({
  selector: 'app-notebook',
  imports: [TPipe, RouterLink],
  templateUrl: './notebook.component.html',
  styleUrl: './notebook.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotebookComponent {
  notebook = inject(NotebookService);
  private courses = inject(CourseService);
  private http = inject(HttpClient);
  private markdown = inject(MarkdownService);
  private i18n = inject(I18nService);
  readonly explanationStore = inject(ExplanationService);
  /** The learner's explanations, newest first, with the question they answer. */
  readonly explanations = signal<ExplanationRow[]>([]);
  readonly noteMax = NOTE_MAX;
  courseList = this.courses.courses;
  draft = signal('');
  draftCourse = signal('');

  /** Free notes with the title of the course they are about, if any. */
  notes = computed(() => this.notebook.notes().map(n => ({ ...n, course: n.courseId ? (this.courses.getCourseById(n.courseId)?.title ?? n.courseId) : '' })));

  groups = computed(() => {
    const map = new Map<string, ReturnType<NotebookService['forCourse']>>();
    for (const h of this.notebook.items()) map.set(h.courseId, [...(map.get(h.courseId) ?? []), h]);
    return [...map].map(([courseId, items]) => ({
      courseId,
      title: this.courses.getCourseById(courseId)?.title ?? courseId,
      items,
    }));
  });

  constructor() {
    // Rebuilt when an explanation changes or the language changes (the question comes from the chapter file).
    effect(() => {
      this.i18n.lang();
      const saved = this.explanationStore.all();
      void this.buildExplanations(Object.values(saved));
    });
  }

  private buildSeq = 0;

  private async buildExplanations(saved: ReturnType<ExplanationService['all']>[string][]): Promise<void> {
    const seq = ++this.buildSeq;
    await this.courses.ready;
    const files = new Map<string, string | null>();
    const rows: ExplanationRow[] = [];
    for (const e of saved) {
      const course = this.courses.getCourseById(e.courseId);
      const file = `${e.chapterId}.md`;
      if (!course?.chapters?.includes(file)) continue; // the course changed: skip a stale entry
      const path = this.courses.chapterPath(course, file);
      if (!files.has(path)) files.set(path, await firstValueFrom(this.http.get(path, { responseType: 'text' })).catch(() => null));
      const md = files.get(path);
      const block = md ? parseExplain(this.markdown.extractExplanations(md)[e.index] ?? '') : null;
      if (!md || !block) continue;
      rows.push({
        key: `${e.courseId}:${e.chapterId}:${e.index}`, courseId: e.courseId, chapterId: e.chapterId, index: e.index,
        courseTitle: course.title,
        chapterTitle: this.markdown.getHeadings(md).find(h => h.level === 1)?.text ?? e.chapterId,
        prompt: plain(block.prompt), text: e.text, level: e.level, savedAt: e.savedAt,
      });
    }
    if (seq !== this.buildSeq) return; // a newer build is running
    this.explanations.set(rows.sort((a, b) => b.savedAt.localeCompare(a.savedAt)));
  }

  removeExplanation(r: ExplanationRow): void {
    this.explanationStore.remove(r.courseId, r.chapterId, r.index);
  }

  addNote(): void {
    if (this.notebook.addNote(this.draft(), this.draftCourse())) this.draft.set('');
  }

  saveFreeNote(id: string, value: string): void {
    this.notebook.updateNote(id, value);
  }

  saveNote(id: string, value: string): void {
    this.notebook.update(id, { note: value.trim() });
  }
}
