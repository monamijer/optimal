import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, inject, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CourseService } from '../courses/services/course.service';
import { FlashcardDeckService } from '../../core/services/flashcard-deck.service';
import { FlashcardService } from '../../core/services/flashcard.service';
import { CARD_LEVELS, Card, CardLevel, orderDeck } from '../../core/services/flashcards';
import { MarkdownService } from '../../core/services/markdown.service';
import { TPipe } from '../../core/i18n/t.pipe';

/** Most cards in one sitting, so a session stays short. */
const SESSION_SIZE = 10;

/** One session: read the question, reveal the answer, rate yourself. The rating is kept for the next session. */
@Component({
  selector: 'app-flashcard-session',
  imports: [RouterLink, TPipe],
  templateUrl: './flashcard-session.component.html',
  styleUrl: './flashcards.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FlashcardSessionComponent implements OnInit {
  /** Bound from the route parameter. */
  readonly courseId = input.required<string>();

  private courses = inject(CourseService);
  private decks = inject(FlashcardDeckService);
  private ratings = inject(FlashcardService);
  private markdown = inject(MarkdownService);

  readonly levels = CARD_LEVELS;
  readonly loading = signal(true);
  readonly cards = signal<Card[]>([]);
  readonly position = signal(0);
  readonly revealed = signal(false);
  readonly counts = signal<Record<CardLevel, number>>({ 0: 0, 1: 0, 2: 0 });

  readonly title = computed(() => this.courses.getCourseById(this.courseId())?.title ?? this.courseId());
  readonly current = computed(() => this.cards()[this.position()]);
  readonly finished = computed(() => !this.loading() && this.position() >= this.cards().length);
  readonly front = computed(() => this.html(this.current()?.front));
  readonly back = computed(() => this.html(this.current()?.back));

  private answer = viewChild<ElementRef<HTMLElement>>('answer');
  private question = viewChild<ElementRef<HTMLElement>>('question');

  async ngOnInit(): Promise<void> {
    await this.start();
  }

  async start(): Promise<void> {
    this.loading.set(true);
    await Promise.all([this.courses.ready, this.ratings.ready]);
    this.cards.set(orderDeck(await this.decks.deck(this.courseId()), this.ratings.ratings(), SESSION_SIZE));
    this.position.set(0);
    this.revealed.set(false);
    this.counts.set({ 0: 0, 1: 0, 2: 0 });
    this.loading.set(false);
  }

  reveal(): void {
    this.revealed.set(true);
    // Once the answer is rendered, move the focus to it so a keyboard or screen-reader user lands on it.
    setTimeout(() => this.answer()?.nativeElement.focus());
  }

  async rate(level: CardLevel): Promise<void> {
    const card = this.current();
    if (!card) return;
    await this.ratings.rate(card, level);
    this.counts.update(c => ({ ...c, [level]: c[level] + 1 }));
    this.revealed.set(false);
    this.position.update(p => p + 1);
    setTimeout(() => this.question()?.nativeElement.focus());
  }

  private html(md: string | undefined): string {
    return md ? this.markdown.parse(md) : '';
  }
}
