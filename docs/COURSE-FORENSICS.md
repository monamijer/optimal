# Digital forensics course: plan

Status: **in progress (2026-12-27).** Chapters 1 to 4 are written (1 and 2 merged, 3 and 4 in review); chapters 5 to 14 are not started. Decisions taken with the maintainer: 14 chapters on disk, file system and timeline work; labs run on images the learner generates; prerequisite is `linux_fundamentals`.

## Goal

Take a learner who can use Linux from "a disk image exists" to "I can say what happened, how I know, and how sure I am". The existing `securite_informatique` chapters `forensics` and `incident-response` are surveys. This course is the depth behind them and links back to them instead of repeating them.

Audience: has finished `linux_fundamentals` (shell, permissions, disks, boot). No prior security experience assumed. Defensive and evidence-minded: the habit being taught is "do not change the original, record what you did, claim only what the evidence supports".

## Shape

- English course `digital_forensics` first, then a separate French course `digital_forensics_fr` (same chapter order, same quiz positions), as was done for Linux fundamentals and Arch.
- Category "Réseaux et sécurité", free access. The catalog build rejects a missing icon or category label, so check `npm run catalog`, `catalog:check` and `icons:check` with the first chapter.
- Chapters of about 3000 to 4500 words in the usual shape: objectives and snapshot note, worked sections, practice, "In the field", key takeaways, quizzes, flashcards, one `explain` block, a `resources` block with a final detour.
- Delivered two chapters per pull request, like Arch, so every PR stays reviewable.

## Chapters

Part 1: foundations

1. `what-is-forensics`: goals, forensics versus penetration testing, authorisation and law, the order of volatility (RFC 3227), what "evidence" means.
2. `the-examiners-lab`: a safe workspace, a virtual machine, the toolset (The Sleuth Kit, `dc3dd`, `foremost`, `testdisk`, `sqlite3`), working only on copies, note-taking.
3. `evidence-and-integrity`: hashes, chain of custody, documenting every step, clocks, time zones and UTC.
4. `acquiring-an-image`: `dd`, `dc3dd`, `ddrescue`, raw versus E01, write blockers (hardware and software), verifying a copy.
5. `partitions-and-layout`: MBR and GPT through an examiner's eyes, `mmls`, gaps, deleted and hidden partitions.

Part 2: file systems

6. `ext4-forensics`: inodes, the journal, `fls`, `istat`, `icat`, `debugfs`, what a deletion leaves behind.
7. `fat-exfat-and-ntfs`: USB sticks and Windows disks, directory entries, the MFT, alternate data streams.
8. `deleted-files-and-carving`: unallocated space, file signatures, `foremost` and `photorec`, why carving loses names and timestamps.
9. `timestamps-and-timelines`: MACB, what changes each time, `mactime`, building and reading a timeline.

Part 3: artifacts and analysis

10. `linux-artifacts`: logs and the journal, shell history, `cron` and other persistence, `/tmp`, package logs, accounts.
11. `browser-and-app-artifacts`: SQLite databases, history and downloads, what apps keep and where.
12. `encryption-and-anti-forensics`: LUKS from the examiner's side (links to Arch chapter 17), wiping, timestamp tampering, what stays recoverable.

Part 4: putting it together

13. `a-complete-case`: a generated incident image, analysed from acquisition to timeline, with a worked answer key.
14. `reporting-and-next-steps`: writing what you can claim, stating limits, working with others, careers and practice platforms.

Left out on purpose: memory forensics and network capture analysis. Both need real memory images or captures that cannot be generated and verified in the build environment, so chapters on them would be read, not run. They are good candidates for a second course.

## Labs: generated images

Every lab starts from a script the learner runs, which builds a small image with a planted event (a deleted note, a changed timestamp, a hidden partition). This keeps the course self-contained and lets every command be run before it is printed.

- `mkfs.ext4 -d <directory> image` builds an ext4 image from a folder with no root and no mounting. A smoke test on 2026-12-26 confirmed that a file removed with `debugfs` still appears in `fls -rd` with a `*` marker.
- FAT, NTFS, partition tables and loop devices need `mkfs.vfat`, `mkntfs`, `sfdisk` and, for mounting, root. Each chapter says which steps need root and which do not.
- Tools confirmed installable on 2026-12-26: The Sleuth Kit 4.12.1 (`mmls`, `fls`, `icat`, `istat`, `fsstat`, `blkls`, `mactime`, `tsk_recover`), `dc3dd` 7.2, `foremost` 1.5.7, `photorec`, `ddrescue`, `sqlite3`, `debugfs`, `mkfs.vfat`, `mkntfs`. Not yet checked: `ewfacquire` (E01), a Windows registry parser. Chapters that depend on them say so.
- Windows artifacts (registry, event logs, prefetch) are covered by reading only, in chapter 7 and the resources, because no Windows image can be built or checked here.

## Rules for the content

- Practise only on images and machines you built or own. Every "In the field" section states the legal and authorisation boundary.
- Each chapter's snapshot note says what was run, on which versions, and what was only read. No output is printed that was not produced.
- Commands, tool names and output stay in English in the French course, as in the other French courses.
- Resource blocks follow the catalog rules (https, 3 to 9 entries, `why` at most 300 characters, last entry a detour).

## Open items

- Chapter 4 needs a decision on E01: cover it from the documentation only, or add `ewf-tools` to the lab if it installs cleanly.
- A browser-artifacts lab needs sample SQLite files with the real table layout of a browser. They must be generated, not downloaded, so the layout has to be checked against current documentation.
- Decide whether the `securite_informatique` chapters should link forward to this course once it ships.
