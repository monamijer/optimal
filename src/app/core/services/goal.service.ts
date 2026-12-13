import { Injectable, inject, signal } from '@angular/core';
import { LEARNING_STORE } from '../storage/learning-store';
import { isValidDailyGoal, isValidDeadline } from './goal';

const COLLECTION = 'goals';
const ID = 'daily';
const COURSE_PREFIX = 'course:';

/** The learner's daily goal, kept in this browser through the LearningStore. null means no goal. */
@Injectable({ providedIn: 'root' })
export class GoalService {
  private store = inject(LEARNING_STORE);
  private state = signal<number | null>(null);

  readonly ready: Promise<void> = this.load();
  readonly daily = this.state.asReadonly();
  private deadlineState = signal<Record<string, string>>({});
  /** "Finish this course by" dates, by course id (YYYY-MM-DD, local day). */
  readonly deadlines = this.deadlineState.asReadonly();

  /** Sets the daily goal in questions, or removes it with null. */
  async setDaily(questions: number | null): Promise<void> {
    await this.ready;
    if (questions === null) {
      this.state.set(null);
      await this.store.delete(COLLECTION, ID);
      return;
    }
    if (!isValidDailyGoal(questions)) return;
    this.state.set(questions);
    await this.store.put(COLLECTION, ID, { dailyQuestions: questions });
  }

  /** Sets the date by which a course should be finished, or removes it with null. */
  async setDeadline(courseId: string, day: string | null): Promise<void> {
    await this.ready;
    const id = COURSE_PREFIX + courseId;
    if (day === null) {
      this.deadlineState.update(m => Object.fromEntries(Object.entries(m).filter(([k]) => k !== courseId)));
      await this.store.delete(COLLECTION, id);
      return;
    }
    if (!isValidDeadline(day)) return;
    this.deadlineState.update(m => ({ ...m, [courseId]: day }));
    await this.store.put(COLLECTION, id, { courseId, deadline: day });
  }

  /** Re-reads the store (after a backup was restored). */
  async reload(): Promise<void> {
    await this.ready;
    await this.load();
  }

  private async load(): Promise<void> {
    const records = await this.store.list<{ dailyQuestions?: unknown; courseId?: unknown; deadline?: unknown }>(COLLECTION);
    const n = records.find(r => r.id === ID)?.value.dailyQuestions;
    this.state.set(isValidDailyGoal(n) ? n : null);
    const deadlines: Record<string, string> = {};
    for (const r of records) {
      const { courseId, deadline } = r.value;
      if (r.id.startsWith(COURSE_PREFIX) && typeof courseId === 'string' && r.id === COURSE_PREFIX + courseId && isValidDeadline(deadline)) deadlines[courseId] = deadline;
    }
    this.deadlineState.set(deadlines);
  }
}
