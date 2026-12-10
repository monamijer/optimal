import { TPipe } from '../../core/i18n/t.pipe';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NotebookService, NOTE_MAX } from './notebook.service';
import { CourseService } from '../courses/services/course.service';
import { ExplanationListService, ExplanationRow } from '../../core/services/explanation-list.service';
import { ExplanationService } from '../../core/services/explanation.service';
import { I18nService } from '../../core/i18n/i18n.service';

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
  private explanationList = inject(ExplanationListService);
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
    const rows = await this.explanationList.load(saved);
    if (seq !== this.buildSeq) return; // a newer build is running
    this.explanations.set(rows);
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
