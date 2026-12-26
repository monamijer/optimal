# First boot and pacman: install, upgrade, remove, ask

> Objectives: read a pacman command as an operation plus options, explain why Arch supports only full upgrades and what goes wrong with a refresh alone, query the package databases without changing anything, and say where pacman keeps its cache, its lock and its configuration.
>
> Snapshot: written against the ArchWiki pacman page (last edited 17 December 2026), the pacman(8) manual page as read on the date listed in the resources, and the Installation guide, revision 886382. The live pages always win: they give the exact commands and the troubleshooting steps, which change.

The machine boots. You are looking at a login prompt on a system you built, and everything on it arrived through one program. This chapter is about that program, because from now on every change you make to the software on this machine goes through it.

## The first boot, and a user who is not root

Log in as `root` with the password from chapter 6. The guide's *Post-installation* section points to the general recommendations for the tasks that follow, including creating an **unprivileged user account**. Chapter 5 of the Linux course explained why: working as root all day means every typing mistake can damage the whole system, so you create an ordinary user and use `sudo` for the few commands that need more. Do that now, following the live guide, and then work as that user.

Two things to check before anything else, because the installed system starts with nothing configured that you did not configure: the network (chapter 5 left you to install and enable a network tool; if you did not, no package can be downloaded) and a text editor (the one you chose in chapter 5).

## What a package is

A package, in the ArchWiki's words, is an archive containing all the compiled files of an application, metadata about it (name, version, dependencies and so on), and installation files and directives for pacman. The page lists three benefits of installing programs this way instead of compiling them yourself:

- **easily updatable**: pacman updates installed packages when updates are available;
- **dependency checks**: you name the program and pacman installs everything else it needs;
- **clean removal**: pacman has a list of every file in a package, so removal leaves nothing behind unintentionally.

