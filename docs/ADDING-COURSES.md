# Adding or updating a course

Courses are currently maintained as Markdown files in `public/courses/`. There is no in-app course editor yet; pull requests are the normal way to add or update content.

## 1. Create the course

Start with the project scripts:

```bash
npm run course:new -- data_structures "Data Structures" --category "Computer Science Fundamentals"
npm run course:chapter -- data_structures stacks.md "Stacks"
```

Then edit the generated Markdown files and `course.json`.

Useful options for `course:new`:

- `--premium` — restrict access to premium members.
- `--icon bi-xxx` — choose a [Bootstrap Icon](https://icons.getbootstrap.com/).
- `--lang en|fr` — choose the chapter template language.

Course content and code examples should be written in English. Keep code identifiers in English too.

## 2. Check the course structure

Each course has its own directory:

```text
public/courses/<id>/
  course.json
  introduction.md
  another-chapter.md
```

The directory name is the course ID. Use lowercase letters, numbers and underscores. It becomes part of the course URL, so do not change it after publication.

The `course.json` file defines:

- `title`, `description` and `category`
- `icon` and `accessLevel` (`free` or `premium`)
- `tags`
- `chapters`, in reading order

Run `npm run catalog` to regenerate the catalogue and report content issues, then use `npm start` to preview the course locally.

## 3. Write useful chapters

Keep chapters focused and practical:

- Start with a clear learning objective.
- Use one `#` title, then `##` and `###` for sections.
- Make headings unique across the whole course; they power navigation and search.
- Use examples to explain ideas, then give the learner something to practise.
- Finish with key takeaways and a quiz.
- Use fenced code blocks with the right language identifier.
- Avoid very short chapters; the catalogue check flags chapters under 50 words.

The chapter's main heading should not simply repeat its filename. For example, `sorting.md` can use `# Sorting Algorithms`.

## 4. Add learning blocks

### Quiz

````markdown
```quiz
What is the time complexity of binary search?

- [ ] O(n)
- [x] O(log n)
- [ ] O(n²)

> Each comparison eliminates half of the remaining elements.
```
````

Use one `[x]` for a single-answer question or multiple `[x]` markers for a multi-answer question. The explanation is optional. A valid quiz needs at least two options and a correct answer.

Quiz attempts stay in the learner's browser. They are used for chapter progress, statistics, review and flashcards.

### Flashcard

````markdown
```flashcard
What does Big O notation describe?
---
How an algorithm's cost grows as its input gets larger.
```
````

The separator divides the prompt from the answer. Both sides must contain text. A card becomes available after the learner takes the chapter quiz or marks the chapter done.

### Explain in your own words

````markdown
```explain
Why is binary search faster than linear search?
---
Each step halves the remaining range.
```
````

The learner writes an explanation before revealing the suggested answer. This is self-assessment; it does not change quiz scores or chapter access.

### Further reading

Use a `resources` block to link to reliable material instead of copying it:

````yaml
```resources
- title: Installation guide
  url: https://wiki.archlinux.org/title/Installation_guide
  source: archwiki
  kind: reference
  why: The official steps to follow after the lab.
  checked: 2026-12-13
```
````

Each entry needs all six fields. Use an HTTPS URL, a supported `source` and `kind`, a short reason, and the date you last checked the page. The catalogue check validates the block and warns about links not reviewed recently. The weekly link checker can report broken or redirected links, but some sites cannot be checked automatically; open those pages yourself.

## 5. Run the checks

Before opening a pull request:

```bash
npm run catalog:check
npm run test:scripts
npm test
```

Commit the course files and the generated `public/courses/catalog.json` together. Include a short note about what you tested and any known limitations.

## Keep content safe and maintainable

- Course Markdown is sanitised before display. Do not rely on raw HTML or try to bypass sanitisation.
- Do not include secrets, personal data or unsafe instructions.
- If course text changes, an existing learner highlight may no longer appear in the chapter. The saved note remains in the notebook.

An in-app editor and course import/export are possible future improvements. Until then, this file-based workflow is the supported path.
