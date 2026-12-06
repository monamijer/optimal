import { TPipe } from '../../core/i18n/t.pipe';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NotebookService, NOTE_MAX } from './notebook.service';
import { CourseService } from '../courses/services/course.service';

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
