import { Injectable, inject, signal } from '@angular/core';
import { LEARNING_STORE } from '../storage/learning-store';
import { isValidDailyGoal } from './goal';

const COLLECTION = 'goals';
const ID = 'daily';

/** The learner's daily goal, kept in this browser through the LearningStore. null means no goal. */
@Injectable({ providedIn: 'root' })
export class GoalService {
  private store = inject(LEARNING_STORE);
  private state = signal<number | null>(null);

  readonly ready: Promise<void> = this.load();
  readonly daily = this.state.asReadonly();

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

  /** Re-reads the store (after a backup was restored). */
  async reload(): Promise<void> {
    await this.ready;
    await this.load();
  }

  private async load(): Promise<void> {
    const rec = await this.store.get<{ dailyQuestions?: unknown }>(COLLECTION, ID);
    const n = rec?.value.dailyQuestions;
    this.state.set(isValidDailyGoal(n) ? n : null);
  }
}
