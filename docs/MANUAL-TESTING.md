# Manual testing checklist

Use this checklist after a deployment to catch problems that automated tests cannot: browser differences, real devices, assistive technology and the live site.

Allow about 45 minutes. Open the [deployed site](https://monamijer.github.io/optimal/) in a fresh browser profile and use the **Algorithms** course, chapter **Introduction**, unless a step says otherwise.

## Browsers and devices

Run the checks in:
- Firefox on desktop.
- Safari on macOS or iOS.
- Chrome on a phone.

Repeat the items marked **All browsers** in each browser.

## 1. First visit and navigation — All browsers

- [ ] Home page loads without missing fonts, images or console errors.
- [ ] Open `/optimal/courses/algorithms` directly and refresh. The course should still load.
- [ ] Open and close the sidebar. Escape should close it and return focus to the menu button.
- [ ] Use Tab from the top of the page. "Skip to content" should be the first focus stop and focus indicators should be visible.
- [ ] Switch EN/FR and light/dark modes. Choices should survive a reload.
- [ ] Open a table-of-contents link and check that it lands on the right heading.

## 2. Reading and code — All browsers

- [ ] Code is readable in light and dark modes.
- [ ] Tables remain readable and scroll horizontally on a narrow screen.
- [ ] There is no horizontal page overflow in portrait or landscape.
- [ ] Text is readable without zooming and touch targets are comfortable to use.

## 3. Learning features — All browsers

- [ ] Submit a wrong quiz answer. Feedback appears and the submitted answer cannot be changed.
- [ ] Highlight a sentence, add a note and reload. The note remains in Notebook.
- [ ] Set a daily goal and answer a quiz question. Today's progress updates.
- [ ] Review a flashcard, reveal the answer and rate it. The deck reflects the rating after reload.
- [ ] Statistics show the answers you submitted, including the "By course" section.
- [ ] Export a backup, clear site data and restore it. Notes, goals, ratings and progress return.

## 4. Storage

- [ ] In a private window, check that the temporary-storage warning appears and links to Backup.
- [ ] In a normal window, check that the warning is not shown.
- [ ] In Safari, close and reopen the site after using it. Note the browser and OS version if data does not persist.

## 5. Offline and install

- [ ] Visit a few pages and wait for the service worker to register.
- [ ] Go offline, reload and open another chapter. Search should work after the app has been cached.
- [ ] Go online after a new deployment. Check that the update notice appears and reloads the new version.
- [ ] On Chrome, check that the install option appears and the installed app opens correctly.
- [ ] On iOS Safari, try Share → Add to Home Screen.

## 6. Error handling

- [ ] Block `*/catalog.json` in DevTools and reload the course list. An error with a Retry button should appear instead of an endless loader.

## 7. Screen reader spot check

Choose VoiceOver, TalkBack or NVDA.

- [ ] Page landmarks are announced.
- [ ] Quiz questions, options and feedback are understandable.
- [ ] Highlights are announced with their text and note.
- [ ] The statistics table is read with its headers.

## 8. Real-device performance

- [ ] On mobile data or throttled Slow 4G, the home page becomes usable within a reasonable time.
- [ ] Optional: run Lighthouse on the home page and a course page. Record Performance, Accessibility and Best Practices scores.

## Reporting a problem

Include the browser and version, device and OS, checklist section, steps to reproduce and what happened. Add a screenshot when useful.

Example: `Safari / iPhone: section 4 — data was missing after reopening the site.`

For the implementation status behind these checks, see [ACCEPTANCE-STATUS.md](ACCEPTANCE-STATUS.md).
