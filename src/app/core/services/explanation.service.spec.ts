import { TestBed } from '@angular/core/testing';
import { LEARNING_STORE, LearningStore } from '../storage/learning-store';
import { MemoryLearningStore } from '../storage/memory-learning-store';
import { ExplanationService } from './explanation.service';
import { EXPLAIN_MAX } from './explain-markdown';

describe('ExplanationService', () => {
  let store: LearningStore;
  const create = async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: LEARNING_STORE, useValue: store }] });
    const service = TestBed.inject(ExplanationService);
    await service.ready;
    return service;
  };
  beforeEach(() => { store = new MemoryLearningStore(); });

  it('refuses an empty explanation', async () => {
    const s = await create();
    expect(s.save('c', 'ch', 0, '  \n ')).toBeFalse();
    expect(s.get('c', 'ch', 0)).toBeUndefined();
  });

  it('keeps the trimmed text and survives a reload', async () => {
    const s = await create();
    expect(s.save('c', 'ch', 0, '  my words  ')).toBeTrue();
    await new Promise(r => setTimeout(r));
    const again = await create();
    expect(again.get('c', 'ch', 0)?.text).toBe('my words');
  });

  it('caps the length', async () => {
    const s = await create();
    s.save('c', 'ch', 0, 'x'.repeat(EXPLAIN_MAX + 50));
    expect(s.get('c', 'ch', 0)?.text.length).toBe(EXPLAIN_MAX);
  });

  it('records the self-assessment only for a saved explanation and keeps it when the text is edited', async () => {
    const s = await create();
    s.rate('c', 'ch', 0, 2);
    expect(s.get('c', 'ch', 0)).toBeUndefined();
    s.save('c', 'ch', 0, 'first');
    s.rate('c', 'ch', 0, 1);
    s.save('c', 'ch', 0, 'second');
    expect(s.get('c', 'ch', 0)).toEqual(jasmine.objectContaining({ text: 'second', level: 1 }));
  });

  it('keeps explanations of different blocks apart', async () => {
    const s = await create();
    s.save('c', 'ch', 0, 'a');
    s.save('c', 'ch', 1, 'b');
    expect(s.get('c', 'ch', 0)?.text).toBe('a');
    expect(s.get('c', 'ch', 1)?.text).toBe('b');
  });

  it('removes an explanation, also from the store', async () => {
    const s = await create();
    s.save('c', 'ch', 0, 'a');
    s.save('c', 'ch', 1, 'b');
    await new Promise(r => setTimeout(r));
    s.remove('c', 'ch', 0);
    await new Promise(r => setTimeout(r));
    expect(s.get('c', 'ch', 0)).toBeUndefined();
    expect(s.get('c', 'ch', 1)?.text).toBe('b');
    const again = await create();
    expect(again.get('c', 'ch', 0)).toBeUndefined();
    expect(again.get('c', 'ch', 1)?.text).toBe('b');
  });
});
