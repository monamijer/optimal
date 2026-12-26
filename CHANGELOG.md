# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/). Versions follow [Semantic Versioning](https://semver.org/); 0.x means the platform is not feature-complete yet.

## [0.7.0] - 2026-12-26

### Courses
- Arch Linux de zéro, the French version of Arch Linux from scratch, as a separate course with its own progress: 19 chapters, translated in the same order. Commands, paths, URLs and quiz answers match the English course; each outside link carries a reason in French and says when the page is in English.

### Fixed
- The sidebar and catalog showed the raw key "cat.Systèmes" instead of "Systèmes" (or "Systems" in English) for the Linux and Arch courses.

### Quality
- The catalog build now fails when a course category has no label in both languages, so a missing label can no longer reach the site.
- The French Arch course was crawled end to end on the production build, chapter by chapter, at 320 px in light and dark themes with accessibility scans: no overflow, no console error and no violation. That crawl was temporary and is not part of the test suite.

### Documentation
- The README lists the current courses (it still said five) and mentions the French versions.

## [0.6.0] - 2026-12-22

### Courses
- Linux fundamentals, a new free course of 11 chapters: what Linux is, the shell and the file tree, files and text, getting help, permissions, processes and services, packages, disks and filesystems, how a machine boots, networking and SSH, and shell scripts. Every chapter ends with an In the field exercise tied to system administration, security, forensics or penetration testing.
- Arch Linux from scratch, a new course of 19 chapters: install by hand in a virtual machine, then maintenance and recovery, X, Wayland and window managers, dotfiles, the terminal toolkit, fonts and themes, boot splash and sound, disk encryption with LUKS, Secure Boot and the TPM, hardening, and where to go next.
- Les bases de Linux, the French version of Linux fundamentals, as a separate course with its own progress. Commands, URLs and quiz answers match the English course.

### Learning
- Chapters can end with a further-reading block: a short list of outside sources (manual pages, wikis, books, videos, discussions) with a badge for the kind of site, a reason to read each one, and one detour chosen for curiosity. The catalog build rejects malformed blocks.

### Quality
- A weekly link check opens or updates a single issue when a resource link is broken, has moved, or cannot be verified, and does not report broken links when the network itself is down.
- End-to-end checks for the new courses at 320 px in light and dark themes, with accessibility scans, were run for every chapter before it was merged.

## [0.5.0] - 2026-12-13

### Learning
- Flashcards follow a review schedule: after each self-rating a card comes back after 1 day (missed), 2 days (almost) or 3, 7, 14 and 30 days for consecutive "knew it" ratings. A session lists new cards first, then the cards due, and the deck list shows how many are due today. Older ratings and backups keep working.
- A second goal type: finish a course by a date. The dashboard shows chapters left, days left and, with a week or more left, the pace in chapters per week. A passed date is only reported, with no penalty. Goals are kept in the browser and in backups.

### Quality
- The flashcard end-to-end test waits for stored progress and for the deck to load, and reports the cards it saw when it fails (it failed intermittently on a loaded machine).
- End-to-end tests for the review schedule and the course goal (English and French, 320 px, accessibility checks).

### Documentation
- The README lists the current features (review schedule, explain prompts, goals, statistics, notebook). The course authoring guide no longer says quiz results are not saved.

## [0.4.1] - 2026-12-12

### Fixed
- Wide tables in chapters no longer push the page sideways on phones: they scroll inside their own labelled, keyboard-focusable region (six chapters were affected).
- A long unbroken word or code token no longer overflows the page or a quiz option at 320 px.
- Links inside text are underlined, so they no longer rely on colour alone (WCAG 1.4.1); ten chapters of the C course were affected.

### Quality
- End-to-end test for the scrolling table region at phone width.

## [0.4.0] - 2026-12-11

### Learning
- "My explanations" in the notebook: your own explanations with their question, your self-assessment and a link back to the chapter, with a delete button
- "Explanations to revisit" on the weak-spots page: explanations you judged partly complete or missing key ideas, with a link to rewrite them. The self-assessment still affects no quiz, statistic or chapter access
- Explain-in-your-own-words prompts in five more chapters (recursion, transactions, TCP and UDP, cryptography, C pointers), in English and French

### Quality
- End-to-end tests for flashcards and explain blocks written inside chapters

## [0.3.0] - 2026-12-09

### Learning
- "Explain in your own words" blocks: write an explanation first, then compare it with a model answer and judge it yourself. Saved in your browser and included in backups; it does not affect quizzes, statistics or chapter access.
- Flashcards for 18 more chapters across all five courses (English and French), written from each chapter's key takeaways.

### Quality
- End-to-end tests in a real browser (pages, accessibility with axe, quiz, highlights, backup round trip), run in CI as a separate `e2e` job.

## [0.2.0] - 2026-12-08

### Learning
- Flashcard blocks written in a chapter (front, `---`, back): collapsed answer in the chapter, card in the deck once the chapter is quizzed or marked done.
- Free-standing notes in the notebook (optionally about a course), kept in backups.
- Statistics: per-course breakdown; "today" stays correct in a tab left open past midnight.
- The course reopens at the chapter you were reading (kept across backups).
- Course cards show three states: not started, in progress, completed.

### Reading
- Comfortable line length and an "In this chapter" contents panel on small screens.
- Contents links are real URLs (shareable, copy link, open in a new tab).
- Smooth scrolling and transitions respect the reduced-motion setting.
- Chapter and course error states with a retry button.

### Search
- An incomplete search index is reported and retried instead of showing a misleading "No result".

### Interface
- Colour and type-scale tokens; better contrast of highlights, gates and the active search result.
- Correct singular forms in French ("1 chapitre", "1 carte").

### Documentation
- Acceptance status refreshed; manual test checklist for browsers, devices and screen readers.

## [0.1.0] - 2026-12-05

First tagged version. It covers the work tracked by the acceptance criteria in `docs/ACCEPTANCE-STATUS.md`.

### Learning
- Guided path with chapter completion and previous/next navigation.
- Quizzes in Markdown, short-answer exercises and runnable SQL exercises (in-browser SQLite).
- Spaced review, flashcards built from quizzes, "My weak spots" page.
- Mastery per chapter, recommendations, student dashboard, learning statistics, daily question goal.
- Reading notebook (highlights and personal notes), backup and restore of learner data.
- Global search over course content (`/` or `Ctrl+K`).

### Courses (English and French)
- Algorithms, Databases and SQL, Computer networking, Computer security, C by practice.
- Content audit of the four non-C courses: code and commands run, wording fixed, objectives and key takeaways added.

### Interface
- French and English interface; paper-and-ink design with one blue.
- Copy button and lazy syntax highlighting (highlight.js) on code blocks.
- Accessibility pass: landmarks, skip link, contrast, accessible names.

### Offline and installable
- Service worker caching the app and the courses.
- Reload prompt when a new version is ready.
- Web manifest and app icons (installable app).
- Warning when learner data is only kept in memory.

### Performance and tooling
- Markdown parser and syntax highlighter kept out of the initial bundle; Bootstrap trimmed to what the site uses.
- CI runs tests and content checks on pull requests and on pushes to `main`; deployment is manual.
