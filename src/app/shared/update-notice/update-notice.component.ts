import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TPipe } from '../../core/i18n/t.pipe';
import { AppUpdateService } from '../../core/services/app-update.service';

/** Offers to reload when a new version of the app has been downloaded. */
@Component({
  selector: 'app-update-notice',
  imports: [TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (updates.ready()) {
      <aside class="notice" role="status" [attr.aria-label]="'update.aria' | t">
        <p>{{ 'update.message' | t }}</p>
        <button type="button" (click)="updates.apply()">{{ 'update.reload' | t }}</button>
      </aside>
    }
  `,
  styles: `
    .notice { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem 1rem; margin: 0 0 1rem; padding: .6rem .9rem; background: var(--marker-soft); border-left: 5px solid var(--pen); border-radius: 6px; }
    p { margin: 0; flex: 1 1 14rem; font: 500 .93rem var(--font-ui); color: var(--ink); }
    button { min-height: 40px; padding: 0 .9rem; border-radius: 6px; background: var(--ink); color: var(--paper); border: 2px solid var(--ink); font: 700 .9rem var(--font-ui); cursor: pointer; }
    button:focus-visible { outline: 3px solid var(--pen); outline-offset: 2px; }
  `,
})
export class UpdateNoticeComponent {
  protected updates = inject(AppUpdateService);
}
