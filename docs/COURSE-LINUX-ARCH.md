# Linux and Arch Linux course: plan

Status: **proposal, nothing written yet.** This document is for review before any chapter is written. Facts about Arch Linux below are placeholders for the structure only; every command and procedure is checked again against the live sources at writing time (see "Verification").

## Goal

A learning path, not a reference. ArchWiki is excellent at answering a question you already know how to ask. It does not tell a newcomer what to learn first, so elementary notions get skipped. This course supplies the missing order (what to learn, in which sequence, with practice and self-checks) and points to external sources for depth, the way MDN points elsewhere for topics it does not teach.

Audience: someone who can use a computer, has never administered Linux, and wants to run and maintain Arch.

## Shape

Recommended: **two courses**, because the first part is useful on any distribution and the second depends on it.

1. `linux_fundamentals`, about 10 chapters, distribution-agnostic.
2. `arch_linux`, about 15 chapters, prerequisite: the first course (or equivalent).

A single 25-chapter course is the alternative. It is simpler for the catalogue but hides the reusable part.

### `linux_fundamentals`

1. What Linux is: kernel and distribution, the GNU userland, licences, distribution families, where Arch sits.
2. The shell and the file tree: paths, the filesystem hierarchy, links, hidden files.
3. Working with files and text: copy, move, remove, globbing, pipes, redirection, `grep`, `find`.
4. Getting help: `man`, `--help`, `info`, reading a manual page, asking a good question, reading error messages.
5. Users, groups and permissions: modes, ownership, `sudo`, `umask`, special bits.
6. Processes and services: signals, jobs, `ps` and `top`, a first look at systemd units.
7. Package management concepts: repositories, dependencies, signatures, and how `apt`, `dnf` and `pacman` map onto each other.
8. Disks, partitions and filesystems: block devices, partition tables (MBR, GPT), `ext4`, `btrfs`, mounting, `fstab`, swap.
9. How a machine boots: firmware (BIOS, UEFI), boot loader, kernel, initramfs, init.
10. Networking and remote access: addresses, DNS, `ip`, `ssh`, firewall concepts.
11. Shell scripting basics: variables, tests, loops, exit codes, `PATH`.

### `arch_linux`

This course explains *what each step is and why*, in our words, and leaves the **exact commands to the live ArchWiki guide**. The wiki changes continuously and Optimal has nobody to follow it day and night, so a copy of its command sequences would silently go stale (see "Living-source policy" below).

1. What you sign up for: rolling release, responsibility, reading the news before upgrading, the package tools.
2. Before you install: a virtual machine, verifying an image, UEFI or BIOS, backups.
3. The live environment: what to check before touching a disk (keyboard, boot mode, network, clock) and why.
4. Disks for Arch: what a partition layout must contain and the decisions behind it (EFI system partition, root, swap), mounting. Data-destroying: VM only.
5. The base system: what `pacstrap` and `genfstab` do, what to choose (kernel, firmware, microcode), and the configuration that follows (time zone, locale, host name). Man pages carry the details.
6. Booting: initramfs and a boot loader, how to choose one, what can go wrong.
7. First boot and `pacman`: a user, `sudo`, networking again, syncing, querying, why partial upgrades are unsupported, `.pacnew` files.
8. The AUR and trust: what a `PKGBUILD` is, how to read one before building.
9. Maintenance and recovery: the news, orphans, logs, backups, rescuing a system from the live ISO.

Cut from the first plan because they change fastest and are covered by the wiki or by the Linux course: a graphical session (Xorg, Wayland, drivers, desktops), `systemd` in practice (Linux course, chapter 6), security basics (Linux course, chapter 10, and chapter 9 here), going further.

Dual-boot next to another system is deliberately **out of scope** (high risk of data loss); the course links to the relevant wiki page with a warning.

## Positioning

