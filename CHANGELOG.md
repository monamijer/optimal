# Changelog

Format based on [Keep a Changelog](https://keepachangelog.com/). Versions follow [Semantic Versioning](https://semver.org/); 0.x means the platform is not feature-complete yet.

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
