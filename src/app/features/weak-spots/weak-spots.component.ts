import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CourseService } from '../courses/services/course.service';
import { MarkdownService } from '../../core/services/markdown.service';
import { QuizAttemptService, chapterStatus } from '../../core/services/quiz-attempt.service';
import { QuizReviewService } from '../../core/services/quiz-review.service';
import { ExerciseProgressService } from '../../core/services/exercise-progress.service';
import { parseQuiz } from '../../core/services/quiz-markdown';
import { collectWeakSpots, officialAccuracy } from '../../core/services/weak-spots';
import { ChapterMastery, MASTERY_THRESHOLDS, chapterMastery } from '../../core/services/mastery';
import { ExplanationListService, ExplanationRow, toRevisit } from '../../core/services/explanation-list.service';
import { RecommendationService, RecRow } from '../../core/services/recommendation.service';
import { RecommendationListComponent } from '../../shared/recommendation-list/recommendation-list.component';
import { I18nService } from '../../core/i18n/i18n.service';
import { TPipe } from '../../core/i18n/t.pipe';

interface WeakCard {
  key: string;
  question: string;
  picked: string[];
  correct: string[];
  explanation: string;
  wrong: number;
  stillWrong: boolean;
  dueNow: boolean;
  nextReview?: string;
}

interface WeakChapter {
  courseId: string;
  chapterId: string;
  courseTitle: string;
  chapterTitle: string;
  cards: WeakCard[];
  /** Set while a failed quiz cannot be retaken yet. */
  retakeAt?: number;
}

interface MasteryRow extends ChapterMastery { chapterTitle: string }
interface MasteryCourse { courseId: string; courseTitle: string; rows: MasteryRow[]; notAssessed: number }

