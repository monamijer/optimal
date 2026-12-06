import { TPipe } from '../../core/i18n/t.pipe';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Course } from '../../features/courses/models/course.model';
import { AuthService } from '../../services/auth.service';
import { CourseService } from '../../features/courses/services/course.service';
import { ProgressService } from '../../core/services/progress.service';

@Component({
  selector: 'app-course-card',
  imports: [TPipe, RouterLink],
  templateUrl: './course-card.component.html',
  styleUrl: './course-card.component.css'
})
export class CourseCardComponent {
  course = input.required<Course>();
  auth = inject(AuthService);
  progress = inject(ProgressService);
  accent = computed(() => this.courseService.accentOf(this.course().id));
  private courseService = inject(CourseService);

  /** Where the learner stands: nothing read yet, partly read, or every chapter marked done. */
  state = computed(() => {
    const total = this.course().chapters?.length ?? 0;
    const done = this.progress.completedCount(this.course().id);
    const percent = this.progress.get(this.course().id)?.percent ?? 0;
    const kind = total > 0 && done >= total ? 'done' : done > 0 || percent > 0 ? 'progress' : 'new';
    return { kind, done, total, percent, doneWidth: total ? Math.round((done / total) * 100) : 0 } as const;
  });
}
