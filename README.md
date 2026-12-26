# Optimal

<div align="center">
  <p><strong>Learn by doing. No account, no server: your progress stays in your browser.</strong></p>
  <p>Optimal is a free, open-source learning platform. Courses are plain Markdown files in this repository, with quizzes, short-answer exercises and spaced review built in. Everything runs in the browser (Angular 19), in English and French.</p>
  <p><a href="https://monamijer.github.io/optimal/"><strong>→ Try it: monamijer.github.io/optimal</strong></a></p>
  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green" alt="License: MIT"></a>
    <a href="https://angular.dev"><img src="https://img.shields.io/badge/Angular-19-red" alt="Angular 19"></a>
    <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-brightgreen" alt="PRs welcome"></a>
  </p>
  <img src="docs/img/home.png" alt="Home page with the binary search demo" width="900">
</div>

---

## Why it exists

Most course material lives in scattered PDFs, or on platforms that need an account and a server.

Optimal asks a different question: what if a course were a folder of Markdown files that anyone can read, fix and translate with a pull request, and the learning tools ran entirely on the learner's device?

**What it shares with MDN and freeCodeCamp:**

It is free, and anyone can fix or extend the content in the open.

**What is different:**

- 🖥️ Frontend only: no backend, no account needed to learn
- 💾 Progress and notes live in your browser (IndexedDB) and can be exported to one file
- 🔓 The next chapter opens after you pass the chapter quiz (70%)
- 🎯 A few deep courses instead of a very large catalogue

Optimal is small on purpose. It does not compete with their breadth; it explores a different design: local-first, content as code, learning by retrieval.

---

## What is inside

Seven courses, each with objectives, worked examples, quizzes and exercises:

- **C by practice** — the structure of *The C Programming Language*, built around a small key-value database, with every example compiled and run
- **Algorithms and data structures**
- **Databases and SQL**
- **Computer networking**
- **Computer security**
- **Linux fundamentals** — the shell, files, permissions, processes, packages, disks, booting and networking, with every command run on a real machine
- **Arch Linux from scratch** — a by-hand install in a virtual machine, then maintenance, graphical environments, dotfiles, encryption and a first hardening pass

Linux fundamentals and Arch Linux are also available in French as separate courses (*Les bases de Linux*, *Arch Linux de zéro*).

### Learning tools

- **Quizzes with a gate** — pass 70% to open the next chapter; a failed quiz can be retaken after 24 hours (a nudge to review, not an anti-cheat system, since everything runs on the client)
- **Short-answer exercises** with hints and explanations
- **Spaced review** of questions you missed, and a **weak spots** page
- **Flashcards** built from the quizzes you have taken and from cards written in the chapters, with a review schedule (a card comes back after 1 to 30 days, depending on how well you knew it)
- **Explain in your own words** prompts: write first, compare with a model answer, judge yourself; explanations you found incomplete come back on the weak spots page
- **Goals** — a daily number of questions, or a date by which to finish a course (no streaks, no penalty for a missed day)
- **Statistics** overall and by course
- **Personal notebook** (highlights, notes and your explanations), kept separate from the course content
- **Backup** — export and import your data as one file
- **Works offline** after the first visit (a service worker caches the app and the courses)
- Search, light and dark themes, English and French

---

## Run it locally

```bash
git clone https://github.com/monamijer/optimal.git
cd optimal
npm install
npm start          # http://localhost:4200
```

### Checks used before every pull request

```bash
npm run catalog:check   # validates every course and the generated catalog
npm run test:scripts    # tests for the build scripts
npx ng test --watch=false
npm run build
```

---

## Contribute in 15 minutes

You do not need to know Angular. Most contributions are Markdown:

- **Fix a typo or an unclear sentence** in any chapter under `public/courses/`
- **Add a quiz question** to a chapter (a fenced block, see [docs/ADDING-COURSES.md](docs/ADDING-COURSES.md))
- **Review a French translation** (the French is written by an AI assistant and needs native eyes)
- **Write a new chapter or course**: `npm run course:new -- my_course "My course"`

**Ready to contribute?**

Look for issues labelled [`good first issue`](https://github.com/monamijer/optimal/labels/good%20first%20issue). Read [CONTRIBUTING.md](CONTRIBUTING.md), open a pull request, and once it is merged your photo appears in the list below.

---

## Contributors


<a href="https://github.com/monamijer/optimal/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=monamijer/optimal" alt="Photos of the people who contributed to Optimal" />
</a>

---

## Stack and principles

Angular 19 (standalone components, signals), TypeScript, Bootstrap 5, Marked with DOMPurify (all Markdown is treated as untrusted), IndexedDB behind a `LearningStore` interface, and a build script that generates the course catalog from the content.

The direction is in [docs/ROADMAP.md](docs/ROADMAP.md).

---

## Known limits

- **Frontend only:** there is no server, so no sync between devices (use the backup file) and quiz gates can be bypassed by a determined user
- **Browser storage:** can be cleared by the browser: export a backup now and then
- **Browser compatibility:** tested mainly in Chromium; Firefox and Safari reports are welcome

---

## License

[MIT](LICENSE)
