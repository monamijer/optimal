# Acceptance criteria: where Optimal stands

Audit of the criteria in "Optimal 2.0" against the code on `main` (December 2026). Student-only parts (14-day plan, grading grid, deliverables) are left out on purpose.

**Legend:** ✅ done and checked · 🟡 exists in code, not fully verified or partly covered · ❌ missing · ⚪ not applicable

**How it was checked:** reading the code; 122 unit tests pass; a Chromium browser run (chapter navigation, quiz unlock chain through 13 chapters in EN and FR, desktop and mobile; page overflow on 10 pages at 320, 375, 768, 1366 and 1920px in EN and FR). Not run: Firefox, Safari, a real phone, a screen reader, an automated accessibility audit on this version, the deployed site.

## 3. Learning experience

| Item | Status | Notes |
|---|---|---|
| 3.1 One chapter at a time, Previous/Next, direct access from the table of contents, no new request for loaded chapters | ✅ | Checked in the browser (Next button through all chapters of the C course). Keyboard use not tested separately. |
| 3.1 Chapter number and total shown | ✅ | The reading page shows "Chapter X of N" ("Chapitre X sur N") above each chapter, and the course header shows the chapter count and reading time. Checked in Chromium in EN and FR. |
| 3.2 Progress: completed chapters, percentage, last visit | 🟡 | `ProgressService` stores completed chapters, percent and last visit; the course card shows the percentage. Distinct "not started / in progress / done" states are not shown as such. |
| 3.3 Student dashboard | ✅ | The row was out of date. `/dashboard` shows overall progress (percent and chapters done out of all chapters), questions to review now, chapters to rework, the daily goal, "what to do next", courses in progress (chapters done, quizzes passed, last visit, progress bar) and completed courses, with an empty state before anything is started. Checked in Chromium on the production build: empty state, then after a quiz answered 2 of 4 right and one chapter marked done, in EN and FR, axe 0 violations, no overflow at 1100px. The completed-courses list is not browser-tested (it needs a whole course finished). The page has no component test. |
| 3.4 Learning goals | 🟡 | One goal type: questions answered per day (none, 5, 10 or 20), set on the dashboard, with today's progress and the number of days reached over the last 7. No streaks on purpose. Saved in the browser and included in backups (export, restore, validation; unit-tested). Checked in Chromium: set, change, remove, keyboard, reload, reached state, EN and FR, no overflow at 320/375/768px, axe clean on the section. Not covered: goals per course or deadline, reminders, Firefox/Safari, screen readers. "Today" is computed when the page loads, so a tab left open past midnight shows yesterday until reloaded. |
| 3.5 Smart resume | ✅ | The home page offers to resume the last course, and the course now reopens at the chapter the learner was reading (`lastChapter` saved with the progress, kept across reloads, completion toggles and backups). Checked in Chromium: after passing a quiz and opening chapter 2, a reload and a return from the home page both land on "Chapter 2 of 9". A saved chapter that no longer exists, or that the quiz gate keeps closed, falls back to chapter 1 (by code, not browser-tested). A link with a `#fragment` takes priority. |

## 4. Assessment and adaptive learning

| Item | Status | Notes |
|---|---|---|
| 4.1 Quizzes: feedback, explanation, score, attempts, results kept | ✅ | Checked in the browser; attempts are stored per round, the first answer is official. |
| 4.2 Knowledge gap detection | ✅ | The row was out of date: the code already had it. `core/services/mastery.ts` holds the thresholds in one place (80 % mastered, 50 % to reinforce) and computes a success rate per chapter from the latest official answer of each question; unit-tested (5 tests). The **weak spots** page lists each chapter with its level and rate ("Mastered · 100 % (4/4)", "To reinforce · 50 %", "Not mastered · 25 %"), a count of chapters "not assessed yet" per course, and the questions to review. Checked in Chromium on the production build by answering the Databases introduction quiz with 4, 2 and 1 right answers and with none, in EN and FR, light and dark: levels and percentages as expected, axe 0 violations. Not assessed is shown as a count per course, not as a line per chapter. |
| 4.3 Personalized recommendations | ✅ | `recommend()` (`core/services/recommendations.ts`, 9 unit tests) builds a list of next actions, each with its reason: rework a chapter (with the score and level), review the questions due, continue with the next chapter, or start a course. Shown on the dashboard and the weak spots page. Checked in Chromium after answering 2 of 4 right: "Review the questions due (2) - Your spaced review has questions that are due" and "Work on 'Why databases exist' again - You got 2 of 4 right (50%): this chapter needs reinforcing", in EN and FR. Not browser-tested: the next-chapter and start-course cases and the retake delay after a failed quiz (unit tests only). |
| 4.4 Spaced review (Leitner) | ✅ | `QuizReviewService`, unit-tested (box changes, due dates, no duplicates). Persistence across browser restarts not tested in the browser this time. |
| 4.5 Flashcards | 🟡 | `/flashcards`: one deck per course, built from the quiz questions of chapters whose quiz was already taken. The question shows first, the answer stays hidden until the learner asks, then the learner rates it (missed / almost / knew it); the rating is saved (and included in backups) and decides which cards come first next session. A quiz without a right answer never becomes a card. Ratings are self-assessments and do not change quiz results, statistics or the gate. Checked in Chromium: full session with real quiz data, reload, keyboard focus, EN/FR, no overflow at 320/375/768px, axe clean on both pages. Not covered: cards that are not quiz questions (no flashcard block in Markdown), spaced intervals (order only, no schedule), Firefox/Safari, screen readers. |
| 4.6 Learning statistics | 🟡 | `/statistics`: questions answered, mastered and to reinforce, overall accuracy, chapters by mastery level (80/50% thresholds) and right/wrong answers per day over 14 days. Official answers only; unit-tested (5 tests); checked in Chromium (empty state, real quiz answers in EN and FR, reload, no overflow at 320/375/768px, axe clean on the page). The daily chart uses color and a hatch pattern and has a table with the numbers. Not covered: per-course breakdown, time spent (not recorded), longer periods, Firefox/Safari, screen readers. |

