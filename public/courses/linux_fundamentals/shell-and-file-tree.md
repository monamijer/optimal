# The shell and the directory tree

> Objectives: read a command line, move around the file tree with paths, and name the role of the main top-level directories.

## Terminal, shell, command

The **terminal** is the window. The **shell** is the program running in it: it reads a line you type, runs the programs you name and shows their output. Bash is the most common shell; Zsh and Fish are others. The prompt ends with `$` for an ordinary user and, by convention, with `#` for the administrator (root).

A command line has up to three parts:

```text
$ ls -l /etc
  |  |   |
  |  |   +-- argument: what to act on
  |  +------ option: how to act (-l is a short option; many have a long form too, such as -a and --all)
  +--------- command: the program to run
```

Most GNU programs accept `--help` (print a usage message) and `--version`. A lone `--` means "the options stop here", so a file whose name starts with a dash can still be an argument. Linux is case-sensitive: `Notes.txt` and `notes.txt` are two different files.

## One tree, starting at the root

Linux has no drive letters. Everything lives in **one tree** that starts at `/`, the **root directory**. Another disk or partition becomes part of the tree when it is **mounted** at a directory, called a **mount point**.

A path names a place in the tree:

- an **absolute path** starts with `/` and works from anywhere: `/etc/hostname`;
- a **relative path** starts from the **current directory**: `docs/notes.txt`;
- `.` is the current directory, `..` its parent, and `~` your home directory.

Three commands carry you around: `pwd` prints the current directory, `cd` changes it (`cd -` returns to the previous one), and `ls` lists a directory. `ls -a` also shows **hidden** entries, which are simply names that begin with a dot.

## What lives where

The **Filesystem Hierarchy Standard** (FHS), version 3.0 of March 2015, published by the Linux Foundation, describes the usual layout so that software and users can predict where files are. Distributions follow it with small variations. The Linux manual page `hier(7)` summarizes the main directories:

| Directory | Role |
|---|---|
| `/etc` | configuration files local to the machine |
| `/home` | users' home directories |
| `/root` | the home directory of the administrator |
| `/usr` | shareable, read-only programs and data |
| `/var` | files that change in size, such as logs and spools |
| `/tmp` | temporary files |
| `/boot` | files needed by the boot loader |
| `/dev` | special files that stand for devices |
| `/proc` | information about processes and the kernel |
| `/sys` | structured kernel information (sysfs) |
| `/run` | run-time data since the last boot, cleared at boot |
| `/mnt` | a mount point for a temporarily mounted filesystem |
| `/opt` | add-on packages |

On many current distributions `/bin`, `/sbin` and `/lib` are symbolic links to their counterparts in `/usr`; the lab below shows what yours does.

## Everything is a file

Linux exposes many things through the file tree: devices appear under `/dev`, and the kernel shows information about processes and settings under `/proc` and `/sys`. Ordinary tools and ordinary permissions work on them. The idea is a way of designing interfaces, not an absolute rule: not every object is a file, and some files report sizes that do not match what you read from them.

## Practice: walk the tree

```text
$ pwd
/home/you
$ cd /
$ ls
bin  boot  dev  etc  home  ...
$ ls -ld /bin /etc /tmp
lrwxrwxrwx ... /bin -> usr/bin
drwxr-xr-x ... /etc
drwxrwxrwt ... /tmp
$ cd ~
$ ls -a
```

1. Does `/bin` appear as a link (`l` at the start of the line, then `->`) on your system?
2. Which hidden entries (names starting with `.`) are in your home directory?
3. Use `cd -` to jump back to `/`, then to your home again.

Keyboard help that saves time: **Tab** completes names, the **Up** arrow recalls the previous command, **Ctrl+R** searches the history, **Ctrl+C** interrupts a running program, and **Ctrl+D** ends input (or closes the shell).

## In the field: know where to look

Configuration answers "how is this machine set up?", and logs answer "what happened?". That is why people who investigate systems spend time in `/etc` and in `/var/log`, which hier(7) describes as holding miscellaneous log files, and in home directories, where hidden files (names starting with a dot) keep per-user settings. Some files there are readable only by the administrator; that is the permission system at work, and a later chapter covers it.