Many sites teach Linux commands. What sets this course apart is its objective: it is the foundation for system administration, security engineering, forensics and penetration testing, and the reader sees that connection in every chapter (the **In the field** section). We promise skills and a path, never a job title. Offensive material stays within what a learner can do legally: their own virtual machine, made-up data, or platforms built for practice (such as OverTheWire Bandit). Nothing in the course targets a third party's system.

## Chapter standard

Every chapter has, in this order:

- Objectives (2 to 4, testable).
- Explanation in our own words, with the notions a beginner needs before the command.
- A lab to run in a virtual machine, with the expected output and the common mistakes.
- A quiz (4 questions), two flashcards and one "explain in your own words" prompt, using the existing blocks.
- A `resources` block (below): 3 to 6 external sources, each with the reason to read it, and **one detour**.
- An **In the field** section before the key takeaways: where the chapter's skill is used in system administration, security engineering, forensics or penetration testing, with an exercise on the reader's own machine or on made-up data (documentation address ranges, never real hosts).

### Serendipity: the detour

The last entry of each `resources` block is a detour: an adjacent and unexpected source that the path does not need but that widens it (the history of Unix, how a package manager is designed, a kernel mailing-list thread, the Unix philosophy, building a system from scratch). It is marked as optional and says in one sentence why it is worth the time.

## Sources and licences

The course **links**; it does not copy. Explanations are written by us. Short quotations must credit the source. This is practical guidance, not legal advice; the licence of each source is checked before reuse.

| Source | Use | Licence note |
|---|---|---|
| ArchWiki | Reference, main source | Free documentation licence (GFDL): link, summarise in our words, no long verbatim copying |
| Official project docs, man pages, kernel docs | Reference | Check each; mostly open licences |
| Wikipedia | Background concepts | CC BY-SA: attribution needed if reused; we link |
| Stack Overflow, Ask Ubuntu, Unix and Linux Stack Exchange | Q&A for specific problems | CC BY-SA with attribution; link only |
| GitHub, SourceForge repositories | Code, packages, examples | Per repository; link only |
| Forums, mailing lists, Reddit | Discussions, real cases | User content; link only, never quoted |
| Video channels, blogs, books | Different explanations | Copyrighted; link only |

Candidate sources already known (each is re-checked when a chapter is written): ArchWiki, Arch news, Arch manual pages site, Arch package search, the AUR, the Arch forums, the `unix.stackexchange.com` and `askubuntu.com` sites, the Linux man-pages project, kernel documentation, The Linux Documentation Project, *The Linux Command Line* (William Shotts), Linux From Scratch (as a detour), *The Art of Unix Programming* (as a detour). Video channels and blogs are chosen with the maintainer against three criteria: maintained, accurate on current Arch, and permissive about linking.

## Platform changes needed first

Small and separate from the content:

1. **A `resources` fenced block** rendered as a list with a source badge, "checked on" date and the reason to read. Proposed syntax:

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

   `source` is one of a fixed list (`archwiki`, `wikipedia`, `manpage`, `github`, `stackoverflow`, `askubuntu`, `reddit`, `youtube`, `sourceforge`, `book`, `blog`, `other`); `kind` is `reference`, `tutorial`, `discussion`, `video` or `detour`. Links open with `rel="noopener noreferrer"`. HTML stays sanitised by DOMPurify; the block only produces links built by our code from validated fields.
2. **Validation in the catalogue check:** `https` only, known `source` and `kind`, a `why`, a real `checked` date; a warning (not a failure) when `checked` is older than 180 days.
3. **A scheduled link check** (GitHub Actions, weekly). It opens or updates an issue and never deploys. Several of these sites refuse automated requests (including ArchWiki, which sits behind bot protection), so a refusal is reported as "not verifiable", not as "broken", and those links rely on the human review below.
4. **Optionally** a small "work in progress" marker on a course card while the course is incomplete. To be decided; it needs one field in the catalogue.

## Verification