## 5. Knowledge organization

| Item | Status | Notes |
|---|---|---|
| 5.1 Global search | 🟡 | Own index, accents and case ignored, results show course and chapter. Offline use is not possible yet (no service worker). Not browser-tested this time. |
| 5.2 Notebook | ✅ | Highlights with notes (edit, delete) and free-standing notes written on the notebook page, optionally about a course, with edit and delete. Both are stored apart from the course content (IndexedDB `highlights` and `notes`), included in the backup and restore, and shown with the course id if a course disappears from the catalogue, so nothing is lost when content changes. Checked in Chromium (light desktop, dark phone width): add, reload, edit, delete, HTML typed in a note stays text, no horizontal overflow, axe 0 violations. A note is tied to a course, not to a chapter. |
| 5.3 Highlighting and annotations | ✅ | Selecting text offers Highlight or Note (also Alt+H). Checked in Chromium on the production build: a highlight with a note is painted at once, is painted again after a reload, appears in the notebook with its note, and "See in the course" opens the right chapter and shows the highlight again, including from another chapter of a gated course (Databases, chapter 2). Quote matching is unit-tested (`highlight-dom`). Marks are named with their visible text and the note (axe clean in light and dark). Not checked: highlights across inline code or links, and a quote that no longer exists after a content edit (it stays in the notebook and is simply not painted). |
| 5.4 Table of contents | ✅ | Current chapter highlighted, headings of the open chapter, done and locked marks; heading id collisions are reported by the catalog check. Keyboard and mobile drawer not tested separately. |

## 6. Content quality

| Item | Status | Notes |
|---|---|---|
| 6.1 Markdown rendering, DOMPurify | ✅ | Marked + DOMPurify; no console errors on the pages visited. |
| 6.2 Code blocks | ✅ | Monospace, horizontal scroll, keyboard-focusable, copy button, and lazy syntax highlighting (highlight.js: C, SQL, Bash, PHP, JavaScript, HTML; loaded only on pages with code). Checked in Chromium on the C block of the Algorithms course: text identical to the source, token contrast 8.5:1 (light) and 9.1:1 (dark), axe 0 violations. SQL and Bash highlighting is covered by unit tests, not by a browser check. |
| 6.3 Math formulas | ❌ | No KaTeX. Only worth adding when a course needs formulas. |
| 6.4 Course quality | 🟢 | All five courses audited (see `docs/CONTENT-AUDIT.md`). Code and queries were run where possible; tool outputs that need a network, ssh, LUKS or mount privileges were reviewed, not executed. No browser check of course pages. |

## 7. UI, UX and accessibility

