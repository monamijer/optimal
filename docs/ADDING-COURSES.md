# Adding or Updating a Course

Optimal does not yet include an in-app course editor. This feature is planned for Phase 5 (see [`docs/ROADMAP.md`](ROADMAP.md)).

Courses are maintained as Markdown files in `public/courses/`. This guide explains how to create and update them.

## Quick Start

Run the following commands:

```bash
npm run course:new -- data_structures "Data Structures" --category "Computer Science Fundamentals"
npm run course:chapter -- data_structures stacks.md "Stacks"

# Edit the Markdown files and course.json, then:
npm run catalog        # Regenerate the catalog and report empty chapters
npm start              # Preview the course locally
```

Once complete, create a branch, commit your changes (including `public/courses/catalog.json`), and open a pull request.

### `course:new` Options

- `--premium`: Restrict course access to premium members.
- `--icon bi-xxx`: Set a [Bootstrap Icons](https://icons.getbootstrap.com/) icon.
- `--lang en|fr`: Set the chapter template language (`en` by default).

**Content standard:** All course content and source code must be written in English. Use English identifiers in code. The application interface remains in French.

## Course Structure

Each course is stored in its own directory:

```text
public/courses/<id>/
  course.json
  introduction.md
  sorting.md
```

### `course.json` Fields

| Field | Description |
|---|---|
| `title` | Display title |
| `category` | Category used in the navigation menu and course catalog |
| `icon` | Bootstrap Icons identifier |
| `accessLevel` | `free` or `premium` |
| `description` | One sentence describing what learners will be able to do after completing the course |
| `tags` | Topics, technologies, and difficulty level |
| `chapters` | Markdown filenames in reading order |

### Course ID

The directory name serves as the course ID.

Use lowercase letters, numbers, and underscores only.

The ID is included in the course URL (`/courses/<id>`). Do not change it after publication.

## Writing a Chapter

Follow these guidelines:

- Use one `#` heading for the chapter title, followed by `##` and `###` headings.
- Headings are used to generate the table of contents, support search, and create links to specific sections.
- **All headings must be unique across the entire course.** Since chapters are displayed on a single page, duplicate headings can cause ambiguity in navigation and search. For example, use `Key takeaways: sorting` instead of repeating `Key takeaways`.
- The main `#` heading must also differ from the Markdown filename. For example, use `# Sorting Algorithms` in `sorting.md`, not `# Sorting`.
- `npm run catalog` reports both types of heading conflicts.
- State the learning objective at the beginning of each chapter.
- End each chapter with key takeaways and a quiz.
- Keep paragraphs focused on a single idea.
- Use examples before definitions when appropriate.
- Place code in fenced blocks with the appropriate language identifier (for example, `c` or `js`).
- Chapters containing fewer than 50 words are flagged by `npm run catalog` for completion.

## Chapter Quizzes

Quizzes use the following Markdown syntax:

```markdown
```quiz
What is the time complexity of binary search?

- [ ] O(n)
- [x] O(log n)
- [ ] O(n²)

> Each comparison eliminates half of the remaining elements.
```
```

### Quiz Rules

- One `[x]` indicates a single-answer question (radio buttons).
- Multiple `[x]` markers indicate a multiple-answer question (checkboxes).
- The explanation line (`>`) is optional.
- Invalid quizzes, including those without a correct answer or with fewer than two options, are displayed as code blocks.
- Quiz answers are saved in the learner's browser only (never sent anywhere). They feed the chapter gate, the statistics, the weak spots page and the flashcard decks.

## Flashcards

A chapter can carry its own flashcards, besides the cards made from its quiz questions:

````markdown
```flashcard
What does Big O notation describe?
---
How the cost of an algorithm grows with the size of its input.
```
````

- The line `---` separates the front from the back; both sides accept Markdown and must not be empty.
- In the chapter the card shows the question with a collapsed answer ("Show answer").
- In the flashcard decks the card appears once the learner has taken the quiz of the chapter or marked it as done.
- A block without the separator or with an empty side is displayed as a code block.

## Explain in your own words

A chapter can ask the learner to explain an idea before seeing the answer:

````markdown
```explain
In your own words: why is a binary search faster than a linear search?
---
Each step halves the remaining range, so ten times more data adds only a few steps.
```
````

- The line `---` separates the prompt from the model answer; both sides accept Markdown and must not be empty.
- The model answer stays hidden until the learner has written something and pressed "Save and compare".
- The learner then judges their own explanation (key ideas missing / partly / covers the key ideas). This is a self-assessment: it changes no quiz result, statistic or chapter gate.
- The text is stored in the learner's browser (collection `explanations`), apart from the course, and is included in backups.
- A block without the separator or with an empty side is displayed as a code block.

## Further reading (resources block)

A chapter can point to pages outside Optimal (a wiki, a manual page, a repository, a discussion, a video) with a `resources` block. Link out instead of copying: those sites have their own licences, and they change.

````
```resources
- title: Installation guide
  url: https://wiki.archlinux.org/title/Installation_guide
  source: archwiki
  kind: reference
  why: The official step list; read it after the lab.
  checked: 2026-12-13
```
````

- One entry starts with `- `; the other fields are indented by two spaces. Every field is required and holds one line of plain text (no Markdown, no HTML).
- `url` must be an `https` link without credentials.
- `source` is one of `archwiki`, `wikipedia`, `manpage`, `github`, `stackoverflow`, `askubuntu`, `reddit`, `youtube`, `sourceforge`, `book`, `blog`, `other`. For the first nine the link must go to that site's own host (a badge must not lie); `book`, `blog` and `other` are free.
- `kind` is `reference`, `tutorial`, `discussion`, `video` or `detour`. A detour is an adjacent, unexpected page that the chapter does not need but that widens it.
- `title` is at most 120 characters, `why` at most 300: say why a learner should open it, not what the page is called.
- `checked` is the day (`YYYY-MM-DD`) you last opened the page and confirmed it still says what the chapter relies on. `npm run catalog:check` fails on a future day and warns when it is older than 180 days.
- Links open in a new tab with `rel="noopener noreferrer"`. Nothing about them is stored in the learner's browser.
- A weekly workflow (`.github/workflows/link-check.yml`, also runnable by hand from the Actions tab or with `npm run links:check`) requests every link once and opens or updates a single issue labelled `link-check`. It lists links that are **broken** (404, 410, a host name that no longer exists) and links that **moved** (a redirect). A site that refuses robots, ArchWiki included, is only "not verifiable": the check cannot replace opening the page yourself before you update `checked`. It never edits files and never deploys.

## Content and Security Considerations

- Markdown HTML is sanitized using DOMPurify. Scripts and event handlers are removed. Do not attempt to bypass this protection.
- Editing text that readers have highlighted removes the corresponding highlight from the course. The saved highlight remains in the reader's notebook.

## Pre-Submission Checks

Run the following commands before opening a pull request:

```bash
npm run catalog:check   # Verify that the committed catalog is up to date
npm run test:scripts    # Test course-related scripts
npm test                # Run the application test suite
```

## Planned Improvements

An in-app course editor, including Markdown preview and course package import/export, is planned for Phase 5.

Until this feature is available, the file-based workflow and pull requests remain the standard method for creating and maintaining courses.