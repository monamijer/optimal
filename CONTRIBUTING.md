# Contributing to Optimal

Thanks for taking the time to contribute. Every useful improvement matters — from fixing a typo in a lesson to improving the application itself.

Optimal is a free, open-source learning platform. Its courses are Markdown files in this repository, and its learning tools run in the browser. You can contribute to the course content without knowing Angular.

---

## Choose a way to contribute

| If you want to… | A good place to start |
|:--|:--|
| Fix a typo or clarify a lesson | Edit a file under `public/courses/` |
| Add or improve a quiz | Update a chapter's Markdown file |
| Improve a French translation | Review the matching `.fr.md` file |
| Fix a bug or improve the interface | Look through the application code |
| Add a course or a chapter | Read [docs/ADDING-COURSES.md](docs/ADDING-COURSES.md) |

New contributors can start with issues labelled [`good first issue`](https://github.com/monamijer/optimal/labels/good%20first%20issue).

## Getting started

### 1. Fork and clone the repository

Fork the project on GitHub, then clone your fork:

```bash
git clone https://github.com/<your-user-name>/optimal.git
cd optimal
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the development server

```bash
npm start
```

Open [http://localhost:4200](http://localhost:4200) in your browser. The project runs its catalog and icon generation steps before starting.

---

## Contributing course content

You do not need Angular to improve a lesson. Course material lives in:

```text
public/courses/<course_id>/
```

A chapter has an English Markdown file (`name.md`) and a French translation (`name.fr.md`).

### A simple content contribution

1. Choose a chapter and make a focused improvement: fix a typo, clarify an explanation, add a useful example, or improve a quiz question.
2. Keep the English and French versions aligned when editing translated content.
3. Preserve the existing Markdown and quiz conventions.
4. Run the catalog check before opening your pull request:

```bash
npm run catalog:check
```

The check validates the course content and generated catalog. In particular, chapters need a quiz, English and French versions must have the same number of quizzes, and code fences must be closed.

### Quiz format

Quiz questions use a fenced `quiz` block. For example:

````markdown
```quiz
Which expression is equal to a[3]?
- [ ] a + 3
- [x] *(a + 3)
- [ ] &a + 3
> The index is added to the address, then the result is dereferenced.
```
````

For more detail, see [docs/ADDING-COURSES.md](docs/ADDING-COURSES.md).

---

## Contributing to the application

The application is built with Angular 19 and TypeScript. Keep changes consistent with the existing architecture and conventions.

The main application code is organized under `src/app/`:

```text
src/app/
├── core/       global services
├── layout/     layout components
├── shared/     reusable UI components
└── features/   application features
```

When changing application code:

- Prefer standalone components and modern Angular patterns, including signals.
- Keep components focused; put reusable logic in services where appropriate.
- Follow the existing feature-based structure.
- Use Bootstrap utilities where they fit the existing design.
- Keep styles consistent and avoid unnecessary dependencies.

---

## Checks before opening a pull request

Run the checks relevant to your changes. The full set used by the project is:

```bash
npm run catalog:check   # validates courses and the generated catalog
npm run test:scripts    # tests the build scripts
npx ng test --watch=false
npm run build
```

End-to-end tests (a real browser on the production build: pages, accessibility with axe, quiz, highlights, backup round trip) run in CI as the `e2e` job. To run them locally:

```bash
npx playwright install chromium   # once
npm run build:e2e
npm run e2e
```

Please do not submit a change that introduces failing checks. If a check cannot be run in your environment, mention that in the pull request.

---

## Open a pull request

1. Create a branch for your change:

   ```bash
   git checkout -b docs/describe-your-change
   ```

2. Make your changes and run the relevant checks.
3. Commit with a clear, concise message:

   ```bash
   git add .
   git commit -m "docs: clarify database lesson"
   ```

4. Push your branch to your fork:

   ```bash
   git push origin docs/describe-your-change
   ```

5. Open a pull request against the `main` branch of this repository.

In the pull request description, explain:

- **What** you changed.
- **Why** the change is useful.
- **How** you checked it (include commands run, or explain what you could not run).

For visual changes, include a screenshot when it helps reviewers understand the result. Keep pull requests focused: small, clearly scoped changes are easier to review.

---

## Reporting bugs and requesting features

Open a [GitHub issue](https://github.com/monamijer/optimal/issues). For a bug report, include:

- A clear description of the problem.
- Steps to reproduce it.
- What you expected to happen and what happened instead.
- Browser and operating system details, when relevant.
- A screenshot or error message, if useful.

For a feature request, describe the problem you want to solve before proposing a solution.

## Community

Be respectful, constructive, and open to feedback. The goal is a welcoming project where people can learn from one another while improving the platform.

Thank you for helping make Optimal better.
