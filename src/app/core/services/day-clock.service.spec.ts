import { TestBed } from '@angular/core/testing';
import { DayClock, msUntilMidnight } from './day-clock.service';

describe('msUntilMidnight', () => {
  it('counts to the next local midnight', () => {
    expect(msUntilMidnight(new Date(2026, 5, 10, 23, 0, 0).getTime())).toBe(3_600_000);
    expect(msUntilMidnight(new Date(2026, 11, 31, 12, 0, 0).getTime())).toBe(12 * 3_600_000);
  });
});

describe('DayClock', () => {
  beforeEach(() => jasmine.clock().install());
  afterEach(() => jasmine.clock().uninstall());

  it('moves to the next day at midnight', () => {
    jasmine.clock().mockDate(new Date(2026, 5, 10, 23, 59, 30));
    const clock = TestBed.inject(DayClock);
    const before = new Date(clock.now()).getDate();
    jasmine.clock().tick(31_000 + 1000);
    expect(new Date(clock.now()).getDate()).not.toBe(before);
  });

  it('refreshes when the tab becomes visible again', () => {
    jasmine.clock().mockDate(new Date(2026, 5, 10, 8, 0, 0));
    const clock = TestBed.inject(DayClock);
    jasmine.clock().mockDate(new Date(2026, 5, 11, 8, 0, 0));
    document.dispatchEvent(new Event('visibilitychange'));
    expect(new Date(clock.now()).getDate()).toBe(11);
  });
});
