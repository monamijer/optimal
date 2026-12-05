import { computed, inject, Injectable, signal } from '@angular/core';
import { LEARNING_STORE } from '../../core/storage/learning-store';

/** A passage the learner highlighted, with an optional personal note. Never part of the course content. */
export interface Highlight {
  id: string;
  courseId: string;
  chapterId: string;
  /** Closest heading before the passage, to link back to it. */
  headingId: string;
  quote: string;
  note: string;
  createdAt: string;
}

/** A note the learner wrote on its own, optionally tied to a course. Never part of the course content. */
export interface FreeNote {
  id: string;
  /** Empty when the note is not about a particular course. */
  courseId: string;
  text: string;
  createdAt: string;
}

const COLLECTION = 'highlights';
const NOTES = 'notes';
export const NOTE_MAX = 2000;

@Injectable({ providedIn: 'root' })
export class NotebookService {
  private store = inject(LEARNING_STORE);
  private state = signal<Highlight[]>([]);
  private notesState = signal<FreeNote[]>([]);

  readonly items = this.state.asReadonly();
  readonly notes = this.notesState.asReadonly();
  readonly count = computed(() => this.state().length);
  readonly ready: Promise<void> = this.hydrate();

  forCourse(courseId: string): Highlight[] {
    return this.state().filter(h => h.courseId === courseId);
  }

  /** Adds a highlight, or updates the note when the same passage is already saved. */
  add(input: Omit<Highlight, 'id' | 'createdAt'>): Highlight {
    const existing = this.state().find(h => h.courseId === input.courseId && h.chapterId === input.chapterId && h.quote === input.quote);
    if (existing) {
      return this.update(existing.id, { note: input.note || existing.note }) ?? existing;
    }
    const item: Highlight = { ...input, id: this.newId(), createdAt: new Date().toISOString() };
    this.state.update(list => [...list, item]);
    void this.ready.then(() => this.store.put(COLLECTION, item.id, item));
    return item;
  }

  update(id: string, changes: Pick<Highlight, 'note'>): Highlight | undefined {
    let updated: Highlight | undefined;
    this.state.update(list => list.map(h => (h.id === id ? (updated = { ...h, ...changes }) : h)));
    if (updated) {
      const item = updated;
      void this.ready.then(() => this.store.put(COLLECTION, item.id, item));
    }
    return updated;
  }

  remove(id: string): void {
    this.state.update(list => list.filter(h => h.id !== id));
    void this.ready.then(() => this.store.delete(COLLECTION, id));
  }

  /** Saves a free note. Returns null for an empty note. */
  addNote(text: string, courseId = ''): FreeNote | null {
    const clean = text.trim().slice(0, NOTE_MAX);
    if (!clean) return null;
    const note: FreeNote = { id: this.newId(), courseId, text: clean, createdAt: new Date().toISOString() };
    this.notesState.update(list => [...list, note]);
    void this.ready.then(() => this.store.put(NOTES, note.id, note));
    return note;
  }

  /** Rewrites a note; an emptied text keeps the previous one (use removeNote to delete). */
  updateNote(id: string, text: string): void {
    const clean = text.trim().slice(0, NOTE_MAX);
    let updated: FreeNote | undefined;
    if (clean) this.notesState.update(list => list.map(n => (n.id === id ? (updated = { ...n, text: clean }) : n)));
    if (updated) {
      const note = updated;
      void this.ready.then(() => this.store.put(NOTES, note.id, note));
    }
  }

  removeNote(id: string): void {
    this.notesState.update(list => list.filter(n => n.id !== id));
    void this.ready.then(() => this.store.delete(NOTES, id));
  }

  /** Re-reads everything from the store (after a backup was restored). */
  async reload(): Promise<void> {
    await this.ready;
    const records = await this.store.list<Highlight>(COLLECTION);
    this.state.set(records.map(r => r.value).sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
    const notes = await this.store.list<FreeNote>(NOTES);
    this.notesState.set(notes.map(r => r.value).sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
  }

  private async hydrate(): Promise<void> {
    const records = await this.store.list<Highlight>(COLLECTION);
    const stored = records.map(r => r.value);
    // Keep anything added while loading
    this.state.update(current => [...stored.filter(s => !current.some(c => c.id === s.id)), ...current]
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
    const notes = (await this.store.list<FreeNote>(NOTES)).map(r => r.value);
    this.notesState.update(current => [...notes.filter(s => !current.some(c => c.id === s.id)), ...current]
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
  }

  private newId(): string {
    return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}
