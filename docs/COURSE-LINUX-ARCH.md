# Linux and Arch Linux course: plan

Status: **in progress (updated 2026-12-20).** `linux_fundamentals` (11 chapters) and `arch_linux` chapters 1 to 9 (part 1) are merged. Chapters 10 to 17 of part 2 are merged and chapters 18 and 19 are written and in review. All 19 chapters of the English course now exist; what remains is the French translation (decision 9), the weekly link check and the optional "work in progress" card marker described under the platform work below. Facts about Arch Linux are checked against the live sources at writing time (see "Verification") and carry a dated snapshot line in each chapter (see "Living-source policy").

## Goal

A learning path, not a reference. ArchWiki is excellent at answering a question you already know how to ask. It does not tell a newcomer what to learn first, so elementary notions get skipped. This course supplies the missing order (what to learn, in which sequence, with practice and self-checks) and points to external sources for depth, the way MDN points elsewhere for topics it does not teach.

Audience: someone who can use a computer, has never administered Linux, and wants to run and maintain Arch.

## Shape

Recommended: **two courses**, because the first part is useful on any distribution and the second depends on it.

1. `linux_fundamentals`, about 10 chapters, distribution-agnostic.
2. `arch_linux`, in two parts (9 chapters to a working system, then a second part to make it yours), prerequisite: the first course (or equivalent).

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

### `arch_linux`, part 1: install and understand (9 chapters)

Files are in `public/courses/arch_linux/`. The first eight are merged.

1. `what-you-sign-up-for`: the Arch Way, rolling release, responsibility, the news, where to get support. Merged.
2. `before-you-install`: use a virtual machine, get and verify the image (signature and checksum), UEFI or BIOS, requirements. Merged.
3. `the-live-environment`: keyboard layout, boot mode check, network, clock. Merged.
4. `disks-for-arch`: what a layout must contain, partition, format, mount, the ESP warning (data-destroying: VM only). Merged.
5. `the-base-system`: `pacstrap`, `genfstab`, `arch-chroot`, time zone, locale, host name as files. Merged.
6. `booting-the-new-system`: initramfs, root password, GRUB on UEFI, the first reboot, the two GRUB shells. Merged.
7. `first-boot-and-pacman`: a user, `pacman` operations, full upgrades only, queries, install reasons, cache, lock, `.pacnew`. Merged.
8. `the-aur-and-trust`: what the AUR is, the June 2026 incident as reported, reading a PKGBUILD, the four steps, updates. Merged.
9. Maintenance and recovery: news before upgrading, orphans and foreign packages, `.pacnew` handling, logs, backups, the `linux-lts` fallback, rescuing a system from the live image. Merged.

Cut from the original 15-chapter proposal, because they change too fast to follow without a maintainer on watch: a graphical session, systemd in practice and security basics as chapters of part 1. They return in part 2 under the policy below.

### `arch_linux`, part 2: make it yours (proposed, approved in principle 2026-12-18)

Numbering continues so that part 1 is not renumbered. Order and scope are open to change when each chapter starts.

10. `the-x-window-system`: the three jobs of a graphical session, X's client and server vocabulary, the window manager as a client, drivers (DDX, `modesetting`, KMS), configuration order, the log, starting and leaving an X session. Written (pull request in review).
11. `wayland`: protocol versus compositor, KMS and GBM, what changes in tools and behaviour, Xwayland, toolkit backends, starting a session. Written (same pull request).
12. `window-managers`: stacking, tiling and dynamic, how window managers are configured, compositing, choosing one, the way out, i3 and sway. The reader chooses **one** and builds it. Written (same pull request). It describes i3 and sway from their manual pages only; Hyprland is named from the wiki's list and its documentation was not read.
13. `dotfiles-and-git`: what a dotfile is, the XDG base directories and who ignores them, tracking with a bare repository and replaying on a clean home, permissions and secrets, host-specific configuration. Merged.
14. `the-terminal-toolkit`: login versus interactive shells and which startup files each reads (Bash tested, Zsh tested and compared with the wiki), the `ZDOTDIR` trap, Zsh history and the `PATH` array, the tmux server/client model, where tmux reads its configuration, login shells in panes, Neovim's XDG configuration, `NVIM_APPNAME`, and what startup files, multiplexers and editor configuration run as you. Merged. Source pages: ArchWiki Zsh (23 July 2026), tmux (20 August 2026), Neovim (22 August 2026); the Bash page was not read. About 4,100 words, the longest chapter; it can be split into shell and multiplexer/editor chapters if reviewers prefer.
15. `fonts-and-themes`: text versus widgets, font formats and where fonts live, `fc-list`, `fc-match` and `fc-query`, fontconfig rules and their order (file names, later wins, presets append, alias binding), rendering properties, fallback, programs that ignore fontconfig, GTK and Qt theme files and variables, the Wayland catch, and themes under root. Written (pull request open). Source pages: ArchWiki Font configuration (28 May 2026), Fonts (27 October 2026), GTK (26 October 2026), Qt (22 October 2026), plus the fonts-conf(5) manual page. Fontconfig behaviour was tested; GTK and Qt behaviour was not run.
16. `boot-splash-and-sound`: Plymouth (it hooks into the initramfs from chapter 6), a GRUB theme, PipeWire and WirePlumber. Written, PR open; the former single chapter 15 was split in two to keep chapters near 4,000 words. Source pages are in the maintainer's archive of 19 December 2026.
17. `encryption-and-secure-boot`: what disk encryption protects and what it leaves open, dm-crypt, LUKS, the header and keyslots, a tested file-container lab (rotate a passphrase, lose and restore a header, read the Argon2 cost), layouts, the initramfs hooks and kernel parameters, Secure Boot (PK, KEK, db, dbx, Setup Mode, sbctl) and the TPM with PCR 7. Written, PR open; Secure Boot and TPM steps were read, not run. Chapter 4 deliberately left encryption out.
18. `hardening-your-system`: least privilege and defence in depth, a default-drop nftables ruleset tested in network namespaces (timeout versus refusal, atomic loading, the `established, related` rule), key-only SSH checked with `sshd -t` and `sshd -T`, validated sudo drop-ins, the journal. Written, PR open; UFW, the journal and the Arch-specific paths were read, not run.
19. `going-further`: archinstall against the manual path, Btrfs snapshots tested on a loop-mounted file (read-only snapshot, restore by writable snapshot, shared space, reflinks, same-device caveat), Snapper and snap-pac, containers as namespaces tested with `unshare` (PID, UTS, user and the uid map), Docker against rootless Podman, Arch for administration, security and forensics, and how to contribute. Written, PR open; archinstall, Snapper, Podman and the Docker daemon were read, not run, and the contribution list comes from an older copy of the wiki page.

