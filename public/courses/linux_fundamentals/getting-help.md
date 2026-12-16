# Getting help from your system

> Objectives: find out what a command does without leaving the terminal, choose the right manual section, and read a usage line.

## The system documents itself

Almost every command comes with its own documentation. Learning to read it is more valuable than memorizing options, because you will meet commands you have never seen.

Work through these sources, from fastest to most complete:

1. **`command --help`** prints a short usage summary. Most GNU programs support it.
2. **`man command`** opens the **manual page**, the reference document for that command, in a pager.
3. **`help command`** documents **shell builtins** such as `cd`, which are part of the shell and have no separate program.
4. **`type command`** tells you what a name really is: a builtin, an alias, a function, or a program and where it lives.
5. The **project's own manual**, often reached with `info` or on the web, goes deeper for large tools; the GNU Coreutils and Bash manuals are examples.

## Reading a manual page

`man` hands the page to a pager, `less` by default, so the keys you learned in the last chapter work: Space and `b` to page, `/word` to search, `q` to quit. The `MANPAGER` variable overrides the pager (it takes precedence over `PAGER`), and the `-P` option overrides both.

A page has standard parts: NAME (one line), SYNOPSIS (how to call it), DESCRIPTION, OPTIONS and often EXAMPLES, SEE ALSO. In a synopsis, brackets conventionally mean "optional" and `...` means "can be repeated". Read SYNOPSIS first, then jump with `/` to the option you need.

## Sections

The same name can exist in several manual **sections**. The man-pages(7) page lists them:

| Section | Content |
|---|---|
| 1 | user commands |
| 2 | system calls |
| 3 | library calls |
| 4 | special files (devices) |
| 5 | file formats and configuration files |
| 6 | games |
| 7 | overview, conventions and miscellaneous |
| 8 | system administration commands |

Names are written with their section: `printf(3)` is the C library function, whereas `printf(1)` is the command. When a name exists in several sections, `man 5 passwd` selects section 5 (the format of the password file), while plain `man passwd` shows the first match, normally the command.

## Searching when you do not know the name

- `man -k word` (the same as `apropos word`) searches the NAME lines of all pages for a word.
- `man -f name` (the same as `whatis name`) prints the one-line description of a page.
- The databases behind these searches must be built; if they are empty, the system may not have generated them yet.

Searching is a skill: try a verb or the noun you would use ("copy", "partition"), then narrow it down.

## Practice: help, without the internet

```text
$ ls --help | head -n 5
$ man ls                   # press / then type -a and Enter; press q to leave
$ type cd
cd is a shell builtin
$ help cd | head -n 2
cd: cd [-L|[-P [-e]] [-@]] [dir]
    Change the shell working directory.
$ man -k partition | head
$ man 5 passwd
```

The output of `type ls`, the options listed by `help cd` and the result of `man -k` can vary between systems. A minimal installation may not include the `man` program or the pages at all; on Arch Linux you install them with the `man-db` and `man-pages` packages, and the second course returns to this.

Exercise: find out, using only the manuals, which option of `ls` sorts files by modification time, and which option reverses the order.

## In the field: reading the manual is the job

Security tools are mostly documented the way you learned here: `--help`, manual pages and project manuals. Nobody remembers every option, so what separates people is how quickly they find the right one. That is also the stated approach of the OverTheWire **Bandit** wargame, which describes itself as aimed at absolute beginners and tells players to use `man` pages, `help` for shell builtins and search engines. It is a game built for practice: you connect over SSH to a server the organizers run for that purpose.

Two other platforms offer guided Linux practice. The Hack The Box Academy module *Linux Fundamentals* is rated "Fundamental", has no prerequisites and covers the shell, files and directories, permissions, services, package management, network configuration and firewall setup, ending with a hands-on assessment. TryHackMe's *Linux Fundamentals Part 1* is an easy room of about 15 minutes with a browser-based Ubuntu machine. Both need an account; their pages do not say clearly what is free and what needs a paid plan, so check before you start.

picoCTF, created and run since 2013 by the CyLab institute of Carnegie Mellon University, started as a capture-the-flag competition and also offers picoGym, a noncompetitive learning platform. Carnegie Mellon describes it as open to anyone with web access, with no computer science background needed. Its article does not state a price, so check the platform itself.

After this chapter you have the skills to start any of them. Rules of the road: use it, or your own virtual machine, for practice; never point a tool at a system you do not own or have written permission to test.

## Key takeaways: getting help