| Item | Status | Notes |
|---|---|---|
| 7.1 Visual identity (variables, type scale) | ✅ | Colors, fonts and layout sizes are CSS variables. Hard-coded text and state colors were replaced by tokens (`--on-pen`, `--danger-on-ink`, `--ok`, `--bad`, `--on-marker`), which also fixed white text on the light dark-mode blue (2.18:1 measured in the browser, now 8.58:1; 7.27:1 in light). Small text uses one scale of six tokens (`--fs-2xs` 0.75rem to `--fs-base` 1rem) instead of 17 near-identical sizes; headings keep their own sizes. Checked by comparing 24 before/after screenshots (no overflow, at most 2 % of pixels differ). Still hard-coded on purpose: dark overlay backdrops and shadows, a faint gray tint and one hover yellow in the highlight popup; heading sizes are not on a token scale. |
| 7.2 Reading interface | 🟡 | Fixed reading column, progress bar, table of contents. Not measured against each line. |
| 7.3 Responsive | ✅ once #60 is merged (#52 fixed phones) | 10 pages x 5 widths x EN/FR measured: two real overflow bugs found (phones in French, tablets) and fixed in pull requests. Light theme only measured reliably. |
| 7.4 Accessibility | 🟡 | axe-core (WCAG 2.0/2.1/2.2 A and AA, best practices) on 12 routes x EN/FR x light/dark x desktop/mobile: 0 violations after the fixes in the accessibility PR. Keyboard checked in Chromium: skip link, drawer, search dialog, Escape. Not verified: screen readers, Firefox, Safari, real devices; axe only covers automatable rules. |
| 7.5 UI states (loading, empty, error) | 🟡 | Empty states exist on notebook, review and weak spots. Network errors: when the catalogue or all chapters of a course fail to load, the course list and the course page show an alert with a retry button instead of an endless skeleton or "no course matches" (unit-tested; checked in Chromium by blocking the requests, EN/FR, light/dark, axe 0 violations). Not covered: a single missing chapter (skipped silently), failures of the SQL engine or of IndexedDB beyond the existing notice. |
| 7.6 Dark mode | 🟡 | A theme service and toggle exist and the choice is stored. Code token contrast measured in dark mode (min 9.1:1) and axe reports 0 violations in dark mode on the Algorithms and Databases introduction pages (which include a table). Contrast of every table style on every page not measured. |
| 7.7 Micro-interactions | 🟡 | Not audited. |

## 8. Performance, storage, publication

| Item | Status | Notes |
|---|---|---|
| 8.1 Performance | 🟡 | Measured on the production build served locally in Chromium (uncompressed, no service worker): home page 34 requests, 727 KB, first contentful paint 452 ms; course list 672 KB; Algorithms course 992 KB. Initial JavaScript is 489 kB raw (141 kB transferred, under the 520 kB budget); the Markdown parser, highlight.js and the SQL engine (688 kB wasm) load only where used. The two web fonts weigh about 160 KB. 22 unused images and two unused icon files (about 3 MB, never referenced) were removed from the deploy. Not measured: Lighthouse scores, mobile network throttling, real GitHub Pages compression. |
| 8.2 Local storage | 🟡 | IndexedDB behind `LearningStore`, with an in-memory fallback. When the fallback is active, a notice says the data will be lost on close and links to the backup page (checked in Chromium with IndexedDB forced to fail, EN and FR, and at 375px; not checked in a real private window or in Firefox/Safari). Quota errors on write also switch to the fallback, which is not tested separately. |
| 8.3 Backup and restore | ✅ | Versioned JSON, SHA-256 checksum, 5 MB and 5000-record limits, merge and replace modes, corrupted files refused with a message. Unit-tested. |
| 8.4 Offline mode | 🟡 | Service worker (`@angular/service-worker`, production build only): app shell and all course files are cached on the first visit; images and the SQL engine are cached when first used. Checked in Chromium on a production build under `/optimal/`: reload and navigation while offline, and a new deploy replacing old files (applied on the second reload). A web manifest (`public/manifest.webmanifest`, icons in `public/icons/`) makes the app installable: Chromium reports no manifest or installability errors on a production build under `/optimal/`. A notice offers to reload when a new version is ready. Not checked: Firefox, Safari, the deployed site, an actual install on a phone or desktop. Search index and learner data were not tested offline separately. |
| 8.5 GitHub Pages | 🟡 | Deployment is manual (`workflow_dispatch`); pull requests only run the build. The workflow builds with `--base-href /optimal/`, runs `icons:check`, and copies `index.html` to `404.html` so deep links and refreshes work (GitHub Pages answers those with HTTP status 404 but serves the app). Tests and `catalog:check` run in `ci.yml` on every pull request and push to `main`, which the `main` ruleset requires. The last manual deploy before this review was on 2026-12-04, so the live site predates the update notice, the web manifest, syntax highlighting and the 0.1.0 release until the owner deploys again. The live site could not be fetched from the review environment, so it was not re-checked. |
| 8.6 Documentation | 🟡 | README rewritten and merged; this file is new. Screenshots should be refreshed to the deployed version. |

## Suggested order (smallest meaningful step first)

1. **Gap detection per chapter** with central thresholds (80/50%) and a "not assessed" state. The data already exists per chapter in the quiz attempts.
2. **Recommendations**: for each weak chapter, a reason and a link to the chapter or the review. Never link to missing content.
3. **Dashboard**: started/finished courses, reviews due, global progress, using real data only.
4. **Copy button** on code blocks (no new dependency).
5. **Offline** (service worker) and the **non-persistent storage notice**.
6. **Accessibility audit** (axe) on the main pages, then fixes; move the hard-coded skip link text to the translation files.
7. Goals, flashcards, KaTeX and syntax highlighting only if the previous steps are stable and a course needs them.
