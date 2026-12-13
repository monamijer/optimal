import { Injectable, inject, signal } from '@angular/core';
import { LEARNING_STORE } from '../storage/learning-store';
import { Card, CardLevel, CardRating, cardId, isCardLevel } from './flashcards';

const COLLECTION = 'flashcards';

/** Self-ratings of flashcards, kept in this browser. Separate from quiz results: they never affect the gate or the statistics. */
@Injectable({ providedIn: 'root' })
export class FlashcardService {
  private store = inject(LEARNING_STORE);
  private state = signal<Record<string, CardRating>>({});

  readonly ready: Promise<void> = this.load();
  readonly ratings = this.state.asReadonly();

  async rate(card: Card, level: CardLevel): Promise<void> {
    await this.ready;
    const prev = this.state()[card.id];
    const streak = level === 2 ? (prev?.level === 2 ? (prev.streak ?? 1) + 1 : 1) : 0;
    const next: CardRating = { courseId: card.courseId, chapterId: card.chapterId, index: card.index, level, at: new Date().toISOString(), times: (prev?.times ?? 0) + 1, streak };
    this.state.update(m => ({ ...m, [card.id]: next }));
    await this.store.put(COLLECTION, card.id, next);
  }

  /** Re-reads the store (after a backup was restored). */
  async reload(): Promise<void> {
    await this.ready;
    await this.load(true);
  }

  /** `replace` drops what is in memory (a restored backup is the new truth); otherwise ratings given while loading win. */
  private async load(replace = false): Promise<void> {
    const records = await this.store.list<CardRating>(COLLECTION);
    const map: Record<string, CardRating> = {};
    for (const r of records) {
      const v = r.value;
      if (v && isCardLevel(v.level) && typeof v.courseId === 'string' && typeof v.chapterId === 'string' && Number.isInteger(v.index)) {
        map[cardId(v.courseId, v.chapterId, v.index)] = v;
      }
    }
    this.state.update(current => (replace ? map : { ...map, ...current }));
  }
}
