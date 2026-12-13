import { TestBed } from '@angular/core/testing';
import { LEARNING_STORE, LearningStore } from '../../core/storage/learning-store';
import { MemoryLearningStore } from '../../core/storage/memory-learning-store';
import { ProgressService } from '../../core/services/progress.service';
import { NotebookService } from '../notebook/notebook.service';
import { FlashcardService } from '../../core/services/flashcard.service';
import { GoalService } from '../../core/services/goal.service';
import { BackupError, BackupService } from './backup.service';

const DAY = 86_400_000;

describe('BackupService', () => {
  let store: LearningStore;
  let service: BackupService;

  const setup = async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: LEARNING_STORE, useValue: store }] });
    service = TestBed.inject(BackupService);
    await Promise.all([TestBed.inject(ProgressService).ready, TestBed.inject(NotebookService).ready]);
  };
  const fileOf = (obj: unknown) => new File([typeof obj === 'string' ? obj : JSON.stringify(obj)], 'b.json');

  beforeEach(async () => {
    localStorage.removeItem('optimal.backup');
    store = new MemoryLearningStore();
    await store.put('progress', 'algorithms', { percent: 40, visitedAt: '2026-01-01T00:00:00.000Z', completed: ['intro'] });
    await store.put('highlights', 'h1', { id: 'h1', courseId: 'algorithms', chapterId: 'intro', headingId: 'intro', quote: 'un tableau', note: 'à revoir', createdAt: '2026-01-02T00:00:00.000Z' });
    await store.put('quizzes', 'algorithms:sorting:0', { courseId: 'algorithms', chapterId: 'sorting', index: 0, box: 2, due: '2026-02-01T00:00:00.000Z', last: 'right', attempts: 3 });
    await setup();
  });

  it('exports a checksummed file that parses back to the same data', async () => {
    const backup = await service.build();
    expect(backup.format).toBe('optimal-backup');
    const { summary } = await service.parse(fileOf(backup));
    expect(summary.courses).toBe(1);
    expect(summary.highlights).toBe(1);
    expect(summary.quizzes).toBe(1);
  });

  it('keeps the last chapter read through export and parse', async () => {
    await store.put('progress', 'algorithms', { percent: 40, visitedAt: '2026-01-01T00:00:00.000Z', completed: ['intro'], lastChapter: 'sorting' });
    await setup();
    const { backup } = await service.parse(fileOf(await service.build()));
    expect((backup.data['progress'][0].value as { lastChapter?: string }).lastChapter).toBe('sorting');
  });

  it('keeps explanations (text and self-assessment) through export and parse, and drops invalid ones', async () => {
    await store.put('explanations', 'algorithms:complexity:0', { courseId: 'algorithms', chapterId: 'complexity', index: 0, text: 'In my words', level: 1, savedAt: '2026-01-03T00:00:00.000Z', extra: 'dropped' });
    await setup();
    const { backup } = await service.parse(fileOf(await service.build()));
    const value = backup.data['explanations'][0].value as Record<string, unknown>;
    expect(value['text']).toBe('In my words');
    expect(value['level']).toBe(1);
    expect(value['extra']).toBeUndefined();

    (backup.data['explanations'][0].value as { level: number }).level = 7;
    backup.checksum = '';
    await expectAsync(service.parse(fileOf(backup))).toBeRejectedWithError(BackupError, /bk\.err\.entry/);
  });

  it('rejects a quiz record with an impossible box', async () => {
    const backup = await service.build();
    (backup.data['quizzes'][0].value as { box: number }).box = 9;
    backup.checksum = '';
    await expectAsync(service.parse(fileOf(backup))).toBeRejectedWithError(BackupError, /bk\.err\.entry/);
  });

  it('rejects a modified file (checksum), non-JSON, a foreign file and a newer schema', async () => {
    const backup = await service.build();
    (backup.data['highlights'][0].value as { note: string }).note = 'modifié à la main';
    await expectAsync(service.parse(fileOf(backup))).toBeRejectedWithError(BackupError, /bk\.err\./);
    await expectAsync(service.parse(fileOf('pas du json'))).toBeRejectedWithError(BackupError, /bk\.err\.unreadable/);
    await expectAsync(service.parse(fileOf({ hello: 1 }))).toBeRejectedWithError(BackupError, /bk\.err\.notBackup/);
    const newer = { ...(await service.build()), schemaVersion: 99 };
    await expectAsync(service.parse(fileOf(newer))).toBeRejectedWithError(BackupError, /bk\.err\.newer/);
  });

  it('keeps flashcard ratings through export and restore, and rejects an impossible level', async () => {
    const rec = { courseId: 'algorithms', chapterId: 'sorting', index: 1, level: 2, at: '2026-12-02T10:00:00.000Z', times: 3, streak: 2 };
    await store.put('flashcards', 'algorithms:sorting:1', rec);
    const backup = await service.build();
    expect(backup.data['flashcards'].length).toBe(1);
    const bad = JSON.parse(JSON.stringify(backup));
    bad.data['flashcards'][0].value.level = 7;
    bad.checksum = '';
    await expectAsync(service.parse(fileOf(bad))).toBeRejectedWithError(BackupError, /bk\.err\.entry/);
    const badStreak = JSON.parse(JSON.stringify(backup));
    badStreak.data['flashcards'][0].value.streak = -1;
    badStreak.checksum = '';
    await expectAsync(service.parse(fileOf(badStreak))).toBeRejectedWithError(BackupError, /bk\.err\.entry/);
    store = new MemoryLearningStore();
    await setup();
    await service.restore(backup, 'replace');
    expect(TestBed.inject(FlashcardService).ratings()['algorithms:sorting:1'].level).toBe(2);
    expect(TestBed.inject(FlashcardService).ratings()['algorithms:sorting:1'].streak).toBe(2);
  });

  it('keeps the daily goal through export and restore', async () => {
    await store.put('goals', 'daily', { dailyQuestions: 10 });
    const backup = await service.build();
    expect(backup.data['goals'].length).toBe(1);
    store = new MemoryLearningStore();
    await setup();
    await service.restore(backup, 'replace');
    expect(TestBed.inject(GoalService).daily()).toBe(10);
  });

  it('keeps a course deadline through export and restore, and rejects an impossible date or a wrong id', async () => {
    await store.put('goals', 'course:algorithms', { courseId: 'algorithms', deadline: '2027-01-09' });
    const backup = await service.build();
    expect(backup.data['goals'].length).toBe(1);
    const badDay = JSON.parse(JSON.stringify(backup));
    badDay.data['goals'][0].value.deadline = '2027-02-30';
    badDay.checksum = '';
    await expectAsync(service.parse(fileOf(badDay))).toBeRejectedWithError(BackupError, /bk\.err\.entry/);
    const badId = JSON.parse(JSON.stringify(backup));
    badId.data['goals'][0].id = 'course:reseaux';
    badId.checksum = '';
    await expectAsync(service.parse(fileOf(badId))).toBeRejectedWithError(BackupError, /bk\.err\.entry/);
    store = new MemoryLearningStore();
    await setup();
    await service.restore(backup, 'replace');
    expect(TestBed.inject(GoalService).deadlines()).toEqual({ algorithms: '2027-01-09' });
  });

  it('rejects an impossible goal', async () => {
    await store.put('goals', 'daily', { dailyQuestions: 10 });
    const backup = await service.build();
    (backup.data['goals'][0].value as { dailyQuestions: number }).dailyQuestions = -3;
    backup.checksum = '';
    await expectAsync(service.parse(fileOf(backup))).toBeRejectedWithError(BackupError, /bk\.err\.entry/);
  });

  it('rejects entries with the wrong shape', async () => {
    const backup = await service.build();
    (backup.data['progress'][0].value as { percent: number }).percent = 500;
    await expectAsync(service.parse(fileOf(backup))).toBeRejectedWithError(BackupError, /bk\.err\.(entry|damaged)/);
  });

  it('restores into an empty browser (replace) and the services show it', async () => {
    const backup = await service.build();
    store = new MemoryLearningStore();
    await setup();
    await service.restore(backup, 'replace');
    expect(TestBed.inject(ProgressService).isCompleted('algorithms', 'intro')).toBeTrue();
    expect(TestBed.inject(NotebookService).items()[0].note).toBe('à revoir');
  });

  it('merge keeps the newer version of each entry and adds the missing ones', async () => {
    const backup = await service.build();
    // Local data changed after the backup, and one local-only highlight exists
    await new Promise(r => setTimeout(r, 5));
    await store.put('progress', 'algorithms', { percent: 90, visitedAt: '2026-02-01T00:00:00.000Z' });
    await store.put('highlights', 'h2', { id: 'h2', courseId: 'a', chapterId: 'c', headingId: 'c', quote: 'local', note: '', createdAt: '2026-02-02T00:00:00.000Z' });
    await service.restore(backup, 'merge');
    expect(TestBed.inject(ProgressService).get('algorithms')?.percent).toBe(90); // newer local wins
    expect(TestBed.inject(NotebookService).count()).toBe(2); // h1 from backup + local h2
  });

  it('replace erases local entries that are not in the backup', async () => {
    const backup = await service.build();
    await store.put('highlights', 'h2', { id: 'h2', courseId: 'a', chapterId: 'c', headingId: 'c', quote: 'local', note: '', createdAt: '2026-02-02T00:00:00.000Z' });
    await service.restore(backup, 'replace');
    expect(TestBed.inject(NotebookService).count()).toBe(1);
  });

  it('reminds only when there are unsaved changes and the last backup is old, and can be snoozed', async () => {
    await service.refreshStatus();
    expect(service.reminder()).toBeFalse(); // data is recent
    localStorage.setItem('optimal.backup', JSON.stringify({ lastExportAt: Date.now() - 20 * DAY }));
    await service.refreshStatus();
    expect(service.reminder()).toBeTrue();
    service.snooze();
    await service.refreshStatus();
    expect(service.reminder()).toBeFalse();
  });

  it('does not remind when everything is already saved', async () => {
    localStorage.setItem('optimal.backup', JSON.stringify({ lastExportAt: Date.now() + 1000 }));
    await service.refreshStatus();
    expect(service.unsaved()).toBeFalse();
    expect(service.reminder()).toBeFalse();
  });
});