pacman keeps the system up to date by synchronizing package lists with the master server. That is a **server and client** model: the lists live on **mirrors** (chapter 5's mirror list), and your machine holds a local copy of the lists, the **sync databases**, which the page says normally live under `/var/lib/pacman/sync`, one file per repository named in `/etc/pacman.conf`.

## One operation, then options

A pacman command has a capital letter that picks the **operation**, followed by lowercase options. The `pacman(8)` manual lists the operations:

| Letter | Operation | In the manual's words |
| --- | --- | --- |
| `-S` | sync | "Synchronize packages." |
| `-R` | remove | "Remove package(s) from the system." |
| `-Q` | query | "Query the package database." |
| `-F` | files | "Query the files database." |
| `-U` | upgrade | "Upgrade or add package(s) to the system and install the required dependencies from sync repositories." |
| `-D` | database | "Operate on the package database." |

So `pacman -S name` installs a package from the repositories, and `-Syu` is the sync operation with two options: `-y` refreshes the databases and `-u` upgrades every out-of-date package. The manual says `-u` lists the packages to upgrade and waits for confirmation; the page adds that pacman always lists what it will install or remove and asks for permission before acting. The `-U` operation installs a package **file** you already have, for example one you built yourself (chapter 8).

## Full upgrades only

This is the idea that separates Arch from systems you may know. The page says it twice, in warnings: Arch **only supports full system upgrades**, and when you install a package you should avoid refreshing the package list without upgrading the system. In practice: do not run `pacman -Sy package_name` where you mean `pacman -Syu package_name`, because the former "could lead to dependency issues".

Why? Arch is a **rolling release**: updates arrive continuously and replace the previous versions, instead of arriving in numbered releases. Wikipedia describes Arch as an example, where significant changes may occur at any time. A package is built against the versions of its dependencies that were current when it was built. If you refresh the lists (so pacman now knows about newer versions) and then install one package, that package may need newer libraries than the ones installed, while the rest of the system stays old. A refresh followed by a partial install is a **partial upgrade**, and the page links the guidance that says it is unsupported. The same logic is why the page warns you to be careful with `IgnorePkg` and `IgnoreGroup`, which skip packages during upgrades.

The page also says users are expected to follow the maintenance guidance for upgrading regularly and not to run the upgrade command blindly. Chapter 1 gave you the habit: read the news before you upgrade.

## Asking questions without changing anything

The query operations are safe, and they are how you learn what is on your own machine. The page lists them by flag: `-Q` queries the local database, `-S` (with suboptions such as `-s` and `-i`) the sync database, `-F` the files database.

| To find out | Command |
| --- | --- |
| a package by name or description in the repositories | `pacman -Ss string` |
| the same among installed packages | `pacman -Qs string` |
| details of a repository package (dependencies, sizes) | `pacman -Si name` |
| details of an installed package | `pacman -Qi name` |
| the files an installed package put on disk | `pacman -Ql name` |
| which package owns a file | `pacman -Qo /path/to/file` |
| which **remote** package holds a file | `pacman -F /path/to/file` (sync the files database first with `pacman -Fy`) |
| whether the files of an installed package are all present | `pacman -Qk name` |
| installed packages no longer required as dependencies | `pacman -Qdt` |

`pacman -Qo` is the one to remember: it connects any file on the disk to the package that put it there. The page also notes that a doubled `-i` (`-Qii`) shows the package's backup files and their modification states.

## Why a package is installed: explicit or dependency

pacman records an **installation reason** for every package: **explicitly installed** (you named it in an install command) or **dependency** (installed because something else required it). When you remove a program, `-Rs` also removes its dependencies that nothing else requires, and `-Qdt` lists those that became orphans by other routes. Optional dependencies are the subtle case: the page recommends installing them with `--asdeps`, so that removing orphans later also removes them. You can change a package's reason afterwards with the `-D` operation (`--asdeps` or `--asexplicit`).

Removal has levels, and the page ranks them by risk. `-R` removes the package and keeps its dependencies; `-Rs` adds the unneeded dependencies; `-Rsc` also removes the packages that depend on the target, and the page warns it is recursive and can remove many needed packages; `-Rdd` removes a package even if another needs it, and the page says it can break a system and should be avoided.

## Where pacman keeps things

- **Configuration**: `/etc/pacman.conf`. Besides the `[options]` section, every other section names a **repository**; the page says the order matters, because a repository listed first wins when two have a package with the same name. The official mirrors are included from `/etc/pacman.d/mirrorlist`. `ParallelDownloads` sets how many packages download at once, and the page says the file shipped with pacman sets it to 5.
- **Cache**: downloaded packages stay in `/var/cache/pacman/pkg/`, and pacman does not remove old or uninstalled versions automatically. That lets you downgrade without downloading again, but the directory grows, so you must clean it on purpose, for example with `paccache` from `pacman-contrib` (by default it keeps the three most recent versions). `pacman -Scc` removes everything and the page warns against deleting all past versions unless you are desperate for space. Do not symlink the cache directory elsewhere: the page says pacman then misbehaves, especially when it updates itself.
- **Lock**: while pacman changes the database it creates `/var/lib/pacman/db.lck`, so two instances cannot change it at once. If pacman is interrupted, the lock can remain. The page says to delete it only if you are certain no pacman is running, and suggests `fuser` to check.
- **Signatures**: by default pacman verifies package signatures (`SigLevel = Required DatabaseOptional`). Chapter 2 showed what a signature check proves; this is the same idea applied to every package.

## Configuration files and .pacnew

When a package ships a configuration file that you have edited, an upgrade must not overwrite your edits and must not leave you with an outdated default either. The page describes the compromise in its transaction steps: files marked as configuration files are kept when the old version is deleted, and a new file that would overwrite a modified one is saved with a new name, `.pacnew`. On removal, important configuration files are saved with the extension `.pacsave` (`-n` prevents that). The habit that follows: after an upgrade, look for `.pacnew` files and merge what matters by hand. The page has a separate article for this; chapter 9 returns to it.

## Practice: install, query, upgrade

In the VM, with the live pacman page open at *Usage*, work in this order and write down what you see:

```text
1. Plan:     which package will I add?  (choose one small tool you can name)
2. Upgrade:  full upgrade first (-Syu), read the list before answering
3. Install:  the package, then check it with the queries below
4. Ask:      -Qi name, -Ql name, -Qo of one of its files, -Qdt
5. Remove:   -Rs name, then -Qdt again
```

Compare the two `-Qdt` outputs: removing with `-Rs` should leave no new orphans. Then answer from the system, not from memory: which package owns `/etc/pacman.conf`? Which package provided the command you installed?

Common mistakes: `-Sy` followed by an install; answering "yes" to an upgrade list without reading it; removing with `-Rdd` to silence a dependency error; deleting `db.lck` while pacman is still running; clearing the cache just to feel tidy.

## In the field: the package database is a baseline

Because pacman records every file of every package, it can answer an integrity question: is the file on the disk the file that the package shipped? The page shows two commands for it: `pacman -Qk` reports missing files, and `-Qkk` also checks for file corruption, with the warning that there will be false positives, especially in `/etc`, where files are meant to be edited. Administrators use this to spot accidental damage, and the same idea, comparing a system against a known good record, is used in forensics and incident response.

On your own machine, read-only: add to `machine-card.txt` the number of explicitly installed packages (`pacman -Qe` with `wc -l`) and the output of `pacman -Qk` for one package you chose. Change nothing, and do not run integrity checks on systems you do not own.

## Key takeaways: first boot and pacman

- Create an ordinary user and use `sudo`; work as root only when needed.
- A pacman command is an operation (`-S`, `-R`, `-Q`, `-F`, `-U`, `-D`) plus options; `-Syu` refreshes the databases and upgrades everything.
- Arch supports only full upgrades: refreshing and then installing one package can leave the system partially upgraded.
- Read the Arch news before you upgrade.
- Query commands (`-Q`, `-Ss`, `-Si`, `-F`) change nothing; `-Qo` maps a file to its package.
- Packages are explicitly installed or dependencies; remove with `-Rs`, and avoid `-Rdd`.
- The cache grows until you clean it; the lock file is removed only when no pacman runs; `.pacnew` files hold new defaults for configuration files you changed.

```quiz
You run "pacman -Sy foo" to install one package. What does the ArchWiki say is the problem?
- [ ] Nothing: -Sy is the normal way to install
- [x] It refreshes the package lists without upgrading the system, which could lead to dependency issues
- [ ] It removes the package cache
> The page warns against refreshing the package list without upgrading, and says to run pacman -Syu package_name instead. Arch supports only full system upgrades.
```

```quiz
Which command tells you which installed package a file on the disk belongs to?
- [ ] pacman -Qs /etc/pacman.conf
- [x] pacman -Qo /etc/pacman.conf
- [ ] pacman -Si /etc/pacman.conf
> -Qo queries the local database for the owner of a file. -Qs searches package names and descriptions, and -Si shows details of a repository package.
```

```quiz
After removing a program with "pacman -R name", some of its dependencies are still installed. Which command removes the program and its dependencies that nothing else needs?
- [ ] pacman -Rdd name
- [x] pacman -Rs name
- [ ] pacman -Scc
> -Rs removes the package and the dependencies not required by any other installed package. -Rdd ignores dependencies and can break the system, and -Scc empties the cache.
```

```quiz
You edited a configuration file, and a package upgrade ships a new default for it. Where does the new version appear?
- [ ] It silently replaces your file
- [ ] The upgrade fails
- [x] It is saved next to yours with the extension .pacnew
> pacman keeps files marked as configuration files and stores the new version of a modified one under a new name, .pacnew, so you can merge by hand.
```

```flashcard
What do the letters in "pacman -Syu" mean?
---
-S is the sync operation. -y refreshes the package databases from the mirrors. -u upgrades all out-of-date packages, after showing the list and asking for confirmation.
```

```flashcard
Why must you not run "pacman -Sy" and then install a single package?
---
Refreshing the lists without upgrading the system can leave you with a package that needs newer libraries than those installed. Arch only supports full system upgrades, so use -Syu.
```

```explain
In your own words: why does Arch ask you to upgrade the whole system together, and what habit does that create before an upgrade?
---
Arch is a rolling release, so packages are built against the current versions of their dependencies and change continuously. Upgrading only part of the system can leave a package that needs newer libraries than the ones installed, which is why partial upgrades are unsupported. The habit is to read the Arch news first, then run one full upgrade, read the list before confirming, and look for .pacnew files afterwards.
```

```resources
- title: pacman, ArchWiki
  url: https://wiki.archlinux.org/title/Pacman
  source: archwiki
  kind: reference
  why: The usage section (install, remove, upgrade, query), the cache, the lock file, the configuration and the troubleshooting list this chapter summarises. It changes often; it wins over this chapter.
  checked: 2026-12-17
- title: pacman(8), package manager
  url: https://man.archlinux.org/man/pacman.8
  source: manpage
  kind: reference
  why: The authoritative list of operations and options, including what -y and -u do and what doubling them means.
  checked: 2026-12-17
- title: Arch Linux news
  url: https://archlinux.org/news/
  source: other
  kind: reference
  why: Read it before a full upgrade. Manual steps for an update are announced here.
  checked: 2026-12-16
- title: Rolling release
  url: https://en.wikipedia.org/wiki/Rolling_release
  source: wikipedia
  kind: detour
  why: The release model behind Arch's rule of full upgrades only: what it means to deliver updates continuously instead of in numbered releases, and how it differs from the point-release model most other distributions use.
  checked: 2026-09-04
```
