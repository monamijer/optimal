import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TPipe } from '../../core/i18n/t.pipe';
import { LEARNING_STORE } from '../../core/storage/learning-store';

/** Warns when the learner's data is only kept in memory (IndexedDB blocked or failing). */
@Component({
  selector: 'app-storage-notice',
  imports: [RouterLink, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (volatile()) {
      <aside class="notice" role="status" [attr.aria-label]="'storage.aria' | t">
        <p>{{ 'storage.volatile' | t }}</p>
        <a routerLink="/backup">{{ 'storage.export' | t }}</a>
      </aside>
    }
  `,
  styles: `
    .notice { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem 1rem; margin: 0 0 1rem; padding: .6rem .9rem; background: var(--marker-soft); border-left: 5px solid var(--bad, #a8341f); border-radius: 6px; }
    p { margin: 0; flex: 1 1 18rem; font: 500 .93rem var(--font-ui); color: var(--ink); }
    a { min-height: 40px; display: inline-flex; align-items: center; padding: 0 .9rem; border-radius: 6px; background: var(--ink); color: var(--paper); border: 2px solid var(--ink); font: 700 .9rem var(--font-ui); text-decoration: none; }
    a:focus-visible { outline: 3px solid var(--pen); outline-offset: 2px; }
  `,
})
export class StorageNoticeComponent {
  private store = inject(LEARNING_STORE);
  protected volatile = computed(() => this.store.volatile?.() ?? false);
}
