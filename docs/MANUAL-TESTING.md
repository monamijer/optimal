# Manual test checklist

What automated checks cannot cover: other browsers, real devices, screen readers and the deployed site.
Run it once after a deployment (one session, about 45 minutes) and report the result per line.
Rows refer to `docs/ACCEPTANCE-STATUS.md`.

**Setup:** open the deployed site (`https://monamijer.github.io/optimal/`) in a fresh profile or private window,
then repeat the sections marked *(all)* in each browser: Firefox (desktop), Safari (macOS or iOS) and Chrome on a phone.
Use the same course for everything: **Algorithms**, chapter *Introduction*.

## 1. First visit and navigation *(all)*, rows 7.4, 8.5
- [ ] Home page loads, fonts and images appear, no console errors (desktop: F12 > Console).
- [ ] Open `/optimal/courses/algorithms` directly in the address bar, then press refresh: the page loads (no GitHub 404 screen).
- [ ] Sidebar opens and closes with the hamburger button; **Escape** closes it; focus returns to the button.
- [ ] Tab key from the top of the page: the first stop is "Skip to content"; every focus ring is visible.
- [ ] Language switch EN/FR and light/dark switch work, and the choice survives a reload.
- [ ] Contents links ("In this chapter" on small screens, side list on wide screens): click scrolls to the title; right-click > copy link, paste in a new tab: it opens at the same title.

## 2. Reading and code *(all)*, rows 7.2, 7.6
- [ ] A code block is coloured in light **and** dark mode; the text is readable.
- [ ] Table in *Complexity*: readable in dark mode, scrolls sideways on a phone instead of breaking the layout.
- [ ] No horizontal page scroll at phone width (portrait and landscape).
- [ ] Phone: text is readable without zooming; tap targets are not cramped.

## 3. Learning features *(all)*, rows 3.x, 4.x
- [ ] Take the chapter quiz: wrong answer shows feedback; the answer is locked after submitting.
- [ ] Highlight a sentence, add a note: it appears in **Notebook** and survives a reload.
- [ ] Set a daily goal (Dashboard), answer a quiz question: today's progress moves.
- [ ] Flashcards: start a deck, reveal an answer, rate it; reload: the order changes accordingly.
- [ ] Statistics page shows your answers, including the "By course" section.
- [ ] Backup: export, clear site data, restore: notes, goal, ratings and progress are back.

## 4. Storage, row 8.2
- [ ] **Private window** in each browser: the "data will be lost on close" notice appears and links to Backup.
- [ ] Normal window: the notice does **not** appear.
- [ ] Safari: use the site for a few minutes, close the tab, reopen: data is still there (Safari can clear storage of rarely used sites; note the browser/OS version).

## 5. Offline and install, row 8.4
- [ ] Visit 2-3 pages, wait about 30 seconds (the service worker registers when the app is stable), then switch to flight mode.
- [ ] Reload and navigate to another chapter: it opens. Search works offline.
- [ ] Back online: after the next deploy, a notice offers to reload; accepting loads the new version.
- [ ] Chrome (desktop or Android): the install option appears and the installed app opens at the right address with the right icon.
- [ ] iOS Safari: Share > Add to Home Screen works and opens full screen.

## 6. Error states, row 7.5
- [ ] Desktop: DevTools > Network > block `*/catalog.json`, reload the course list: an error message with a **Retry** button appears (not an endless loader).

## 7. Screen reader spot check, row 7.4
Pick one: VoiceOver (macOS/iOS), TalkBack (Android) or NVDA (Windows, free).
- [ ] Landmarks are announced (header, navigation, main).
- [ ] The quiz question and options are read as a group, and the feedback after checking is announced.
- [ ] A highlight is announced with its text (and note when there is one).
- [ ] The statistics table (days) is read cell by cell with its headers.

## 8. Performance on a real phone, row 8.1
- [ ] On mobile data (or throttled "Slow 4G" in DevTools), the home page is usable in a few seconds.
- [ ] Optional: Chrome DevTools > Lighthouse (mobile) on the home page and on a course page; note Performance, Accessibility and Best Practices scores.

## How to report
For each failed line, send: browser and version, device/OS, the line number, what you saw, and a screenshot if possible.
Example: `Safari 18 / iPhone 14: section 4, line 3: data gone after two days`.