- `--help` is the fast answer, `man` the full reference, `help` covers shell builtins, and `type` shows what a name really is.
- `man` uses a pager (`less` by default); `/` searches and `q` quits.
- Sections: 1 commands, 2 system calls, 3 library calls, 4 special files, 5 file formats, 7 conventions, 8 administration.
- `man 5 passwd` and `man passwd` can show different pages; the number picks the section.
- `man -k` and `man -f` find pages by keyword or by name.
- Finding the right option fast in the documentation is a core professional skill, and practice platforms exist for it.

```quiz
Which section of the manual describes the format of a configuration file such as the password file?
- [ ] Section 1
- [x] Section 5
- [ ] Section 8
> Section 1 is user commands, section 5 is file formats and configuration files, and section 8 is system administration commands.
```

```quiz
`cd` is not found as a manual page on your system. What is the most likely reason?
- [ ] cd was removed from the system
- [x] cd is a shell builtin, documented with `help cd` or in the shell's manual
- [ ] cd only works for the administrator
> A builtin is part of the shell itself, so it has no separate program or page; `type cd` reports it as a builtin.
```

```quiz
You do not know the name of the command that does what you want. What helps most?
- [ ] `man --help`
- [x] `man -k keyword`
- [ ] `type keyword`
> `man -k` (apropos) searches the one-line descriptions of all manual pages for a keyword. `type` only describes a name you already know.
```

```quiz
What does `printf(3)` mean in documentation?
- [ ] The third version of the printf command
- [x] The page named printf in manual section 3 (library calls)
- [ ] printf with three arguments
> The number in parentheses is the manual section, here the C library function; the command would be written `printf(1)`.
```

```flashcard
How do you read the page of a name that exists in several sections?
---
Give the section number before the name, for example `man 5 passwd`. Without a number, `man` shows the first match.
```

```flashcard
What do `man -k` and `man -f` do?
---
`man -k word` (apropos) searches the descriptions of all pages for a word. `man -f name` (whatis) prints the one-line description of a page.
```

```explain
In your own words: how would you find out what an unfamiliar command does, and what options it takes, when you have no internet?
---
First `type` the name to see whether it is a builtin or a program. Then run it with `--help` for a short summary, and read its manual page with `man`, starting with SYNOPSIS and using `/` to search for the option. For a shell builtin use `help`. If I only know what I want to do, `man -k` with a keyword finds candidate pages.
```

```resources
- title: man(1), the manual page viewer
  url: https://man7.org/linux/man-pages/man1/man.1.html
  source: manpage
  kind: reference
  why: Documents -k, -f, selecting a section, and how MANPAGER and PAGER choose the pager; open it once to see a real page.
  checked: 2026-12-14
- title: man-pages(7), conventions for writing and using manual pages
  url: https://www.man7.org/linux/man-pages/man7/man-pages.7.html
  source: manpage
  kind: reference
  why: Lists the manual sections with their meaning and the standard parts of a page.
  checked: 2026-12-14
- title: OverTheWire Bandit wargame
  url: https://overthewire.org/wargames/bandit/
  source: other
  kind: tutorial
  why: A free game for absolute beginners that teaches by making you read manuals and solve small tasks in a real shell. Start it after this chapter; each level's page tells you how to reach the next.
  checked: 2026-12-14
- title: Hack The Box Academy, Linux Fundamentals module
  url: https://academy.hackthebox.com/course/preview/linux-fundamentals
  source: other
  kind: tutorial
  why: A guided module with hands-on exercises, for people with little or no Linux experience. It covers this course's first chapters and goes on to services, packages and the firewall. You must sign up; check what the free tier includes.
  checked: 2026-12-15
- title: TryHackMe, Linux Fundamentals Part 1
  url: https://tryhackme.com/room/linuxfundamentalspart1
  source: other
  kind: tutorial
  why: A short easy room that gives you a browser-based Ubuntu machine and practises whoami, ls, cd, cat, find, grep and the shell operators. A login is required.
  checked: 2026-12-15
- title: picoCTF, cybersecurity education from Carnegie Mellon
  url: https://www.cmu.edu/news/stories/archives/2024/june/cmus-picoctf-seeks-to-make-cybersecurity-education-more-accessible
  source: other
  kind: reference
  why: The university's story of picoCTF: who runs it, who it is for, and its noncompetitive picoGym. It is a news article about the platform, not the platform itself; look up the platform from there.
  checked: 2026-12-16
- title: UNIX Programmer's Manual, First Edition (3 November 1971)
  url: https://www.nokia.com/bell-labs/about/dennis-m-ritchie/1stEdman.html
  source: other
  kind: detour
  why: The manual of the first edition of Unix, dated 1971, already organized into sections for commands, system calls, library routines, special files and file formats.
  checked: 2026-12-14
```
