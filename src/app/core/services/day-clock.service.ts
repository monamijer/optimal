import { DestroyRef, Injectable, inject, signal } from '@angular/core';

/** Milliseconds from `now` to the next local midnight. */
export function msUntilMidnight(now: number): number {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - now;
}

/**
 * Current time that refreshes when the local day changes or the tab becomes visible again,
 * so "today" views stay correct in a tab left open past midnight.
 */
@Injectable({ providedIn: 'root' })
export class DayClock {
  private state = signal(Date.now());
  readonly now = this.state.asReadonly();
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    const onVisible = () => { if (document.visibilityState === 'visible') this.refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    this.schedule();
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', onVisible);
      clearTimeout(this.timer);
    });
  }

  /** Re-reads the clock and re-arms the midnight timer. */
  refresh(): void {
    this.state.set(Date.now());
    this.schedule();
  }

  private schedule(): void {
    clearTimeout(this.timer);
    // +1 s margin so the new reading is safely on the next day.
    this.timer = setTimeout(() => this.refresh(), msUntilMidnight(Date.now()) + 1000);
  }
}
