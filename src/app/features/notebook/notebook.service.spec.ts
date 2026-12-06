import { TestBed } from '@angular/core/testing';
import { LEARNING_STORE, LearningStore } from '../../core/storage/learning-store';
import { MemoryLearningStore } from '../../core/storage/memory-learning-store';
import { NotebookService } from './notebook.service';

describe('NotebookService', () => {
  let store: LearningStore;
  const create = async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: LEARNING_STORE, useValue: store }] });
    const service = TestBed.inject(NotebookService);
    await service.ready;
    return service;
  };
  const input = { courseId: 'a', chapterId: 'intro', headingId: 'intro', quote: 'un tableau', note: '' };

  beforeEach(() => (store = new MemoryLearningStore()));

  it('adds, lists per course and survives a reload', async () => {
    const service = await create();
    service.add(input);
    service.add({ ...input, courseId: 'b' });
    expect(service.forCourse('a').length).toBe(1);
    expect(service.count()).toBe(2);
    await new Promise(r => setTimeout(r));
    expect((await create()).count()).toBe(2);
  });

  it('does not duplicate the same passage, and keeps the note', async () => {
    const service = await create();
    service.add({ ...input, note: 'à revoir' });
    service.add(input);
    expect(service.count()).toBe(1);
    expect(service.items()[0].note).toBe('à revoir');
  });

  it('updates a note and removes a highlight', async () => {
    const service = await create();
    const h = service.add(input);
    service.update(h.id, { note: 'ok' });
    expect(service.items()[0].note).toBe('ok');
    service.remove(h.id);
    expect(service.count()).toBe(0);
    await new Promise(r => setTimeout(r));
    expect((await create()).count()).toBe(0);
  });

  it('keeps free notes, ignores empty ones, edits, deletes and survives a reload', async () => {
    let service = await create();
    expect(service.addNote('   ')).toBeNull();
    const note = service.addNote('  Revoir les pointeurs  ', 'c_langage')!;
    service.addNote('Idée générale');
    expect(service.notes().map(n => n.text)).toEqual(['Revoir les pointeurs', 'Idée générale']);
    service.updateNote(note.id, 'Revoir les pointeurs et malloc');
    service.updateNote(note.id, '   ');
    expect(service.notes()[0].text).toBe('Revoir les pointeurs et malloc');
    expect(service.count()).toBe(0); // free notes are not highlights
    await new Promise(r => setTimeout(r));
    service = await create();
    expect(service.notes().length).toBe(2);
    expect(service.notes()[0].courseId).toBe('c_langage');
    service.removeNote(service.notes()[1].id);
    await new Promise(r => setTimeout(r));
    service = await create();
    expect(service.notes().map(n => n.text)).toEqual(['Revoir les pointeurs et malloc']);
  });
});
