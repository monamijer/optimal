import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { QuizAttemptService } from '../../core/services/quiz-attempt.service';
import { CourseService } from '../courses/services/course.service';
import { DayClock } from '../../core/services/day-clock.service';
import { courseStats, learningStats } from '../../core/services/learning-stats';
import { MASTERY_THRESHOLDS } from '../../core/services/mastery';
import { I18nService } from '../../core/i18n/i18n.service';
import { TPipe } from '../../core/i18n/t.pipe';

/** Learning statistics from official quiz answers: totals, mastery by chapter and activity over the last 14 days. */
@Component({
  selector: 'app-statistics',
  imports: [RouterLink, TPipe],
  templateUrl: './statistics.component.html',
  styleUrl: './statistics.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatisticsComponent implements OnInit {
  private attempts = inject(QuizAttemptService);
  private clock = inject(DayClock);
  private i18n = inject(I18nService);
  private catalog = inject(CourseService);

  readonly loading = signal(true);
  readonly thresholds = MASTERY_THRESHOLDS;
  readonly stats = computed(() => learningStats(this.attempts.all(), this.clock.now()));
  /** Per-course numbers, with the course title (the id when the course is no longer in the catalogue). */
  readonly courses = computed(() =>
    courseStats(this.attempts.all()).map(c => ({ ...c, title: this.catalog.getCourseById(c.courseId)?.title ?? c.courseId, known: !!this.catalog.getCourseById(c.courseId) })));
  /** Tallest day, so bar lengths are comparable between days. */
  readonly peak = computed(() => Math.max(1, ...this.stats().days.map(d => d.right + d.wrong)));

  width(n: number): string {
    return `${(n / this.peak()) * 100}%`;
  }

  label(day: string): string {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(this.i18n.locale(), { weekday: 'short', day: 'numeric', month: 'short' });
  }

  async ngOnInit(): Promise<void> {
    await Promise.all([this.attempts.ready, this.catalog.ready]);
    this.loading.set(false);
  }
}