Add to your `machine-card.txt`: the output of `ls -ld /var/log`, and three hidden entries from `ls -a ~`. Only read; do not change anything. NIST's guide to integrating forensic techniques into incident response, linked below, shows how professionals think about this work.

## Key takeaways: the shell and the tree

- The shell runs the commands you type; a command line is a command, options and arguments.
- One tree starts at `/`; other disks are mounted at directories.
- Absolute paths start with `/`; relative paths start at the current directory; `~` is home and `..` the parent.
- `/etc` holds configuration, `/var` changing data, `/usr` programs, `/dev`, `/proc` and `/sys` expose devices and the kernel.
- "Everything is a file" describes a style of interface, not an absolute rule.
- Configuration lives in `/etc`, logs in `/var/log`, per-user settings in hidden files in home: the first places an investigator looks.

```quiz
You are in /home/ana/docs. Which command takes you to /home/ana?
- [ ] `cd .`
- [x] `cd ..`
- [ ] `cd /`
> `..` is the parent directory. `.` is the current directory and `/` is the root of the whole tree.
```

```quiz
By convention, what tells you in the prompt that the shell is running as the administrator?
- [ ] The prompt ends with `$`
- [x] The prompt ends with `#`
- [ ] The prompt starts with `~`
> `$` is the usual prompt for an ordinary user and `#` the one for root. `~` shows the current directory is your home.
```

```quiz
According to hier(7), where are the configuration files local to the machine kept?
- [x] `/etc`
- [ ] `/var`
- [ ] `/usr/local`
> `/etc` holds local configuration. `/var` holds data that changes in size (logs, spools) and `/usr/local` programs local to the site.
```

```quiz
Why is `ls -l /dev` an example of "everything is a file"?
- [ ] Because disks in Linux are formatted as text files
- [x] Because devices appear as special files that ordinary tools and permissions can reach
- [ ] Because every program is stored in `/dev`
> Device files let programs use devices through the same open, read and write calls as ordinary files.
```

```flashcard
What is the difference between an absolute path and a relative path?
---
An absolute path starts at the root (`/`) and works from anywhere. A relative path starts from the current directory.
```

```flashcard
What do `/proc` and `/sys` give you?
---
Views of kernel information as files: processes and kernel data under `/proc`, and more structured kernel information (sysfs) under `/sys`.
```

```explain
In your own words: why does Linux have no drive letters, and how does a second disk become usable?
---
Everything lives in one tree that starts at the root `/`. A second disk is not given a letter: its filesystem is mounted at a directory, the mount point, and from then on its files appear under that path like any other.
```

```resources
- title: hier(7), description of the file system hierarchy
  url: https://www.man7.org/linux/man-pages/man7/hier.7.html
  source: manpage
  kind: reference
  why: The one-line role of each top-level directory, as the Linux man-pages project states it; keep it open while you explore.
  checked: 2026-12-14
- title: Filesystem Hierarchy Standard 3.0
  url: https://debian.org/doc/packaging-manuals/fhs/fhs-3.0.html
  source: other
  kind: reference
  why: The specification behind the layout, published by the Linux Foundation in March 2015; skim its introduction and the sections on /usr, /var and /run.
  checked: 2026-12-14
- title: Bash Reference Manual
  url: https://www.gnu.org/software/bash/manual/bash.html
  source: other
  kind: reference
  why: The official description of the shell; when you wonder how Bash starts, read its sections on startup files and interactive shells.
  checked: 2026-12-14
- title: The Linux Command Line, by William Shotts
  url: https://www.linuxcommand.org/tlcl.php
  source: book
  kind: tutorial
  why: A free book (PDF) that walks through the shell step by step; its first chapters match this one.
  checked: 2026-12-14
- title: Guide to Integrating Forensic Techniques into Incident Response (NIST SP 800-86)
  url: https://www.nist.gov/publications/guide-integrating-forensic-techniques-incident-response
  source: other
  kind: reference
  why: NIST's 2006 guide, written to help organizations investigate computer security incidents and presenting forensics from an IT view. It is not a step-by-step manual, so read it for the way of thinking.
  checked: 2026-12-14
- title: Everything is a file
  url: https://en.wikipedia.org/wiki/Everything_is_a_file
  source: wikipedia
  kind: detour
  why: What the slogan really claims, which things are exposed as files and where it breaks down.
  checked: 2026-12-14
```
