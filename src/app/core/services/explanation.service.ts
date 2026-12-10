import { Injectable, inject, signal } from '@angular/core';
import { ExplainLevel, EXPLAIN_MAX } from './explain-markdown';
import { LEARNING_STORE } from '../storage/learning-store';

export interface Explanation {
  courseId: string;
  chapterId: string;
  /** Position of the explain block in the chapter (the same in every language). */
  index: number;
  text: string;
  /** Self-assessment made after reading the model answer. */
  level?: ExplainLevel;
  /** ISO date of the last save. */
  savedAt: string;
}

const COLLECTION = 'explanations';
export const explanationId = (courseId: string, chapterId: string, index: number) => `${courseId}:${chapterId}:${index}`;

/** The learner's own explanations, kept in this browser through the LearningStore (never mixed with course content). */
@Injectable({ providedIn: 'root' })
export class ExplanationService {
  private store = inject(LEARNING_STORE);
  private state = signal<Record<string, Explanation>>({});

  readonly ready: Promise<void> = this.load();
  readonly all = this.state.asReadonly();

  get(courseId: string, chapterId: string, index: number): Explanation | undefined {
    return this.state()[explanationId(courseId, chapterId, index)];
  }

  /** Saves the text (trimmed, capped); the self-assessment is kept unless the text is emptied. Returns false for empty text. */
  save(courseId: string, chapterId: string, index: number, text: string): boolean {
    const clean = text.trim().slice(0, EXPLAIN_MAX);
    if (!clean) return false;
    this.write(courseId, chapterId, index, prev => ({ ...prev, text: clean }));
    return true;
  }

  /** Records the self-assessment of an explanation that was already saved. */
  rate(courseId: string, chapterId: string, index: number, level: ExplainLevel): void {
    if (!this.get(courseId, chapterId, index)) return;
    this.write(courseId, chapterId, index, prev => ({ ...prev, level }));
  }

  /** Deletes an explanation (text and self-assessment). */
  remove(courseId: string, chapterId: string, index: number): void {
    const id = explanationId(courseId, chapterId, index);
    this.state.update(map => {
      const { [id]: _gone, ...rest } = map;
      return rest;
    });
    void this.ready.then(() => this.store.delete(COLLECTION, id));
  }

  async reload(): Promise<void> {
    await this.ready;
    await this.load();
  }

  private write(courseId: string, chapterId: string, index: number, change: (prev: Explanation) => Explanation): void {
    const id = explanationId(courseId, chapterId, index);
    const base: Explanation = this.state()[id] ?? { courseId, chapterId, index, text: '', savedAt: '' };
    const next: Explanation = { ...change(base), savedAt: new Date().toISOString() };
    this.state.update(map => ({ ...map, [id]: next }));
    void this.ready.then(() => this.store.put(COLLECTION, id, next));
  }

  private async load(): Promise<void> {
    const records = await this.store.list<Explanation>(COLLECTION);
    this.state.update(current => ({ ...Object.fromEntries(records.map(r => [r.id, r.value])), ...current }));
  }
}
