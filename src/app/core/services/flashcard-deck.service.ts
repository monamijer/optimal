import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CourseService } from '../../features/courses/services/course.service';
import { Card, cardFromQuiz } from './flashcards';
import { MarkdownService } from './markdown.service';
import { QuizAttemptService } from './quiz-attempt.service';

/**
 * Builds the cards of a course from the quiz questions of the chapters whose quiz was already taken
 * (a completed round), so a card never shows the answer of a quiz the learner has not tried.
 */
@Injectable({ providedIn: 'root' })
export class FlashcardDeckService {
  private http = inject(HttpClient);
  private courses = inject(CourseService);
  private markdown = inject(MarkdownService);
  private attempts = inject(QuizAttemptService);

  /** Cards of a course in course order. Always rebuilt, so it reflects the quizzes taken so far. */
  async deck(courseId: string): Promise<Card[]> {
    await Promise.all([this.courses.ready, this.attempts.ready]);
    const course = this.courses.getCourseById(courseId);
    if (!course?.chapters) return [];
    const cards: Card[] = [];
    for (const file of course.chapters) {
      const chapterId = file.replace(/\.md$/, '');
      const done = this.attempts.get(courseId, chapterId)?.rounds.some(r => !!r.completedAt);
      if (!done) continue;
      const md = await firstValueFrom(this.http.get(this.courses.chapterPath(course, file), { responseType: 'text' })).catch(() => null);
      if (!md) continue;
      this.markdown.extractQuizzes(md).forEach((source, index) => {
        const c = cardFromQuiz(source, courseId, chapterId, index);
        if (c) cards.push(c);
      });
    }
    return cards;
  }
}
