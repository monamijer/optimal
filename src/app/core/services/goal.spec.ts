import { TestBed } from '@angular/core/testing';
import { courseDeadlineProgress, dailyGoalProgress, isValidDailyGoal, isValidDeadline, localDay } from './goal';
import { GoalService } from './goal.service';
import { LEARNING_STORE } from '../storage/learning-store';
import { MemoryLearningStore } from '../storage/memory-learning-store';

const day = (right: number, wrong: number, d = '2026-12-02') => ({ day: d, right, wrong });

describe('dailyGoalProgress', () => {
  it('counts right and wrong answers toward today and flags a reached goal', () => {
    const p = dailyGoalProgress([day(0, 0), day(6, 4)], 10);
    expect(p.today).toBe(10);
    expect(p.reached).toBeTrue();
  });

  it('is not reached below the target, and counts days reached over the last 7', () => {
    const days = [day(20, 0), day(0, 0), day(5, 5), day(9, 0), day(0, 0), day(10, 0), day(3, 0)];
    const p = dailyGoalProgress(days, 10);
    expect(p.today).toBe(3);
    expect(p.reached).toBeFalse();
    expect(p.daysReached).toBe(3);
  });

  it('only looks at the last 7 days and handles an empty list', () => {
    const days = Array.from({ length: 14 }, () => day(10, 0));
    expect(dailyGoalProgress(days, 10).daysReached).toBe(7);
    expect(dailyGoalProgress([], 10)).toEqual({ today: 0, target: 10, reached: false, daysReached: 0 });
  });

  it('validates stored goals', () => {
    expect([10, 1, 500].every(isValidDailyGoal)).toBeTrue();
    expect([0, -1, 2.5, 501, '10', null, NaN].some(isValidDailyGoal)).toBeFalse();
  });
});

describe('GoalService', () => {
  let store: MemoryLearningStore;
  beforeEach(() => {
    store = new MemoryLearningStore();
    TestBed.configureTestingModule({ providers: [{ provide: LEARNING_STORE, useValue: store }] });
  });

  it('starts without a goal, saves one and removes it', async () => {
    const svc = TestBed.inject(GoalService);
    await svc.ready;
    expect(svc.daily()).toBeNull();
    await svc.setDaily(10);
    expect(svc.daily()).toBe(10);
    expect((await store.get<{ dailyQuestions: number }>('goals', 'daily'))?.value.dailyQuestions).toBe(10);
    await svc.setDaily(null);
    expect(svc.daily()).toBeNull();
    expect(await store.get('goals', 'daily')).toBeUndefined();
  });

  it('ignores an invalid value and an invalid stored value', async () => {
    await store.put('goals', 'daily', { dailyQuestions: 'lots' });
    const svc = TestBed.inject(GoalService);
    await svc.ready;
    expect(svc.daily()).toBeNull();
    await svc.setDaily(0);
    expect(svc.daily()).toBeNull();
  });

  it('reloads a goal restored from a backup', async () => {
    const svc = TestBed.inject(GoalService);
    await svc.ready;
    await store.put('goals', 'daily', { dailyQuestions: 20 });
    await svc.reload();
    expect(svc.daily()).toBe(20);
  });
});

describe('course deadline', () => {
  const noon = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).getTime();

  it('accepts only real calendar days written YYYY-MM-DD', () => {
    expect(isValidDeadline('2026-12-31')).toBeTrue();
    expect(['2026-02-30', '2026-13-01', '26-12-31', '2026-12-31T00:00', '', 5, null].some(v => isValidDeadline(v))).toBeFalse();
  });

  it('reads the local day, also late in the evening', () => {
    expect(localDay(new Date(2026, 11, 12, 23, 59).getTime())).toBe('2026-12-12');
    expect(localDay(new Date(2026, 0, 5, 0, 1).getTime())).toBe('2026-01-05');
  });

  it('gives the pace in chapters per week when a week or more is left', () => {
    const p = courseDeadlineProgress(2, 8, '2027-01-09', noon(2026, 12, 12)); // 6 left, 28 days
    expect(p).toEqual({ done: 2, total: 8, remaining: 6, daysLeft: 28, perWeek: 2, state: 'active' });
    expect(courseDeadlineProgress(0, 5, '2026-12-19', noon(2026, 12, 12)).perWeek).toBe(5);
  });

  it('gives no weekly pace with less than a week left', () => {
    const p = courseDeadlineProgress(1, 4, '2026-12-15', noon(2026, 12, 12));
    expect(p.daysLeft).toBe(3);
    expect(p.perWeek).toBeNull();
    expect(p.state).toBe('active');
  });

  it('reports today, overdue and complete without penalty', () => {
    expect(courseDeadlineProgress(1, 4, '2026-12-12', noon(2026, 12, 12)).state).toBe('today');
    const late = courseDeadlineProgress(1, 4, '2026-12-10', noon(2026, 12, 12));
    expect([late.state, late.daysLeft, late.remaining, late.perWeek]).toEqual(['overdue', -2, 3, null]);
    expect(courseDeadlineProgress(4, 4, '2026-12-10', noon(2026, 12, 12)).state).toBe('complete');
    expect(courseDeadlineProgress(9, 4, '2026-12-20', noon(2026, 12, 12)).remaining).toBe(0);
  });

  it('keeps dates per course next to the daily goal, rejects a bad date and removes on null', async () => {
    const store = new MemoryLearningStore();
    TestBed.configureTestingModule({ providers: [{ provide: LEARNING_STORE, useValue: store }] });
    const goals = TestBed.inject(GoalService);
    await goals.setDaily(10);
    await goals.setDeadline('algorithms', '2027-01-09');
    await goals.setDeadline('reseaux', '2026-02-30');
    expect(goals.deadlines()).toEqual({ algorithms: '2027-01-09' });
    expect(goals.daily()).toBe(10);
    await goals.reload();
    expect(goals.deadlines()).toEqual({ algorithms: '2027-01-09' });
    await goals.setDeadline('algorithms', null);
    expect(goals.deadlines()).toEqual({});
    expect(goals.daily()).toBe(10);
    expect((await store.list('goals')).map(r => r.id)).toEqual(['daily']);
  });
});
