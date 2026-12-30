# Optimal — Product and architecture roadmap

## Product direction

Optimal is a **local-first learning companion** built around one loop:

**Learn → Practise → Explain → Measure**

The goal is not to maximise the number of courses or add gamification for its own sake. The priority is to help learners understand technical subjects, practise retrieval, identify weak areas and retain control of their learning data.

Optimal currently runs as a frontend-only Angular application. It does not require an account or an application server. Learning records are stored in the browser; backup files provide portability, but there is no automatic cross-device synchronisation.

## Current product foundations

The following capabilities are already present in the application and should be treated as foundations, not future roadmap items:

- Course catalogue generated from course metadata.
- Lazy-loaded Angular routes and feature-oriented application structure.
- Markdown course rendering with sanitisation through DOMPurify.
- Chapter quizzes, short-answer exercises and progression gates.
- Flashcards and spaced review.
- Personal explanations, notes and highlights.
- Daily goals, deadlines and learning statistics.
- Local data storage behind the `LearningStore` abstraction.
- Backup export and import.
- Search, English/French interface support, themes and offline/PWA support.
- Automated checks for course metadata and project scripts, plus unit and browser tests.

The course catalogue and shipped features can evolve independently of this roadmap. Course content itself is maintained separately from learner data.

## Architecture principles

1. **Local-first by default.** Do not introduce an account or server dependency unless it solves a clearly defined learner problem.
2. **Keep storage replaceable.** Features use the `LearningStore` abstraction rather than depending directly on IndexedDB.
3. **Treat course content as data.** Course metadata drives the generated catalogue; avoid hard-coded course lists in application code.
4. **Keep learner data separate.** Progress, answers, notes and explanations must never be stored in course content files.
5. **Prefer simple Angular patterns.** Standalone components, signals, dependency injection, lazy routes and strict typing; add heavier state-management infrastructure only when justified.
6. **Treat rendered content as untrusted.** Keep Markdown sanitisation in place and validate imported data before storing it.
7. **Make quality measurable.** Unit tests for business logic, end-to-end coverage for critical learner journeys, accessibility checks and real-browser validation.

## Roadmap

| Priority | Area | Next work | Why it matters |
|---|---|---|---|
| **P0** | Data reliability | Harden IndexedDB failure handling, volatile-storage warnings and recovery paths; test quota and transaction failures. | Learners must not mistake temporary in-memory storage for durable progress. |
| **P0** | Course loading | Make partial chapter-load failures visible and retryable instead of silently presenting an incomplete course. | A learner should know when course content did not load. |
| **P0** | Browser compatibility | Validate critical journeys on Firefox and Safari/WebKit, including storage, offline use and restore. | Chromium success alone does not establish cross-browser reliability. |
| **P1** | Automated quality | Expand CI coverage for critical end-to-end journeys, accessibility and supported browsers; keep checks reproducible. | Catch regressions before deployment. |
| **P1** | Product and access model | Decide whether legacy login, registration, roles and premium access belong in a frontend-only product; remove misleading security claims or document a future server-backed design. | The implementation and the product promise must agree. |
| **P1** | Backup lifecycle | Review backup schema evolution, migration strategy, import validation and recovery messaging. | Backups are only useful when they remain restorable across versions. |
| **P1** | Accessibility and usability | Audit keyboard navigation, screen-reader announcements, focus management, contrast and small-screen layouts. | Learning interactions must work beyond a mouse and desktop screen. |
| **P2** | Learning insight | Improve mastery and weak-area summaries using quiz, exercise and review evidence rather than time-on-page. | Help learners decide what to practise next. |
| **P2** | Content discovery | Review global search relevance, filters and navigation between related courses and chapters. | Make existing material easier to find and connect. |
| **P2** | Authoring workflow | Improve course-authoring validation, templates and contributor guidance. | Make contributions safer and easier to review. |

## Explicitly out of scope for now

- **No backend or account system by default.** Any move to accounts, roles, paid access or synchronisation requires a separate product and security decision.
- **No gamification-first work.** Streaks, badges and leaderboards should not take priority over learning quality and data reliability.
- **No course-content changes as part of infrastructure work.** Application and documentation improvements should remain separate from course authoring unless a task explicitly says otherwise.
- **No cloud backup integration yet.** First make local export, import and recovery dependable; only then evaluate an optional provider and its privacy implications.

## Backup and data portability

Browser storage can be cleared or evicted, and local data is not automatically synchronised between devices. The current export/import feature is therefore an important part of the product, not an optional convenience.

The next improvements should focus on:

1. Clear feedback when the browser is using volatile in-memory storage.
2. Reliable validation and safe handling of imported backup files.
3. A deliberate schema-version migration policy before the format changes.
4. Clear guidance on when and how to export a backup.
5. Testing restore flows, including older supported backup versions and malformed files.

A cloud provider should only be considered after these local guarantees are tested and documented.

## Decisions and known limits

- Client-side progression gates are learning prompts, not security controls; users can bypass them.
- There is no automatic synchronisation across browsers or devices.
- Browser storage is not a substitute for a backup file.
- Any premium or role-based restriction implemented entirely in public frontend code cannot provide real access control.
- Cross-browser, assistive-technology and real-device behaviour must be verified through testing, not assumed from a successful build.

## Working method

For each substantial improvement:

1. Open or update a focused GitHub issue describing the problem and expected behaviour.
2. Keep the change scoped to one concern.
3. Add or update automated tests where practical.
4. Run the relevant project checks before opening a pull request.
5. Record browser/device limitations and manual test results when automation cannot cover them.

The roadmap is a prioritised direction, not a promise that every item will be implemented in order. Revisit priorities when evidence from tests and learner feedback changes.
