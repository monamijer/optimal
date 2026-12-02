import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CourseService } from '../courses/services/course.service';
import { FlashcardDeckService } from '../../core/services/flashcard-deck.service';
import { FlashcardService } from '../../core/services/flashcard.service';
import { DeckSummary, deckSummary } from '../../core/services/flashcards';
import { TPipe } from '../../core/i18n/t.pipe';

interface DeckRow { id: string; title: string; summary: DeckSummary }

/** One deck per course, made of the quiz questions of the chapters whose quiz was already taken. */
@Component({
  selector: 'app-flashcard-decks',
  imports: [RouterLink, TPipe],
  templateUrl: './flashcard-decks.component.html',
  styleUrl: './flashcards.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FlashcardDecksComponent implements OnInit {
  private courses = inject(CourseService);
  private decks = inject(FlashcardDeckService);
  private ratings = inject(FlashcardService);

  readonly loading = signal(true);
  readonly rows = signal<DeckRow[]>([]);

  async ngOnInit(): Promise<void> {
    await Promise.all([this.courses.ready, this.ratings.ready]);
    const rows: DeckRow[] = [];
    for (const c of this.courses.courses()) {
      rows.push({ id: c.id, title: c.title, summary: deckSummary(await this.decks.deck(c.id), this.ratings.ratings()) });
    }
    this.rows.set(rows);
    this.loading.set(false);
  }
}
