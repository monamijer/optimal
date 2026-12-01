import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { CourseService } from '../../features/courses/services/course.service';
import { MarkdownService } from './markdown.service';
import { QuizAttemptService } from './quiz-attempt.service';
import { QuizReviewService } from './quiz-review.service';
import { ProgressService } from './progress.service';
import { chapterMastery } from './mastery';
import { Recommendation, recommend } from './recommendations';

/** A recommendation with the titles needed to show it. */
export interface RecRow { rec: Recommendation; courseTitle: string; chapterTitle: string }

/** Builds the "what to do next" list from the learner's real results. Shared by the dashboard and the weak spots page. */
@Injectable({ providedIn: 'root' })
export class RecommendationService {
  private http = inject(HttpClient);
  private courses = inject(CourseService);
  private markdown = inject(MarkdownService);
  private attempts = inject(QuizAttemptService);
  private review = inject(QuizReviewService);
  private progress = inject(ProgressService);
  private titles = new Map<string, string>();

  async load(): Promise<RecRow[]> {
    await Promise.all([this.attempts.ready, this.review.ready, this.courses.ready, this.progress.ready]);
    const attempts = this.attempts.all();
    const recs = recommend({
      mastery: chapterMastery(attempts),
      due: this.review.due().length,
      lastCourseId: this.progress.last()?.courseId ?? null,
      chapterIds: id => this.courses.getCourseById(id)?.chapters?.map(f => f.replace(/\.md$/, '')),
      attempts,
      now: Date.now(),
    });
    const rows: RecRow[] = [];
    for (const rec of recs) {
      const courseId = 'courseId' in rec ? rec.courseId : null;
      const course = courseId ? this.courses.getCourseById(courseId) : undefined;
      const chapterTitle = 'chapterId' in rec ? await this.titleOf(rec.courseId, rec.chapterId) : '';
      rows.push({ rec, courseTitle: course?.title ?? '', chapterTitle });
    }
    return rows;
  }

  private async titleOf(courseId: string, chapterId: string): Promise<string> {
    const course = this.courses.getCourseById(courseId);
    if (!course) return chapterId;
    const path = this.courses.chapterPath(course, `${chapterId}.md`);
    if (!this.titles.has(path)) {
      const md = await firstValueFrom(this.http.get(path, { responseType: 'text' })).catch(() => null);
      this.titles.set(path, (md && this.markdown.getHeadings(md).find(h => h.level === 1)?.text) || chapterId);
    }
    return this.titles.get(path)!;
  }
}
