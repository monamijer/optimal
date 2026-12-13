import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CourseService } from '../courses/services/course.service';
import { ProgressService } from '../../core/services/progress.service';
import { QuizAttemptService } from '../../core/services/quiz-attempt.service';
import { QuizReviewService } from '../../core/services/quiz-review.service';
import { RecRow, RecommendationService } from '../../core/services/recommendation.service';
import { chapterMastery } from '../../core/services/mastery';
import { CourseSummary, overallProgress, summarizeCourses } from '../../core/services/dashboard-summary';
import { DailyGoalComponent } from '../../shared/daily-goal/daily-goal.component';
import { CourseGoalComponent } from '../../shared/course-goal/course-goal.component';
import { RecommendationListComponent } from '../../shared/recommendation-list/recommendation-list.component';
import { I18nService } from '../../core/i18n/i18n.service';
import { TPipe } from '../../core/i18n/t.pipe';

/** Where the learner stands: courses started and finished, progress, reviews due and what to do next. Real data only. */
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, TPipe, RecommendationListComponent, DailyGoalComponent, CourseGoalComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnInit {
  private courses = inject(CourseService);
  private progress = inject(ProgressService);
  private attempts = inject(QuizAttemptService);
  private review = inject(QuizReviewService);
  private recommendations = inject(RecommendationService);
  private i18n = inject(I18nService);

  readonly loading = signal(true);
  readonly next = signal<RecRow[]>([]);

  /** Recomputed whenever progress, quiz results or the catalogue change. */
  readonly summaries = computed<CourseSummary[]>(() =>
    summarizeCourses({
      courses: this.courses.courses().map(c => ({ id: c.id, title: c.title, chapters: (c.chapters ?? []).map(f => f.replace(/\.md$/, '')) })),
      progress: this.progress.all(),
      attempts: this.attempts.all(),
      now: Date.now(),
    }),
  );
  readonly inProgress = computed(() =>
    this.summaries().filter(c => c.state === 'in-progress').sort((a, b) => (b.visitedAt ?? '').localeCompare(a.visitedAt ?? '')));
  readonly completed = computed(() => this.summaries().filter(c => c.state === 'completed'));
  readonly overall = computed(() => overallProgress(this.summaries()));
  readonly started = computed(() => this.summaries().some(c => c.state !== 'not-started'));
  readonly due = computed(() => this.review.due().length);
  readonly toRework = computed(() => chapterMastery(this.attempts.all()).filter(m => m.level === 'not-mastered' || m.level === 'reinforce').length);

  date(iso: string): string {
    return new Date(iso).toLocaleDateString(this.i18n.locale(), { dateStyle: 'medium' });
  }

  async ngOnInit(): Promise<void> {
    await Promise.all([this.courses.ready, this.progress.ready, this.attempts.ready, this.review.ready]);
    this.next.set((await this.recommendations.load()).slice(0, 3));
    this.loading.set(false);
  }
}
