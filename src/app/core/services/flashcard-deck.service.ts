import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CourseService } from '../../features/courses/services/course.service';
import { Card, cardFromFlashcard, cardFromQuiz } from './flashcards';
import { MarkdownService } from './markdown.service';
import { ProgressService } from './progress.service';
import { QuizAttemptService } from './quiz-attempt.service';

/**
 * Builds the cards of a course. Quiz questions come from chapters whose quiz was already taken (a completed
 * round), so a card never shows the answer of a quiz the learner has not tried. Flashcard blocks written in
 * the chapter come from chapters the learner took the quiz of or marked as done.
 */
@Injectable({ providedIn: 'root' })
export class FlashcardDeckService {
  private http = inject(HttpClient);
  private courses = inject(CourseService);
  private markdown = inject(MarkdownService);
  private attempts = inject(QuizAttemptService);
  private progress = inject(ProgressService);

  /** Cards of a course in course order. Always rebuilt, so it reflects the quizzes taken so far. */
  async deck(courseId: string): Promise<Card[]> {
    await Promise.all([this.courses.ready, this.attempts.ready, this.progress.ready]);
    const course = this.courses.getCourseById(courseId);
    if (!course?.chapters) return [];
    const cards: Card[] = [];
    for (const file of course.chapters) {
      const chapterId = file.replace(/\.md$/, '');
      const quizTaken = !!this.attempts.get(courseId, chapterId)?.rounds.some(r => !!r.completedAt);
      const studied = quizTaken || this.progress.isCompleted(courseId, chapterId);
      if (!studied) continue;
      const md = await firstValueFrom(this.http.get(this.courses.chapterPath(course, file), { responseType: 'text' })).catch(() => null);
      if (!md) continue;
      if (quizTaken) {
        this.markdown.extractQuizzes(md).forEach((source, index) => {
          const c = cardFromQuiz(source, courseId, chapterId, index);
          if (c) cards.push(c);
        });
      }
      this.markdown.extractFlashcards(md).forEach((source, position) => {
        const c = cardFromFlashcard(source, courseId, chapterId, position);
        if (c) cards.push(c);
      });
    }
    return cards;
  }
}
