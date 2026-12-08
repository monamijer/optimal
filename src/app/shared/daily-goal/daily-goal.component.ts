import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { GoalService } from '../../core/services/goal.service';
import { QuizAttemptService } from '../../core/services/quiz-attempt.service';
import { DAILY_GOAL_CHOICES, dailyGoalProgress } from '../../core/services/goal';
import { DayClock } from '../../core/services/day-clock.service';
import { learningStats } from '../../core/services/learning-stats';
import { TPipe } from '../../core/i18n/t.pipe';

/** Pick a daily goal (questions answered) and see today's progress. No streaks: a missed day is not punished. */
@Component({
  selector: 'app-daily-goal',
  imports: [TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="goal" aria-labelledby="goal-h">
      <h2 id="goal-h">{{ 'goal.title' | t }}</h2>
      <fieldset>
        <legend>{{ 'goal.legend' | t }}</legend>
        <label><input type="radio" name="daily-goal" [checked]="goals.daily() === null" (change)="pick(null)" /> {{ 'goal.none' | t }}</label>
        @for (n of choices; track n) {
          <label><input type="radio" name="daily-goal" [checked]="goals.daily() === n" (change)="pick(n)" /> {{ 'goal.choice' | t: { n } }}</label>
        }
      </fieldset>
      @if (progress(); as p) {
        <p class="line">
          <progress [max]="p.target" [value]="Math.min(p.today, p.target)" [attr.aria-label]="'goal.title' | t"></progress>
          <span>{{ 'goal.today' | t: { n: p.today, target: p.target, count: p.today } }}</span>
        </p>
        <p class="note" role="status">
          {{ (p.reached ? 'goal.reached' : 'goal.remaining') | t: { n: p.target - p.today, count: p.target - p.today } }}
          {{ 'goal.week' | t: { n: p.daysReached, count: p.daysReached } }}
        </p>
      }
    </section>
  `,
  styles: `
    .goal { margin: 1.5rem 0; }
    h2 { font-size: 1.15rem; margin: 0 0 .5rem; }
    fieldset { border: 0; margin: 0 0 .6rem; padding: 0; display: flex; flex-wrap: wrap; gap: .4rem 1.2rem; }
    legend { font: 600 .9rem var(--font-ui); color: var(--ink-soft); margin-bottom: .3rem; float: none; width: auto; padding: 0; }
    label { display: inline-flex; align-items: center; gap: .4rem; min-height: 44px; font: 500 .95rem var(--font-ui); cursor: pointer; }
    input { width: 1.1rem; height: 1.1rem; accent-color: var(--ink); }
    input:focus-visible { outline: 3px solid var(--pen); outline-offset: 2px; }
    .line { display: flex; align-items: center; gap: .8rem; margin: 0 0 .3rem; font: 600 .95rem var(--font-ui); }
    progress { flex: 0 1 16rem; height: .8rem; accent-color: var(--ok, #1f6b3d); }
    .note { margin: 0; color: var(--ink-soft); font: 500 .9rem var(--font-ui); }
  `,
})
export class DailyGoalComponent {
  protected goals = inject(GoalService);
  private attempts = inject(QuizAttemptService);
  private clock = inject(DayClock);
  protected readonly choices = DAILY_GOAL_CHOICES;
  protected readonly Math = Math;

  protected readonly progress = computed(() => {
    const target = this.goals.daily();
    return target === null ? null : dailyGoalProgress(learningStats(this.attempts.all(), this.clock.now()).days, target);
  });

  pick(n: number | null): void {
    void this.goals.setDaily(n);
  }
}
