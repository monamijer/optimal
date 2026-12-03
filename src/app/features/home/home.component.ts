import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProgressService } from '../../core/services/progress.service';
import { toSlug } from '../../core/services/slug';
import { CourseCardComponent } from '../../shared/course-card/course-card.component';
import { CourseService } from '../courses/services/course.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { TPipe } from '../../core/i18n/t.pipe';
import { ScaleDemoComponent } from './scale-demo.component';

@Component({
  selector: 'app-home',
  imports: [RouterLink, CourseCardComponent, ScaleDemoComponent, TPipe],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent {
  progress = inject(ProgressService);
  private courseService = inject(CourseService);

  courses = this.courseService.courses;
  chapterCount = computed(() => this.courses().reduce((n, c) => n + (c.chapters?.length ?? 0), 0));

  /** The heading that explains the demo, in the Algorithms course. */
  private i18n = inject(I18nService);
  readonly explainFragment = computed(() => toSlug(this.i18n.t('home.fragment')));

  /** Last course the learner opened, with the progress saved in this browser. */
  resume = computed(() => {
    const last = this.progress.last();
    const course = last ? this.courseService.getCourseById(last.courseId) : undefined;
    return last && course ? { course, percent: last.percent } : null;
  });
}
