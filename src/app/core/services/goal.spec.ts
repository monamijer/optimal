import { TestBed } from '@angular/core/testing';
import { dailyGoalProgress, isValidDailyGoal } from './goal';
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
