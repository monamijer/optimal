# What Linux is, and what it is not

> Objectives: tell the kernel from the rest of the system, explain what a distribution adds, and identify the kernel, distribution and architecture of a machine.

## Kernel, system and distribution

A **kernel** is the part of an operating system that talks to the hardware. It shares the processor, the memory and the devices between programs, and it decides what each program may do. A program never touches the disk directly: it asks the kernel, through a **system call**, and the kernel answers.

**Linux**, in the strict sense, is a kernel. A system you can actually use needs much more around it: a C library, a shell, the basic command-line tools (`ls`, `cp`, `grep`), a program that starts and supervises services, a way to install software, and usually a graphical desktop. Different projects write these parts. That is why one machine running Linux can look very different from another.

## A short history

- **1969.** Unix is born at Bell Labs, first on a PDP-7. Its ideas (small programs, files, pipes) shape everything below.
- **The GNU project** builds free versions of almost every part of such a system, except the kernel: its own kernel, the Hurd, was still in development.
- **25 August 1991.** Linus Torvalds announces his project in the `comp.os.minix` newsgroup. He calls it a hobby that will not be "big and professional like GNU", and admits that the code is specific to Intel x86 processors.
- **September 1991.** A friend puts the first version on an FTP server and names it Linux. Torvalds had preferred "Freax".
- **Early 1992.** The kernel moves from a licence Torvalds wrote himself to the GNU General Public License (GPL), a **copyleft** licence: whoever distributes a modified version must also make its source code available.
- **1994.** Linux 1.0.

Putting the Linux kernel together with GNU's tools gave a complete free system. Richard Stallman pushed the name "GNU/Linux" to credit both. Whatever name you prefer, the point stands: the pieces of what people call "Linux" come from many projects.

## What a distribution adds

A **distribution** (distro) is a ready-made system built around the kernel. Besides the kernel it chooses:

- the **software** that is included, and its versions;
- a **package manager** and the format of its packages, to install, upgrade and remove software;
- the **defaults**: configuration, desktop, security settings;
- a **release policy**: fixed releases every few months or years, or a **rolling release** that keeps updating.

Debian, Fedora, Ubuntu and Arch Linux are distributions. They use the same kernel family, so the commands of this course work on all of them. Where a distribution matters (installing software, for instance), the course says so. The second course of this series installs Arch Linux by hand.

Distributions also differ in what they ask of you. The Debian Reference presents itself as a post-installation user's guide that covers system administration through shell-command examples for non-developers: a distribution documented as a whole. Gentoo sits at the other end: it compiles software locally, which gives fine control over what is installed (chapter 7 comes back to it). Neither is better in general; they answer the question of how much you want to decide yourself.

Other families come with different institutions behind them. The Fedora Project was formed in 2003 as a partnership between Red Hat and volunteers, and Red Hat describes itself as its primary corporate sponsor. openSUSE publishes documentation "for both system administrators and desktop users", with separate guides for start-up, reference, security and tuning. Knowing who maintains a distribution tells you where its documentation and its security updates come from.

## Practice: look at your own system

Run this on a virtual machine, a live USB or any Linux machine you own. The commands only read information.

```text
$ uname -sr
Linux 6.x.y
$ uname -m
x86_64
$ cat /etc/os-release
NAME="..."
PRETTY_NAME="..."
$ echo "$SHELL"
/bin/bash
```

Your output will differ. `uname -sr` prints the kernel name and release, `uname -m` the processor architecture, `/etc/os-release` describes the **distribution**, and `$SHELL` holds the path of your login shell. Write down the four answers.

Common mistake: believing `uname` names the distribution. It describes the kernel only; two different distributions can report the same kernel release.

## Where this course is going

Plenty of sites teach Linux commands. This course has a goal: to give you the foundation that system administration, security engineering, digital forensics and penetration testing all stand on. Those jobs differ, but they share the same first skills: knowing what a machine is, where things live, reading text fast, and finding answers in the documentation. We do not promise a job title; no course can. We promise that every chapter ends with an **In the field** section that shows where its skill is used in that kind of work, with an exercise you can do on your own machine.

One rule goes with it from the first page: practise only on systems you own, or on platforms built for practice, and never on anyone else's machine without written permission.

## In the field: identify the machine

Whoever examines a computer, whether an administrator, an incident responder or a tester working with permission, first asks what it is. The kernel release, the distribution and the architecture decide which commands, paths and updates apply. Build a "machine card" for your own system:

```text
$ uname -sr
$ uname -m
$ grep PRETTY_NAME /etc/os-release
```

