# Acceptance status

A practical snapshot of how the product compares with the original Optimal 2.0 goals. This is an implementation review, not a promise that every browser or device has been tested.

**Status:** ✅ implemented and checked · 🟡 implemented, with gaps in coverage · ⚪ not currently needed · ❌ not implemented.

## How to read this audit

The review covered the code, 122 unit tests and Chromium checks in English and French. Checks included navigation, quizzes, progress, learning tools, responsive layouts and selected accessibility states.

It did **not** cover Firefox, Safari, screen readers, real phones or a fresh audit of the deployed site. A feature marked as implemented may still need those checks.

## Learning experience

| Area | Status | Notes |
|---|---|---|
| Chapters and navigation | ✅ | One chapter at a time, previous/next navigation, table of contents and chapter position. |
| Progress and resume | ✅ | Completed chapters, progress, last visit and last-read chapter are saved. |
| Dashboard | ✅ | Overall progress, courses in progress, completed courses and suggested next steps. |
| Learning goals | 🟡 | Daily question targets and course completion dates work. Reminders and multi-course goals are not included. |
| Quizzes and mastery | ✅ | Feedback, saved attempts, chapter-level mastery and weak-spot detection. |
| Recommendations and review | ✅ | Next-step recommendations and spaced review are available. |
| Flashcards and statistics | 🟡 | Both work, including course-level statistics. More browser and accessibility coverage remains. |

## Reading and organisation

| Area | Status | Notes |
|---|---|---|
| Search | ✅ | Searches course content and works offline after the service worker has cached the app. |
| Notebook and highlights | ✅ | Notes and highlights are stored separately from course content and included in backups. |
| Table of contents | ✅ | Shows the current chapter and its headings, with locked and completed states. |
| Markdown and code | ✅ | Sanitised Markdown, copyable code blocks and lazy syntax highlighting. |
| Math | ⚪ | No course currently needs a math renderer. Add one when real content requires it. |

## Interface and accessibility

| Area | Status | Notes |
|---|---|---|
| Visual system and reading layout | ✅ | Shared design tokens, readable line length and responsive chapter navigation. |
| Responsive layouts | ✅ | Main pages checked at phone, tablet and desktop widths. |
| Accessibility | 🟡 | Automated axe checks and selected keyboard paths are clean. Screen-reader and cross-browser checks remain. |
| Loading and error states | 🟡 | Catalogue and full-course failures have retry states. A single missing chapter still needs better handling. |
| Dark mode and reduced motion | 🟡 | Both are implemented. Full cross-page contrast and browser coverage remain. |

## Storage, backup and deployment

| Area | Status | Notes |
|---|---|---|
| Local storage | 🟡 | IndexedDB with an in-memory fallback and a warning when data will not persist. More quota and browser testing is needed. |
| Backup and restore | ✅ | Versioned JSON, checksum validation, merge and replace modes. |
| Performance | 🟡 | The production build is within its initial JavaScript budget. Lighthouse and throttled mobile-network measurements remain. |
| Offline use and install | 🟡 | Service worker and install metadata are in place; Firefox, Safari and real-device checks remain. |
| GitHub Pages | 🟡 | CI checks builds and tests. Deployment is manual, so the live site may lag behind the repository. |
| Documentation | 🟡 | Core documentation has been refreshed; remaining guides are being simplified. |

## What still matters most

1. Handle storage failures and recovery more clearly.
2. Report and retry individual chapter-loading failures.
3. Test Firefox, Safari and real assistive technology.
4. Clarify the legacy authentication and access model.
5. Strengthen backup migration and recovery tests.

See the [roadmap](ROADMAP.md) and the related GitHub issues for current work. This file should be updated when implementation or test coverage changes—not simply because a feature exists in the code.
