import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CourseService } from '../../features/courses/services/course.service';
import { FlashcardDeckService } from './flashcard-deck.service';
import { QuizAttemptService } from './quiz-attempt.service';

const chapter = (q: string) => `# Title\n\n\`\`\`quiz\n${q}\n- [ ] wrong\n- [x] right one\n> because\n\`\`\`\n\n\`\`\`quiz\nNo right answer here\n- [ ] a\n- [ ] b\n\`\`\`\n`;

describe('FlashcardDeckService', () => {
  let http: HttpTestingController;
  const rounds: Record<string, { completedAt?: string }[]> = {};

  beforeEach(() => {
    for (const k of Object.keys(rounds)) delete rounds[k];
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: CourseService, useValue: { ready: Promise.resolve(), getCourseById: () => ({ id: 'c', chapters: ['one.md', 'two.md'] }), chapterPath: (_c: unknown, f: string) => `courses/c/${f}` } },
        { provide: QuizAttemptService, useValue: { ready: Promise.resolve(), get: (_c: string, ch: string) => (rounds[ch] ? { rounds: rounds[ch] } : undefined) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  const flush = async (promise: Promise<unknown>, files: Record<string, string>) => {
    for (let i = 0; i < 20; i++) {
      await Promise.resolve();
      for (const [f, body] of Object.entries(files)) http.match(`courses/c/${f}`).forEach(r => r.flush(body));
    }
    return promise;
  };

  it('builds cards only from chapters whose quiz was taken, and skips questions without a right answer', async () => {
    rounds['one'] = [{ completedAt: '2026-12-01T10:00:00Z' }];
    const cards = (await flush(TestBed.inject(FlashcardDeckService).deck('c'), { 'one.md': chapter('First?'), 'two.md': chapter('Second?') })) as { id: string; front: string; back: string }[];
    expect(cards.map(c => c.id)).toEqual(['c:one:0']);
    expect(cards[0].front).toBe('First?');
    expect(cards[0].back).toContain('right one');
    expect(cards[0].back).not.toContain('wrong');
  });

  it('does not use a chapter whose round was started but not completed', async () => {
    rounds['one'] = [{}];
    const cards = (await flush(TestBed.inject(FlashcardDeckService).deck('c'), { 'one.md': chapter('First?') })) as unknown[];
    expect(cards.length).toBe(0);
  });

  it('skips a chapter that cannot be loaded instead of failing', async () => {
    rounds['one'] = [{ completedAt: '2026-12-01T10:00:00Z' }];
    rounds['two'] = [{ completedAt: '2026-12-01T10:00:00Z' }];
    const p = TestBed.inject(FlashcardDeckService).deck('c');
    for (let i = 0; i < 20; i++) {
      await Promise.resolve();
      http.match('courses/c/one.md').forEach(r => r.flush('gone', { status: 404, statusText: 'Not Found' }));
      http.match('courses/c/two.md').forEach(r => r.flush(chapter('Second?')));
    }
    expect(((await p) as { id: string }[]).map(c => c.id)).toEqual(['c:two:0']);
  });
});
