# Optimal — Roadmap

## Where we are

Optimal is a local-first learning app. It runs in the browser, needs no account, and keeps learning progress on the learner's device.

The main learning features are already in place: courses and quizzes, exercises, flashcards, spaced review, notes, goals, statistics, search, offline support and backup/restore.

The next step is not to add lots of new features. It is to make the app more reliable, easier to use and clear about what it can and cannot do.

## What we should work on next

### 1. Protect learners' data
Make local storage more reliable. If the browser cannot save data, tell the learner clearly instead of letting them assume everything is safely stored. Improve recovery and test difficult cases such as storage limits and interrupted transactions.

Related issue: [#184 — IndexedDB reliability](https://github.com/monamijer/optimal/issues/184)

### 2. Make course loading more reliable
If a chapter fails to load, show which one is missing and let the learner try again. A course should not look complete when some of its content did not load.

Related issue: [#185 — Course loading failures](https://github.com/monamijer/optimal/issues/185)

### 3. Test beyond Chromium
Check the important learning journeys in Firefox and Safari too. Pay special attention to saved progress, offline use and backup/restore.

Related issue: [#187 — Browser testing](https://github.com/monamijer/optimal/issues/187)

### 4. Be clear about accounts and access
Optimal is currently a frontend-only app. Login, roles or premium labels must not suggest stronger security than the app can actually provide. Decide what should remain and document it honestly.

Related issue: [#186 — Authentication and access model](https://github.com/monamijer/optimal/issues/186)

### 5. Keep backups dependable
Make sure backup files can be checked, imported safely and supported as the app changes. Document how older backup versions will be handled.

Related issue: [#188 — Backup migration and recovery](https://github.com/monamijer/optimal/issues/188)

## Later improvements

Once the foundations above are solid, we can look at:
- Better learning summaries that show what needs more practice.
- Improving search and finding related lessons.
- Making course creation and contribution easier.
- Improving accessibility and the experience on smaller screens.

## Principles

- Keep the app local-first. Do not add a server or accounts without a clear reason.
- Keep learner data separate from course content.
- Treat browser storage as fallible and encourage regular backups.
- Treat quizzes and course access gates as learning tools, not security controls.
- Prefer small, tested improvements over adding features just for the sake of it.

This roadmap is a guide, not a fixed contract. We should adjust it when testing and learner feedback show that something else matters more.