Write the three answers in a file called `machine-card.txt`. You will extend it in later chapters.

## Key takeaways: what Linux is

- Linux is a kernel; a distribution builds a whole system around it.
- Many basic tools come from the GNU project, which is why the "GNU/Linux" name exists.
- The GPL requires modified versions to keep their source available.
- Distributions differ in software, package manager, defaults and release policy, not in the kernel's job.
- `uname` tells you about the kernel and the machine; `/etc/os-release` tells you about the distribution.
- Investigating any system starts by identifying it: kernel, distribution, architecture.

```quiz
In the strict sense, what does the name "Linux" refer to?
- [ ] The whole operating system with its desktop and applications
- [x] The kernel
- [ ] A particular distribution such as Debian or Arch
> Linux is the kernel. A distribution adds the C library, tools, package manager and defaults around it.
```

```quiz
How did Linus Torvalds describe his project when he announced it in August 1991?
- [ ] As a commercial replacement for Unix
- [x] As a hobby, not meant to be big and professional like GNU
- [ ] As the official kernel of the GNU project
> He presented it as a hobby, and said his code, written for Intel x86 processors, was not portable.
```

```quiz
Two machines run the same kernel release but different distributions. What is most likely to differ?
- [x] The included software, the package manager, the defaults and the release policy
- [ ] The way the kernel schedules programs
- [ ] The existence of the file tree
> The kernel is shared; the distribution is the choice of everything around it.
```

```quiz
Which command shows the name of the distribution rather than the kernel?
- [ ] `uname -r`
- [x] `cat /etc/os-release`
- [ ] `uname -m`
> `uname -r` prints the kernel release and `uname -m` the architecture; `/etc/os-release` describes the distribution.
```

```flashcard
Name three things a distribution adds to the kernel.
---
A selection of software (C library, shell, tools, desktop), a package manager, and its own defaults and release policy.
```

```flashcard
Why do some people write "GNU/Linux"?
---
Because the GNU project supplied most of the rest of the system around the kernel, and Richard Stallman pushed the name to credit both.
```

```explain
In your own words: what is the difference between Linux, a Linux distribution, and "the Linux operating system" as people usually say it?
---
Linux is only the kernel. A distribution packages that kernel with a C library, tools, a package manager, defaults and a release policy to make a usable system. "The Linux operating system" is the everyday name for that whole package, which is convenient but hides that its parts come from different projects.
```

```resources
- title: Linux at 25: why it flourished while others fizzled
  url: https://spectrum.ieee.org/linux-at-25-why-it-flourished-while-others-fizzled
  source: other
  kind: reference
  why: The story of the kernel, the GNU tools and the licence told in one article; read it to see how the pieces came together.
  checked: 2026-12-14
- title: Linux is 34 years old today: Torvalds meekly announced this free new OS in the comp.os.minix newsgroup
  url: https://www.tomshardware.com/software/linux/linux-is-34-years-old-today-linus-torvalds-meekly-announced-this-free-new-os-in-the-comp-os-minix-newsgroup-on-this-day-in-1991
  source: other
  kind: reference
  why: Retells the 1991 announcement and what Torvalds said about it, including that the code was not portable.
  checked: 2026-12-14
- title: Debian Reference
  url: https://www.debian.org/doc/manuals/debian-reference/index.en.html
  source: other
  kind: reference
  why: A free, book-length guide to running a Debian system from the shell, from the file system and package management to networking and shell scripts. Useful on any distribution for the parts that are not Debian-specific.
  checked: 2026-12-15
- title: Fedora Project: open source evolved
  url: https://www.redhat.com/en/open-source/articles/fedora-project-open-source-evolved
  source: other
  kind: reference
  why: Red Hat's own account of the Fedora Project, formed in 2003 with volunteers, and of its relationship with upstream projects. It is written by the sponsor, so read it as one side of the story.
  checked: 2026-12-16
- title: openSUSE documentation
  url: https://doc.opensuse.org/
  source: other
  kind: reference
  why: The portal of guides for openSUSE Leap, from a start-up guide and a reference guide to security, tuning and virtualization, for administrators and desktop users.
  checked: 2026-12-16
- title: The Evolution of the Unix Time-sharing System
  url: https://www.nokia.com/bell-labs/about/dennis-m-ritchie/hist.html
  source: other
  kind: detour
  why: Dennis Ritchie tells how Unix started on a PDP-7 and how pipes arrived in 1972. You do not need it for this course, but it explains why the tools look the way they do.
  checked: 2026-12-14
```
