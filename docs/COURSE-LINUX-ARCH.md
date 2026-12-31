# Linux and Arch Linux course plan

**Status:** updated 20 December 2026. The English `linux_fundamentals` and `arch_linux` courses have 30 chapters in total. The remaining work is the French translation, ongoing link maintenance and a possible course-in-progress marker.

## Purpose

This is a guided learning path, not a command reference. It gives beginners the order, context and practice they need to understand Linux and maintain an Arch system.

The path has two parts:

1. **Linux fundamentals** — concepts that apply across distributions.
2. **Arch Linux** — installation, maintenance and customisation, building on the first part.

## Course outline

### Linux fundamentals

Eleven chapters introduce Linux and distributions, the shell and filesystem, files and text, help, users and permissions, processes and services, package management, disks and filesystems, boot, networking and shell scripting.

### Arch Linux: install and understand

The first nine chapters take the learner from the Arch Way and installation media through the live environment, disk layout, base system, boot, pacman, the AUR, maintenance and recovery.

### Arch Linux: make it yours

Chapters 10–19 cover graphical sessions (X and Wayland), window managers, dotfiles, terminal tools, fonts and themes, boot splash and sound, encryption and Secure Boot, system hardening, and further tools such as snapshots and containers.

The second part is about understanding choices, not copying configuration files that may become outdated quickly. It points learners to current upstream documentation for exact settings.

## Chapter standard

Each chapter should be practical and reviewable:

- Two to four clear learning objectives.
- An explanation in the author's own words.
- A lab with expected results and common mistakes.
- A four-question quiz, two flashcards and an explain-in-your-own-words prompt.
- An "In the field" section connecting the skill to administration or security.
- A resources block with three to six useful links, including one optional detour.

The course teaches safe, authorised practice only. Security exercises use the learner's own virtual machine, generated data or dedicated training platforms.

## Keeping Arch content current

Arch is a rolling release. The course teaches concepts and reasons; the live ArchWiki and upstream manuals remain the authority for current procedures.

For each chapter:

- Record the source revision or last-edited date in a snapshot note.
- Check commands against primary sources when writing or reviewing.
- Record the date and environment used to run labs.
- Mark clearly what was tested and what was only reviewed.
- Recheck Arch chapters every three months, and after relevant Arch news.

Before destructive disk or boot operations, learners must compare the chapter with current documentation and work in a virtual machine. Dual-boot installation is out of scope because of the risk of data loss.

## Sources and reuse

Link to documentation rather than copying it. Write explanations independently, credit short quotations and check the licence before reusing material. Prefer official manuals, project documentation and primary sources over blogs or unsourced summaries.

## Remaining platform work

- Keep the `resources` block validation and weekly link-check workflow reliable. Automated checks may be unable to verify sites protected against bots; those links still need human review.
- Decide whether to show a "work in progress" label on incomplete course cards.

## Delivery

Course batches should be submitted as small pull requests, normally three to five chapters at a time. Add only completed chapter files to `course.json`, so unfinished work is not exposed in the catalogue.

The English course comes first. The French translation follows once the English course is complete, keeping chapter order and quiz answer positions aligned.
