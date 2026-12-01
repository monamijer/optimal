import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RecRow } from '../../core/services/recommendation.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { TPipe } from '../../core/i18n/t.pipe';

/** The "what to do next" items, each with its reason. */
@Component({
  selector: 'app-recommendation-list',
  imports: [RouterLink, TPipe],
  templateUrl: './recommendation-list.component.html',
  styleUrl: './recommendation-list.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecommendationListComponent {
  private i18n = inject(I18nService);
  readonly rows = input.required<RecRow[]>();

  dateTime(ms: number): string {
    return new Date(ms).toLocaleString(this.i18n.locale(), { dateStyle: 'medium', timeStyle: 'short' });
  }
}
