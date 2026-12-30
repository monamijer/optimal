# Optimal

<p align="center">
  <strong>Learn by doing. No account, no server: your progress stays in your browser.</strong>
</p>

<p align="center">
  Optimal is a free, open-source learning platform built around practical courses, active recall and spaced review. Courses are maintained as Markdown files; the learning tools run entirely in the browser.
</p>

<p align="center">
  <a href="https://monamijer.github.io/optimal/"><strong>Try Optimal →</strong></a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green" alt="MIT License"></a>
  <a href="https://angular.dev"><img src="https://img.shields.io/badge/Angular-19-red" alt="Angular 19"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/Contributions-welcome-brightgreen" alt="Contributions welcome"></a>
</p>

<p align="center">
  <img src="docs/img/home.png" alt="Optimal home page" width="900">
</p>

---

## Why Optimal?

A lot of technical learning material is scattered across PDFs, articles and platforms that require accounts. Optimal takes a different approach: courses are open files in the repository, and the tools for learning are available directly in the browser.

Its principles are:

- **Local-first:** no account or application server is needed to study.
- **Content as code:** courses are Markdown files that can be reviewed, corrected and translated through pull requests.
- **Learn by retrieval:** quizzes, exercises, flashcards and written explanations help learners practise rather than only read.
- **Learner-owned data:** progress and personal notes stay in browser storage and can be exported.

Optimal favours a smaller collection of practical courses over a huge catalogue.

## Courses

The catalogue currently contains **10 course entries**, including French editions of two courses:

- **C by practice** — C fundamentals and data structures, with examples designed to be compiled and run.
- **Algorithms and data structures**
- **Databases and SQL**
- **Computer networking**
- **Computer security**
- **Linux fundamentals**
- **Arch Linux from scratch**
- **Digital forensics: from disk image to timeline**
- **Les bases de Linux** — French edition.
- **Arch Linux de zéro** — French edition.

Course availability and chapter content are defined by the catalogue and course files in the repository.

## Learning tools

Optimal includes:

- **Chapter quizzes** with feedback and progression gates. A passing score is 70%; the gate is a learning prompt, not a security boundary.
- **Short-answer exercises** with hints and explanations.
- **Spaced review** for questions answered incorrectly.
- **Flashcards** with scheduled review.
- **Explain in your own words** prompts, with personal answers that can be revisited.
- **Daily goals and course deadlines.**
- **Learning statistics**, including course-level views.
- **A personal notebook** for highlights, notes and explanations.
- **Backup and restore** through a portable data file.
- **Search**, light and dark themes, and English/French interface support.
- **Offline use** after the application and relevant content have been cached by the service worker.

## Privacy and data

Optimal has no application backend and does not require an account to learn. Learning records are stored locally in the browser using IndexedDB. They are not automatically synchronised between browsers or devices.

Browser storage can be cleared or evicted. Export a backup regularly, especially before clearing site data or changing devices. Importing a backup is the way to move local learning data to another browser.

Because the application is frontend-only, client-side progression gates are not a security mechanism and can be bypassed by a determined user.

## Run locally

Requirements: a supported Node.js version and npm.

```bash
git clone https://github.com/monamijer/optimal.git
cd optimal
npm install
npm start
```

The development server is available at http://localhost:4200.

## Checks before a pull request

Run the relevant checks for your changes. The core project checks include:

```bash
npm run catalog:check
npm run test:scripts
npx ng test --watch=false
npm run build
```

For changes to course metadata or content, also run the catalogue and content validation scripts documented in [docs/ADDING-COURSES.md](docs/ADDING-COURSES.md).

## Contribute

You do not need to know Angular to contribute. Useful contributions include:

- Fixing a typo or clarifying an explanation in a course.
- Improving an exercise, quiz or worked example.
- Reviewing a French translation.
- Improving the application, tests or documentation.
- Proposing a new course or chapter.

Start with [CONTRIBUTING.md](CONTRIBUTING.md), then look for issues labelled [good first issue](https://github.com/monamijer/optimal/labels/good%20first%20issue). Open an issue first if the change is substantial so its scope can be discussed.

## Technology

Optimal is built with Angular 19, TypeScript, Bootstrap 5, Marked and DOMPurify. Learning data is accessed through a `LearningStore` abstraction backed by IndexedDB. A build script generates the course catalogue from course metadata.

See the [product and architecture roadmap](docs/ROADMAP.md) for the current direction.

## Known limitations

- No account system, server-side synchronisation or cross-device sync.
- Local data depends on browser storage; keep a backup.
- Client-side quiz gates are not tamper-proof.
- Browser and assistive-technology compatibility should be validated across real devices; Chromium coverage alone is not sufficient.

## License

Optimal is released under the [MIT License](LICENSE).
