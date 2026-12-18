# Maintenance and recovery: staying upgradable, getting back in

> Objectives: run a full upgrade as a routine (read, upgrade, merge, check, reboot), handle `.pacnew` and `.pacsave` files by understanding how pacman decides, find orphans and packages from outside the repositories, and follow the recovery pattern (boot the live image, mount, chroot, repair) for the usual failures.
>
> Snapshot: written against the ArchWiki System maintenance page (last edited 14 November 2026), the Pacman/Pacnew and Pacsave page (last edited 15 March 2026), the troubleshooting section of the pacman page (last edited 17 December 2026) and the pacdiff(8) manual page as read on the date listed in the resources. The live pages always win. The wiki marks two of the recovery sections as needing expansion or being out of date, and this chapter says so where it uses them.

An Arch system is not installed once and forgotten. The wiki's first sentence on the subject says regular maintenance is necessary for the proper functioning of Arch over a period of time, and that many users get accustomed to doing it on time. This chapter is that habit, then what to do on the day it was not enough.

## The upgrade routine

The wiki recommends full upgrades **regularly**, for the bug fixes and security updates and also to avoid dealing with too many upgrades that need manual intervention at once. It adds that when you ask the community for help, it will usually be assumed that your system is up to date. The routine, in order:

1. **Read first.** Before upgrading, users are expected to check the Arch news (the home page, the RSS feed or the arch-announce mailing list); an upgrade that needs more than pacman's own instructions gets a news post. Before upgrading fundamental software (the kernel, Xorg, systemd, glibc), look at the forum for reported problems. Do not upgrade a stable system shortly before an important task; wait until you have time to fix what breaks.
2. **Have a way back.** Keep the installation image or another live USB at hand, so a broken update can be rescued. The wiki tells production users to test changes first on a non-critical duplicate.
3. **Upgrade fully.** `pacman -Syu`, and read what pacman says. If you have AUR packages, upgrade them carefully too (chapter 8).
4. **Act on alerts.** The page asks you to take care of any action pacman prints right away, and to search the news or forums if an alert confuses you.
5. **Merge configuration files** (next section).
6. **Restart what needs it.** Upgrades are typically not applied to processes that are already running: restart them to apply the upgrade. The kernel is the hard case. The wiki says a reboot is always the most secure option, and mentions live patching only for when a reboot is very inconvenient.
7. **Check.** `systemctl --failed` lists failed systemd services (add `--user` for user services), and `journalctl -b` shows the messages of the current boot; look also in `/var/log/`.

### Commands the wiki says to avoid

- **`pacman -Sy`**, as chapter 7 explained. The page adds two details: `-Syuw` carries the same risk, because it updates the sync database without installing the newer packages; and if `-Syu` fails in its upgrade part, the error must be resolved and the upgrade completed **before any other package operation**, since the `-Sy` part already succeeded. `checkupdates` (from `pacman-contrib`) checks for upgrades without a system update; its `-d` option downloads the pending updates to the cache without syncing the database.
- **`--overwrite`**, which makes pacman bypass file-conflict checks for the files matching a glob. The wiki says that in a properly maintained system it should only be used when the Arch developers explicitly recommend it, which is normally in a news post.
- **`-d` (as in `-Rdd`)**, which skips dependency checks on removal, so a package providing a critical dependency can be removed and the system broken.

If a partial upgrade has already happened and binaries cannot find their libraries, the page says not to "fix" it by symlinking. Libraries get a new **soname** when they are no longer backward compatible, so a symlink from the old name to the new library points a program at something it was not built for. A plain `pacman -Syu` to a properly synced mirror fixes the problem, as long as pacman itself still works.

## .pacnew and .pacsave: how pacman decides

When a package ships a configuration file, an upgrade needs to know whether to replace yours. The package's recipe lists its **backup files**: the Pacnew page shows that the recipe of the pulseaudio package contains a `backup=(...)` line, and `pacman -Qii package_name` shows that list for an installed package.

For each such file, pacman compares three checksums (the page says MD5): the file originally installed by the package (**original**), the file now on disk (**current**) and the file in the new package (**new**). Then:

| original | current | new | What pacman does |
| --- | --- | --- | --- |
| X | X | X | Overwrites, silently (same contents; this updates times and permissions) |
| X | X | Y | Overwrites with the new file, silently: you never changed it, so the new version may carry fixes. This is the only auto-merge pacman does |
| X | Y | X | Keeps yours and discards the new file, silently |
| X | Y | Y | Overwrites, silently (same contents) |
| X | Y | Z | Keeps yours, installs the new one as `.pacnew` **and warns you**: merging is your job |

The `.pacnew` row is the one that matters. Two details from the page: it can happen even for files you did not edit, because installing a package may change files owned by another package; and the warning is printed during the upgrade, so read the output.

`.pacsave` is the removal counterpart: when a package is removed and you had modified one of its backup files, that file is renamed with the extension and stays after the rest of the package is gone. `pacman -Rn` removes everything, so no `.pacsave` is created.

**Pacman does not handle these files for you.** To find them, the page gives `find /etc -name '*.pacnew' -o -name '*.pacsave'` (replace `/etc` with `/` for the whole disk), or `locate` after `updatedb`, or the pacman log: `grep '\.pacnew\|\.pacsave' /var/log/pacman.log`. The log lists every such file that ever existed, not only those still on disk.

To work through them, the page presents `pacdiff` from `pacman-contrib`. Its manual says it looks for `.pacorig`, `.pacnew` and `.pacsave` files from the backup entries in the local pacman database (`--pacmandb`, the default; `--find` and `--locate` are the more thorough scans), and then prompts you for an action. The default tool for comparing is `vim -d`; set `DIFFPROG` to use another. The page's warning is firm: even if you did not edit a file, **do not blindly overwrite a live file with its `.pacnew`**. Compare and merge.

## What is left behind

After an upgrade, look at what pacman does not clean for you:

- **Orphans.** `pacman -Qtd` lists packages installed as dependencies that nothing now requires (the same flags as chapter 7's `-Qdt`). If one is still needed, change its installation reason to explicit; otherwise remove it.
- **Foreign packages.** `pacman -Qm` lists packages no longer in a repository, which includes those you installed by hand from the AUR. After an upgrade, `rebuild-detector` identifies unofficial packages that need to be rebuilt. The wiki advises limiting the number of unofficial packages and periodically checking which are really in use.
- **The mirror list.** Mirror quality varies over time and some go offline; the page says to update it.
- **Firmware.** Software updates are not enough: `fwupd` is the extensive firmware update mechanism for Linux.
- **Disk space.** The package cache (chapter 7), unused packages, and old configuration in `~/.config`, `~/.cache` and `~/.local/share`. Broken symbolic links can be listed with a `find` command that prunes `/dev`, `/proc`, `/run` and `/sys` and prints `-xtype l`; the page says to inspect the list and not to delete all of them blindly, as some serve a purpose.

## Backups, and the kernel you keep in reserve

The wiki says it plainly: processing errors corrupt data over time, and the media fail. Its advice, in order of cost: **back up before you edit** a configuration file (some editors can do it for you); **keep a list of installed packages** so that a reinstall can recreate the environment; keep a copy of the **pacman database**; track your **dotfiles** (configuration in the home directory) with Git; and, above all, **automate backups and test the recovery**, because a backup you never restored is a hope.

One cheap insurance against a bad kernel update is a second kernel. The wiki suggests `linux-lts`, an alternative kernel with long-term upstream support that is available in the `core` repository, useful as a fallback if a new kernel version causes problems. To boot it, the boot loader needs an entry for `vmlinuz-linux-lts` and `initramfs-linux-lts.img`. With GRUB from chapter 6 that is the second job again: `grub-mkconfig` adds an entry for every installed kernel, so after installing the package you re-run it.

## Recovery: boot the live image, mount, chroot, repair

Every recovery on this page is the same sequence, and you already know each part of it:

1. **Boot the live image** (chapter 3), because the installed system cannot repair itself.
2. **Mount the system** (chapter 4): the root filesystem at `/mnt`, then the EFI system partition where your layout puts it (at `/mnt/boot` in this course).
3. **`arch-chroot` into it** (chapter 5), so that commands act on the installed system.
4. **Repair**, then `exit`, unmount and reboot.

The wiki gives these cases:

- **An interrupted upgrade** (power loss, kernel panic, hardware failure) usually does little damage but likely leaves the system unbootable. After mounting and chrooting, look in `/var/log/pacman.log` for the packages that were upgraded in the failed transaction and run `pacman -Syu` with that list, so that it reinstalls them and resumes the update. The wiki says replicating the exact upgrade is needed so that the right scriptlets and hooks run. (It also marks that section as needing expansion.)
- **"Unable to find root device" after a reboot.** Most likely the initramfs became corrupted during a kernel update; the wiki says improper use of `--overwrite` can be a cause. First try the **fallback** boot entry, which uses `initramfs-linux-fallback.img`, then rebuild the image with `mkinitcpio` (chapter 6). If that fails, do the live-image sequence and reinstall `mkinitcpio`, `systemd` and `linux` with pacman; reinstalling the kernel package regenerates the initramfs, so you need not do it separately.
- **pacman itself crashes during an upgrade.** From the live image, with the system mounted and its API filesystems mounted too, run the upgrade from the live image against the mounted system (the page uses `--root` with `--cachedir`, and mentions `--sysroot`). A **statically linked pacman**, `pacman-static`, exists for when the system's libraries are too broken to run the normal one; note that it comes from the AUR (chapter 8), and the page says a system may be too broken to build it, so whether to prepare it before the day you need it is a decision to make early. The section on invalid or corrupted packages is flagged by the wiki as out of date, so check the live page for what applies to the pacman version you run.
- **GRUB does not start the system:** chapter 6's two shells and their usual causes.

Your skill in a bad hour is not remembering a command; it is knowing the sequence and having rehearsed it once.

## Practice: one routine, one controlled break

In the VM, from the VM manager take a **snapshot** first, so that the exercise can never cost more than a reset. Then:

```text
Routine:   read the news -> pacman -Syu -> find .pacnew/.pacsave (or pacdiff)
           -> pacman -Qtd and pacman -Qm -> systemctl --failed -> journalctl -b
           -> reboot if the kernel was upgraded
Break:     boot the live image, mount root and the ESP, arch-chroot,
           move /boot/grub/grub.cfg aside, exit, unmount, reboot
Observe:   what does GRUB show? which prompt is it?
Repair:    live image again -> mount -> arch-chroot -> regenerate grub.cfg -> reboot
```

Write down the commands you used for each step and the prompt GRUB showed. The GRUB page names a missing `grub.cfg` among the causes of landing in a shell, so expect one, and compare with what you see. If the repair does not work, restore the snapshot and try again; the point is the sequence.

Common mistakes: upgrading with no live medium within reach; ignoring `.pacnew` warnings until the next upgrade; overwriting a live configuration with its `.pacnew`; deleting `.pacsave` files without looking; and rehearsing a break on a machine that has no snapshot.

## In the field: logs, timelines and the read-only mount

The same live-image sequence is how an administrator or an investigator reads a machine **without running its own software**. Mounting the disk read-only, which is a standard precaution rather than anything on these wiki pages, keeps the evidence unchanged, and the logs give a timeline: `journalctl -b` for the boot, `/var/log/pacman.log` for what was installed or upgraded and when.

On your own VM, read-only: add to `machine-card.txt` the date of the last full upgrade (from `/var/log/pacman.log`), the number of `.pacnew` and `.pacsave` files, the output of `pacman -Qtd`, and whether `systemctl --failed` lists anything. Change nothing, and only examine systems you own or have written permission to examine.

## Key takeaways: maintenance and recovery

- Upgrade regularly and fully: read the news, upgrade, act on alerts, merge `.pacnew` files, restart or reboot, then check failed services and the journal.
- Never `-Sy` alone; if `-Syu` fails in its upgrade part, fix it before any other package operation. Avoid `--overwrite` and `-d` unless the Arch developers say so.
- pacman compares original, current and new checksums; when all three differ, it keeps your file and writes `.pacnew`. Merge by hand; use `pacdiff`; never overwrite blindly.
- After upgrades: orphans (`-Qtd`), foreign packages (`-Qm`), rebuilds, mirrors, firmware, disk space.
- Back up before editing, list your packages, automate backups and test the restore.
- Keep a fallback: the live image, and the `linux-lts` kernel with a boot entry.
- Recovery is boot live, mount root then ESP, `arch-chroot`, repair, exit. Rehearse it once in a VM.

```quiz
`pacman -Syu` finishes the database sync but fails during the upgrade itself. What does the wiki say to do?
- [ ] Run pacman -Sy again and install packages one by one
- [x] Resolve the error and complete the upgrade before any other package operation, because the sync already succeeded
- [ ] Delete the sync databases and start with pacman -S
> The page's note: the -Sy part has already succeeded, so a half-finished upgrade is a partial-upgrade state. The error must be resolved and the upgrade completed first.
```

```quiz
You edited a configuration file. A package upgrade contains a different new version of it, and the original shipped version also differs from yours. What does pacman do?
- [ ] Overwrites your file with the new one
- [ ] Silently keeps your file and drops the new one
- [x] Keeps your file, installs the new one with the .pacnew extension and warns you
> When original, current and new all differ, pacman cannot merge them, so it leaves the current file, writes the new version as .pacnew and expects you to merge.
```

```quiz
Which command from the wiki finds .pacnew and .pacsave files under /etc?
- [ ] pacman -Qm /etc
- [x] find /etc -name '*.pacnew' -o -name '*.pacsave'
- [ ] pacman -Qo /etc/pacnew
> The page gives this find command (replace /etc with / for the whole disk), and also suggests locate, grep on /var/log/pacman.log, and pacdiff.
```

```quiz
An interrupted upgrade left the system unbootable. What is the first move?
- [ ] Reinstall Arch from scratch
- [ ] Run pacman -Syu from the broken system
- [x] Boot the live image, mount the root filesystem and the ESP, and arch-chroot into the system
> The recovery pattern is the same for every case: from the live image you mount, chroot, then repair, for example by replaying the upgraded packages listed in /var/log/pacman.log.
```

```flashcard
What is the maintenance routine after you read the news?
---
Run a full pacman -Syu and read its alerts, merge .pacnew and .pacsave files, restart services or reboot, then check systemctl --failed and journalctl -b, and look for orphans and foreign packages.
```

```flashcard
What are the four steps of a recovery from the live image?
---
Boot the live image, mount the root filesystem and then the EFI system partition, arch-chroot into it, repair, then exit, unmount and reboot.
```

```explain
In your own words: why does pacman write a .pacnew file instead of overwriting your configuration, and why is it dangerous to copy the .pacnew over the live file without comparing?
---
Pacman cannot know how to merge changes I made with changes the package made, so it keeps my file and saves the new one next to it. Copying the .pacnew over the live file would throw away my edits and could break the software, and the new file may also contain changes the software now needs. The safe path is to compare the two, for example with pacdiff, and merge what matters.
```

```resources
- title: System maintenance, ArchWiki
  url: https://wiki.archlinux.org/title/System_maintenance
  source: archwiki
  kind: reference
  why: The routine in this chapter in full: reading the news, avoided commands, partial upgrades, restarting after upgrades, orphans, firmware, cleaning, backups and the linux-lts tip. It changes; it wins over this chapter.
  checked: 2026-12-18
- title: pacman/Pacnew and Pacsave, ArchWiki
  url: https://wiki.archlinux.org/title/Pacman/Pacnew_and_Pacsave
  source: archwiki
  kind: reference
  why: The three-way checksum comparison and its five outcomes, how to find .pac* files, and the third-party tools for merging.
  checked: 2026-12-18
- title: pacman, ArchWiki (Troubleshooting section)
  url: https://wiki.archlinux.org/title/Pacman
  source: archwiki
  kind: reference
  why: The recovery cases used here: an interrupted upgrade, "Unable to find root device", a crashed pacman and the static pacman. Two of its sections are flagged as out of date or needing expansion.
  checked: 2026-12-17
- title: pacdiff(8), manage .pac* files
  url: https://man.archlinux.org/man/pacdiff.8
  source: manpage
  kind: reference
  why: What pacdiff searches for, the --pacmandb, --find and --locate scans, and how to choose the diff program.
  checked: 2026-12-18
- title: Soname
  url: https://en.wikipedia.org/wiki/Soname
  source: wikipedia
  kind: detour
  why: What a soname is and why a bump to a new number signals an incompatible change: the reason a library update can break a program built against the old one, and the reason partial upgrades are unsupported.
  checked: 2026-09-04
```
