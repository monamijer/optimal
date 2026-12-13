import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { GoalService } from '../../core/services/goal.service';
import { DayClock } from '../../core/services/day-clock.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { CourseSummary } from '../../core/services/dashboard-summary';
import { courseDeadlineProgress, isValidDeadline, localDay } from '../../core/services/goal';
import { TPipe } from '../../core/i18n/t.pipe';

/** Pick a date by which to finish a course and see the pace it takes. A passed date is only reported, never punished. */
@Component({
  selector: 'app-course-goal',
  imports: [TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="cgoal" aria-labelledby="cgoal-h">
      <h2 id="cgoal-h">{{ 'cgoal.title' | t }}</h2>
      @if (rows().length) {
        <ul>
          @for (r of rows(); track r.courseId) {
            <li>
              <p class="name">{{ r.title }} <span class="date">{{ 'cgoal.by' | t: { date: r.date } }}</span></p>
              <p class="line">
                <progress [max]="r.p.total" [value]="r.p.done" [attr.aria-label]="r.title"></progress>
                <span>{{ 'dash.chapters' | t: { count: r.p.done, done: r.p.done, total: r.p.total } }}</span>
              </p>
              <p class="note">{{ r.status }}</p>
              <button type="button" (click)="remove(r.courseId)">{{ 'cgoal.remove' | t }}<span class="visually-hidden"> — {{ r.title }}</span></button>
            </li>
          }
        </ul>
      }
      @if (choices().length) {
        <form (submit)="save($event, course.value, day.value)" novalidate>
          <label for="cgoal-course">{{ 'cgoal.course' | t }}</label>
          <select id="cgoal-course" #course>
            @for (c of choices(); track c.courseId) {
              <option [value]="c.courseId">{{ c.title }}</option>
            }
          </select>
          <label for="cgoal-day">{{ 'cgoal.day' | t }}</label>
          <input id="cgoal-day" type="date" #day [min]="today()" [attr.aria-invalid]="error() ? 'true' : null" [attr.aria-describedby]="error() ? 'cgoal-error' : null" />
          <button type="submit">{{ 'cgoal.set' | t }}</button>
        </form>
        @if (error()) {
          <p id="cgoal-error" class="error" role="alert">{{ 'cgoal.badDay' | t }}</p>
        }
      } @else if (!rows().length) {
        <p class="note">{{ 'cgoal.none' | t }}</p>
      }
    </section>
  `,
  styles: `
    .cgoal { margin: 1.5rem 0; }
    h2 { font-size: 1.15rem; margin: 0 0 .5rem; }
    ul { list-style: none; margin: 0 0 1rem; padding: 0; display: grid; gap: .9rem; }
    .name { margin: 0 0 .3rem; font: 600 1rem var(--font-ui); overflow-wrap: anywhere; }
    .date { font-weight: 500; color: var(--ink-soft); }
    .line { display: flex; align-items: center; gap: .8rem; margin: 0 0 .3rem; font: 600 .95rem var(--font-ui); }
    progress { flex: 0 1 16rem; height: .8rem; accent-color: var(--ok, #1f6b3d); }
    .note { margin: 0 0 .3rem; color: var(--ink-soft); font: 500 .9rem var(--font-ui); }
    form { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem .8rem; }
    label { font: 600 .9rem var(--font-ui); color: var(--ink-soft); }
    select, input { min-height: 44px; max-width: 100%; font: 500 .95rem var(--font-ui); padding: 0 .5rem; border: 1px solid var(--ink-soft); border-radius: 6px; background: transparent; color: inherit; }
    button { min-height: 44px; padding: 0 1rem; font: 600 .95rem var(--font-ui); cursor: pointer; border: 1px solid var(--ink); border-radius: 6px; background: transparent; color: inherit; }
    select:focus-visible, input:focus-visible, button:focus-visible { outline: 3px solid var(--pen); outline-offset: 2px; }
    .error { margin: .5rem 0 0; color: var(--bad, #a12622); font: 600 .9rem var(--font-ui); }
  `,
})
export class CourseGoalComponent {
  readonly summaries = input.required<CourseSummary[]>();
  private goals = inject(GoalService);
  private clock = inject(DayClock);
  private i18n = inject(I18nService);
  protected readonly error = signal(false);
  protected readonly today = computed(() => localDay(this.clock.now()));

  /** Courses that can still get a date: not finished yet (picking one that already has a date replaces it). */
  protected readonly choices = computed(() => this.summaries().filter(s => s.state !== 'completed' && s.total > 0));

  protected readonly rows = computed(() => {
    const deadlines = this.goals.deadlines();
    return this.summaries()
      .filter(s => deadlines[s.courseId])
      .map(s => {
        const day = deadlines[s.courseId];
        const p = courseDeadlineProgress(s.done, s.total, day, this.clock.now());
        return { courseId: s.courseId, title: s.title, p, date: this.format(day), status: this.status(p) };
      });
  });

  protected save(event: Event, courseId: string, day: string): void {
    event.preventDefault();
    if (!courseId || !isValidDeadline(day) || day < this.today()) {
      this.error.set(true);
      return;
    }
    this.error.set(false);
    void this.goals.setDeadline(courseId, day);
  }

  protected remove(courseId: string): void {
    void this.goals.setDeadline(courseId, null);
  }

  private format(day: string): string {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(this.i18n.locale(), { dateStyle: 'medium' });
  }

  private status(p: ReturnType<typeof courseDeadlineProgress>): string {
    const t = (key: string, params?: Record<string, number>) => this.i18n.t(key, params);
    if (p.state === 'complete') return t('cgoal.complete');
    if (p.state === 'overdue') return `${t('cgoal.remaining', { n: p.remaining, count: p.remaining })} ${t('cgoal.overdue')}`;
    if (p.state === 'today') return `${t('cgoal.remaining', { n: p.remaining, count: p.remaining })} ${t('cgoal.today')}`;
    const parts = [t('cgoal.remaining', { n: p.remaining, count: p.remaining }), t('cgoal.days', { n: p.daysLeft, count: p.daysLeft })];
    if (p.perWeek !== null) parts.push(t('cgoal.pace', { n: p.perWeek, count: p.perWeek }));
    return parts.join(' · ');
  }
}