Arch is a rolling release, so a procedure that was right last quarter can be wrong today. The rule for every chapter:

- Each command and procedure is compared with the **live** primary source when the chapter is written (ArchWiki page, manual page, package documentation), and the chapter records the date and the page revision it was checked against.
- **Constraint found while preparing this plan:** from the automated environment used to write the course, ArchWiki cannot be fetched (bot protection), and the only offline copy found is from 2022, too old to verify current commands. So ArchWiki pages are read in a normal browser by the maintainer, or pasted into the session, before a chapter is finalised. Official manual pages and package documentation can be used from automated tools where they are reachable.
- Labs run in a virtual machine and the author states the Arch ISO date they were run on.
- Each chapter gets a `reviewed` date. Chapters of `arch_linux` are reviewed every three months and whenever Arch news announces a change that touches one (for example a change in packaging or boot).
- Readers can report an outdated chapter through an issue template.

## Safety

Security-related exercises follow one rule, stated in chapter 1 and repeated where it matters: practise only on systems you own or on platforms built for practice, never on a system you do not own without written permission. Exercises use made-up logs and addresses from the ranges reserved for documentation (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24).

Partitioning, formatting and boot loader steps can destroy data. Every such chapter starts in a virtual machine, tells the reader to identify the target disk before any write, uses a visible warning, and never shows a destructive command without that context.

## Delivery

| Step | Content | Release |
|---|---|---|
| 1 | Platform: `resources` block, validation, link-check workflow, tests | with the first batch |
| 2 | `linux_fundamentals` chapters 1 to 4 | 0.6.0 |
| 3 | Chapters 5 to 11, in batches of 3 to 4 | content, no new version needed per batch |
| 4 | `arch_linux` chapters in batches of 3 to 5, each checked against the live sources | content |
| 5 | Review cycle every three months | content |

Each batch is one pull request. A course appears in the catalogue as soon as it has chapters, so unfinished chapters are not listed (`course.json` lists only finished files).

## Decisions (2026-12-13)

1. **Two courses**: `linux_fundamentals` and `arch_linux`.
2. **Free access** for both.
3. **English first**, French added per batch afterwards.
4. **Scope**: x86-64 only, no dual-boot.
5. **Video channels and blogs are included**, chosen one by one with the maintainer against the three criteria above (maintained, accurate on current Arch, permissive about linking). None is selected yet.
6. **A "work in progress" marker** on the course card while a course is incomplete (one new catalogue field).

## Reference material for authors

Arch ships an offline copy of the wiki as a package (`arch-wiki-docs`, HTML pages) and the script that builds it is public (`lahwaacz/arch-wiki-docs` on GitHub). The automated environment cannot install the package (its package mirrors are not reachable from there) or run the script (it needs the wiki itself). The maintainer can install or build it on their own machine and share **only the pages of the batch being written** (for example the pages of the Installation guide and its direct links). The dump is used to check facts, is never committed to this repository, and the date of the package build is recorded in the chapter's verification note.

## Living-source policy

Some sources change fast (the ArchWiki, news, package versions) and some slowly (man pages of a tool, Wikipedia articles on concepts, project "about" pages). The rules that follow keep the Arch course honest without a team to watch the wiki.

- **Concepts over commands.** A chapter explains what a step does and why. It does not reproduce a command sequence that the live installation guide already gives; it names the tool, points to the guide section and to the tool's man page.
- **Pin and date.** Each chapter that follows a wiki page says which revision and date it was written against, in a "Snapshot" line, and states that the live page wins.
- **Prefer slow sources for facts.** Man pages on man.archlinux.org, the About page and similar sources are read and dated; wiki pages that the fetch tool cannot open are marked as supplied by the maintainer.
- **Dated numbers are labelled.** Sizes, counts and versions carry "at the time of writing" or a date.
- **A reader's check, not a promise.** Every lab ends by telling the reader to compare with the live guide before running anything that destroys data.
