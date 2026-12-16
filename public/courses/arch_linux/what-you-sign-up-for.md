# Arch Linux: what you sign up for

> Objectives: say what a rolling release is and what it asks of you, explain what the Arch package tools are for, and know where to read before you upgrade.

Arch Linux is not harder than other distributions because it hides commands; it is different because it hands you the decisions. Its About page describes it as a minimal base system that you build out yourself. This chapter is about that deal, before you install anything.

## What the project says about itself

The About page states that development "focuses on simplicity, minimalism, and code elegance". In practice that means a small base system and no assumption about what you want on top of it. Two consequences follow:

- **You configure the system yourself.** The page notes that most system configuration is done from the shell by editing simple text files, and that graphical configuration tools are not officially provided. Everything you learned about the shell, permissions and text in the Linux fundamentals course is the working method here.
- **You choose the pieces.** A desktop, a boot loader, a network manager: none of them is imposed. This is the freedom that gives the course its title, and the reason the installation is done by hand once.

## A rolling release

Most distributions ship numbered versions and you move from one to the next. Arch uses a **rolling release**: in the words of the About page, it "allows one-time installation and perpetual software upgrades". You install once, and from then on you keep upgrading; there is no version to upgrade *to*. The benefit is that software stays current. The cost is that changes arrive continuously, and some of them need you to act.

That is why Arch keeps a **news** page for announcements. Its archive held 704 items on 16 December 2026, and some titles show what an upgrade can ask of you:

- 22 September 2026: "Mkinitcpio >=42 requires manual intervention for TPM2-based unlocking of LUKS devices".
- 21 June 2025: "linux-firmware >= 20250613.12fe085f-5 upgrade requires manual intervention".
- 14 September 2024: "Manual intervention for pacman 7.0.0 and local repositories required".

The titles say that an upgrade needs something done by hand; the posts themselves tell you what. The habit to take away is to read the news before a big upgrade, not after something stops booting. The same page also carries security items, for example the 21 October 2026 posts asking users to update `php` to prevent remote code execution and `ca-certificates-mozilla` to prevent man-in-the-middle attacks. A rolling release gets such fixes quickly, as long as you actually upgrade.

## Packages: binary and from source

Arch uses its own package manager, `pacman`, which works with binary packages and a build system. Beside the official repositories there is the **Arch User Repository** (AUR). Its About page says it contains more than 49,000 build scripts (the count on 15 December 2026), which you run with `makepkg` to compile an installable package from source. These scripts are written by users, so reading one before you build it is part of the job; chapter 12 teaches how. Chapter 9 covers `pacman` in depth.

## What it asks of you

- Read before you act: the wiki, the manual pages, the news.
- Keep a system you can explain. If you cannot say why a package is installed, find out.
- Upgrade regularly and read what the upgrade tells you.
- Accept that a mistake is yours to fix, and learn the recovery tools (chapter 13).

None of this is a reason to avoid Arch. It is the reason this course goes slowly: each notion is introduced before the command that uses it.

## Practice: read the news

```text
Open https://archlinux.org/news/ in a browser.
1. Write down the three most recent titles and their dates.
2. Find two titles that contain "manual intervention" or "requires".
3. Open one of them and write one sentence: what would you have had to do?
```

You need no machine for this chapter. The point is to make the news page a place you know how to read.

## In the field: your update path is part of your attack surface

For people who defend systems, the question is never only "is there a fix" but "how fast does it reach my machines, and what breaks when it does". A rolling release shortens the first delay and moves the work to you. Record your answers for the virtual machine you will build, and for any system you look after:

```text
Release model: rolling / fixed releases
Where I read update announcements:
How often I upgrade:
What I do before a large upgrade:
```

Keep the answers in your notes. In the course you will add them to the `machine-card.txt` of the Arch virtual machine.

## Key takeaways: what you sign up for

- Arch gives you a minimal base and asks you to configure it with text files; that is the design, not a defect.
- A rolling release means one installation and continuous upgrades, with no version jump.
- Some upgrades require manual intervention; the Arch news says which, so read it first.
- `pacman` handles binary packages; the AUR holds build scripts written by users, to be read before building.
- This course explains each step before you run it.

```quiz
What does "rolling release" mean for an Arch installation?
- [ ] You upgrade to a new numbered version every six months
- [x] You install once and keep upgrading, with no version to move to
- [ ] The system upgrades itself without asking you
> The About page describes a rolling release as a system that allows one-time installation and perpetual software upgrades. Upgrades are still run by you.
```

```quiz
Why read the Arch news before a large upgrade?
- [ ] Because pacman refuses to run otherwise
- [x] Because some upgrades require manual intervention, and the news says which
- [ ] Because the news lists every package that changed
> News titles such as "requires manual intervention" announce upgrades that need an action from you. The news is not a list of all changes.
```

```quiz
What is the Arch User Repository?
- [ ] The official binary repository
- [x] A collection of build scripts, written by users, that you run with makepkg to build packages from source
- [ ] A graphical software store
> The About page describes the AUR as build scripts for compiling installable packages from source. Because users write them, you read them before building.
```

```quiz
How is most of an Arch system configured?
- [ ] With an official graphical settings tool
- [x] From the shell, by editing simple text files
- [ ] By an installer that decides for you
> The About page says most system configuration is done from the shell by editing simple text files, and that GUI configuration tools are not officially provided.
```

```flashcard
What is a rolling release?
---
A system you install once and keep upgrading continuously: there is no new numbered version to move to, and software stays current.
```

```flashcard
What is the AUR, and what should you do before using one of its packages?
---
The Arch User Repository is a collection of user-written build scripts that compile packages from source with makepkg. Read the script before you build it.
```

```explain
In your own words: what are you accepting when you choose a rolling release with a minimal base?
---
I accept that the system is mine to maintain: I configure it with text files, I choose what is installed, and I have to upgrade often. In return software stays current and nothing is imposed. Because some upgrades need manual steps, I commit to reading the news before upgrading and to learning how to recover a system that stops booting.
```

```resources
- title: About Arch Linux
  url: https://archlinux.org/about/
  source: other
  kind: reference
  why: The project's own summary: simplicity and minimalism, the rolling release, pacman, the AUR and the expectation that you configure the system with text files. A two-minute read.
  checked: 2026-12-15
- title: Arch Linux news
  url: https://archlinux.org/news/
  source: other
  kind: reference
  why: The announcements to read before upgrading, including the posts marked "requires manual intervention" and security fixes. Bookmark it.
  checked: 2026-12-16
- title: Linux From Scratch
  url: https://linuxfromscratch.org/lfs/
  source: other
  kind: detour
  why: The logic of "build it yourself" taken to its end: a book that builds a whole system from source, so that nothing is a black box. You do not need it for this course; skim its introduction to see how far the idea goes.
  checked: 2026-12-15
```