const plain = (s: string) => s.replace(/`/g, '');

/** What the learner got wrong in official quiz attempts and has not mastered since, grouped by chapter. */
@Component({
  selector: 'app-weak-spots',
  imports: [RouterLink, TPipe, RecommendationListComponent],
  templateUrl: './weak-spots.component.html',
  styleUrl: './weak-spots.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WeakSpotsComponent implements OnInit {
  private http = inject(HttpClient);
  private courses = inject(CourseService);
  private markdown = inject(MarkdownService);
  private attempts = inject(QuizAttemptService);
  private review = inject(QuizReviewService);
  private exercises = inject(ExerciseProgressService);
  private recommendations = inject(RecommendationService);
  private explanationList = inject(ExplanationListService);
  /** Own explanations judged incomplete, to write again. */
  readonly revisit = signal<ExplanationRow[]>([]);
  private i18n = inject(I18nService);

  readonly loading = signal(true);
  readonly chapters = signal<WeakChapter[]>([]);
  readonly accuracy = signal({ right: 0, total: 0 });
  readonly weakCount = signal(0);
  readonly mastery = signal<MasteryCourse[]>([]);
  readonly recs = signal<RecRow[]>([]);
  readonly thresholds = MASTERY_THRESHOLDS;
  readonly dueCount = computed(() => this.review.due().length);
  readonly unsolved = signal<{ courseId: string; chapterId: string; courseTitle: string; count: number }[]>([]);

  percent = computed(() => {
    const { right, total } = this.accuracy();
    return total ? Math.round((right / total) * 100) : 0;
  });

  date(iso: string): string {
    return new Date(iso).toLocaleDateString(this.i18n.locale(), { dateStyle: 'medium' });
  }

  dateTime(ms: number): string {
    return new Date(ms).toLocaleString(this.i18n.locale(), { dateStyle: 'medium', timeStyle: 'short' });
  }

  async ngOnInit(): Promise<void> {
    await Promise.all([this.attempts.ready, this.review.ready, this.exercises.ready, this.courses.ready]);
    const attempts = this.attempts.all();
    this.accuracy.set(officialAccuracy(attempts));
    const spots = collectWeakSpots(attempts, this.review.all());
    this.weakCount.set(spots.length);
    const now = Date.now();

    const groups = new Map<string, WeakChapter>();
    const files = new Map<string, string | null>();
    for (const s of spots) {
      const course = this.courses.getCourseById(s.courseId);
      const file = `${s.chapterId}.md`;
      if (!course?.chapters?.includes(file)) continue; // the course changed: skip a stale entry
      const path = this.courses.chapterPath(course, file);
      if (!files.has(path)) files.set(path, await firstValueFrom(this.http.get(path, { responseType: 'text' })).catch(() => null));
      const md = files.get(path);
      const quiz = md ? parseQuiz(this.markdown.extractQuizzes(md)[s.index] ?? '') : null;
      if (!md || !quiz) continue;
      const gkey = `${s.courseId}:${s.chapterId}`;
      let group = groups.get(gkey);
      if (!group) {
        const status = chapterStatus(this.attempts.get(s.courseId, s.chapterId), now);
        group = {
          courseId: s.courseId, chapterId: s.chapterId, courseTitle: course.title,
          chapterTitle: this.markdown.getHeadings(md).find(h => h.level === 1)?.text ?? s.chapterId,
          cards: [], retakeAt: status.kind === 'failed' ? status.retakeAt : undefined,
        };
        groups.set(gkey, group);
      }
      group.cards.push({
        key: `${gkey}:${s.index}`,
        question: plain(quiz.question),
        picked: s.picked.map(i => plain(quiz.options[i]?.text ?? '')).filter(Boolean),
        correct: quiz.options.filter(o => o.correct).map(o => plain(o.text)),
        explanation: plain(quiz.explanation),
        wrong: s.wrong,
        stillWrong: s.stillWrong,
        dueNow: !s.due || Date.parse(s.due) <= now,
        nextReview: s.due && Date.parse(s.due) > now ? s.due : undefined,
      });
    }
    await this.buildMastery(attempts, files);
    this.recs.set(await this.recommendations.load());
    this.chapters.set([...groups.values()].sort((a, b) => b.cards.length - a.cards.length || a.courseTitle.localeCompare(b.courseTitle)));

    const open = new Map<string, { courseId: string; chapterId: string; courseTitle: string; count: number }>();
    for (const e of Object.values(this.exercises.all())) {
      if (e.solved) continue;
      const course = this.courses.getCourseById(e.courseId);
      if (!course?.chapters?.includes(`${e.chapterId}.md`)) continue;
      const k = `${e.courseId}:${e.chapterId}`;
      const cur = open.get(k) ?? { courseId: e.courseId, chapterId: e.chapterId, courseTitle: course.title, count: 0 };
      cur.count++;
      open.set(k, cur);
    }
    this.revisit.set(toRevisit(await this.explanationList.load()));
    this.unsolved.set([...open.values()].sort((a, b) => b.count - a.count));
    this.loading.set(false);
  }

  /** Mastery per chapter for the courses the learner has started, plus how many chapters were never assessed. */
  private async buildMastery(attempts: ReturnType<QuizAttemptService['all']>, files: Map<string, string | null>): Promise<void> {
    const byCourse = new Map<string, MasteryRow[]>();
    for (const m of chapterMastery(attempts)) {
      const course = this.courses.getCourseById(m.courseId);
      const file = `${m.chapterId}.md`;
      if (!course?.chapters?.includes(file)) continue; // stale entry: the chapter no longer exists
      const path = this.courses.chapterPath(course, file);
      if (!files.has(path)) files.set(path, await firstValueFrom(this.http.get(path, { responseType: 'text' })).catch(() => null));
      const md = files.get(path);
      const chapterTitle = (md && this.markdown.getHeadings(md).find(h => h.level === 1)?.text) || m.chapterId;
      byCourse.set(m.courseId, [...(byCourse.get(m.courseId) ?? []), { ...m, chapterTitle }]);
    }
    this.mastery.set([...byCourse.entries()].map(([courseId, rows]) => {
      const course = this.courses.getCourseById(courseId)!;
      const assessed = new Set(rows.filter(r => r.level !== 'not-assessed').map(r => r.chapterId));
      return { courseId, courseTitle: course.title, rows, notAssessed: (course.chapters?.length ?? 0) - assessed.size };
    }));
  }
}