Chapter 10 was first planned as one "Display" chapter; it came out near 4,600 words, so it was split in two (X, then Wayland) and the later chapters moved up by one. Order and scope remain open to change.

For part 2 the **configuration is not copied into chapters**: window-manager and editor configuration syntax ages in months. Each chapter explains what every piece does (compositor, bar, launcher, session), has the reader choose one option, and points to the project's own documentation for the exact syntax. The authoring environment has no display, so a graphical lab cannot be run there; each pull request says what was and was not checked.

Dual-boot next to another system is deliberately **out of scope** (high risk of data loss); the course links to the relevant wiki page with a warning.

## Positioning

Many sites teach Linux commands. What sets this course apart is its objective: it is the foundation for system administration, security engineering, forensics and penetration testing, and the reader sees that connection in every chapter (the **In the field** section). We promise skills and a path, never a job title. Offensive material stays within what a learner can do legally: their own virtual machine, made-up data, or platforms built for practice (such as OverTheWire Bandit). Nothing in the course targets a third party's system.

## Living-source policy

The ArchWiki changes every day and the project has no one to follow it. Arch chapters therefore teach **concepts and reasons** and leave exact command sequences to the live page.

- Each chapter carries a **Snapshot** line naming the page revision or last-edited date it was written against, and says that the live page wins.
- Commands appear when they teach (a query, a check, a safe pattern). Long procedures are summarised and pointed to, not copied.
- Numbers that move (sizes, counts, versions) are labelled "at the time of writing".
- Prefer slow sources: manual pages and upstream documentation over blog posts.
- The reader compares with the live page before any destructive step.
- Possible later addition (not built): a weekly non-deploying workflow that opens an issue when a followed page changes. It cannot be tested from the authoring environment.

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
3. **A scheduled link check** (GitHub Actions, weekly; built, see `.github/workflows/link-check.yml` and `scripts/link-check.mjs`). It opens or updates an issue and never deploys. Several of these sites refuse automated requests (including ArchWiki, which sits behind bot protection), so a refusal is reported as "not verifiable", not as "broken", and those links rely on the human review below.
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

## Decisions (2026-12-13, with later additions dated)

1. **Two courses**: `linux_fundamentals` and `arch_linux`.
2. **Free access** for both.
3. **English first**, French added afterwards (see decision 9 for when).
4. **Scope**: x86-64 only, no dual-boot.
5. **Video channels and blogs are included**, chosen one by one with the maintainer against the three criteria above (maintained, accurate on current Arch, permissive about linking). None is selected yet.
6. **A "work in progress" marker** on the course card while a course is incomplete (one new catalogue field).
7. **(2026-12-18) Concepts plus live guide** for Arch, with the living-source policy above; part 1 cut to 9 chapters.
8. **(2026-12-18) Part 2, "make it yours"**, added (chapters 10 to 19 above), without copying configuration files into chapters.
9. **(2026-12-18) French translation of all chapters at the end** of the course, once, not batch by batch.

## Reference material for authors

Arch ships an offline copy of the wiki as a package (`arch-wiki-docs`, HTML pages) and the script that builds it is public (`lahwaacz/arch-wiki-docs` on GitHub). The automated environment cannot install the package (its package mirrors are not reachable from there) or run the script (it needs the wiki itself). The maintainer can install or build it on their own machine and share **only the pages of the batch being written** (for example the pages of the Installation guide and its direct links). The dump is used to check facts, is never committed to this repository, and the date of the package build is recorded in the chapter's verification note.
