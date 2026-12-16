# Installing software the managed way

> Objectives: explain what a package, a repository and a dependency are, translate a task between apt, dnf and pacman, and say why package signatures matter.

## Why packages exist

Software on Linux is a set of files spread across the tree: programs in one place, configuration in `/etc`, documentation elsewhere, plus other software it needs to run. A **package** bundles those files with metadata: a name, a version and a list of **dependencies**, the other packages it needs. A **package manager** installs packages, upgrades them, removes them, and keeps a database of which files belong to which package. The pacman manual puts it simply: it "tracks installed packages on a Linux system".

That database is what separates a managed system from a pile of files. It lets you answer "which package owns this file?", "what is installed?" and "what has to be upgraded?", and it lets you remove software without leaving its pieces behind.

## Repositories

Packages come from **repositories**: servers that hold packages together with an index that lists them. You tell your package manager which repositories to use:

- **apt** (Debian, Ubuntu) reads its sources as described in `sources.list(5)`.
- **dnf** (Fedora and its relatives) reads repository definitions from `/etc/yum.repos.d/`, with its main settings in `/etc/dnf/dnf.conf`.
- **pacman** (Arch Linux) reads `/etc/pacman.conf`. Its `[options]` section holds global settings and every other section is a repository, with a `Server` line giving the URL where the database, the packages and the signatures can be found.

Because the manager works from a local copy of each index, the first step of any change is to **refresh** the index. That is where the three tools differ most in vocabulary, as the table shows.

## The same task in three tools

| Task | apt (Debian, Ubuntu) | dnf (Fedora family) | pacman (Arch) |
|---|---|---|---|
| Refresh the package information | `apt update` | `dnf makecache` | `pacman -Sy` |
| Upgrade all installed packages | `apt upgrade` | `dnf upgrade` | `pacman -Su` |
| Install a package | `apt install pkg` | `dnf install pkg` | `pacman -S pkg` |
| Remove a package | `apt remove pkg` | `dnf remove pkg` | `pacman -R pkg` |
| Also drop dependencies nobody needs | `apt autoremove` | `dnf autoremove` | `pacman -Rs pkg` |
| Search | `apt search word` | `dnf search word` | `pacman -Ss word` |
| Show details | `apt show pkg` | `dnf info pkg` | `pacman -Si pkg` (repository) or `pacman -Qi pkg` (installed) |
| List what is installed | `apt list --installed` | `dnf list --installed` | `pacman -Q` |
| Which package provides a file | | `dnf provides /path` | `pacman -F /path` (or `pacman -Qo /path` if installed) |

Read it with these cautions:

- **Names are traps.** In apt, `update` only downloads package information, and `upgrade` uses it to install available upgrades. `apt upgrade` never removes an installed package; `apt full-upgrade` may, when that is needed to upgrade the whole system.
- **pacman uses operations.** `-S` (sync) installs from the repositories, `-R` removes, `-Q` queries what is installed, `-U` installs a package file, `-F` queries the files database. Lowercase letters after the operation refine it. The manual says `-y` "should typically be used each time you use `-u`", which is why Arch users run `pacman -Syu`: refresh and upgrade in one step.
- **Removal differs.** `apt remove` keeps small configuration files and `apt purge` deletes them. `dnf remove` also removes the packages that depend on the one you remove. `pacman -R` saves changed configuration files with a `.pacsave` extension.
- **Interactive versus scripts.** The apt manual says `apt` is meant for end users and "may change behavior between versions"; for scripts it recommends `apt-get` and `apt-cache`.

## Building from source

Not every distribution ships binaries. Gentoo is built on the Portage package system and compiles software locally "according to the user's preferences": optional features are chosen per package or globally with **USE flags**, and one `emerge` command can download, compile and install a package with its dependencies. The cost is time and the benefit is control, which is why Gentoo is aimed at users who want to decide what is installed. Linux From Scratch goes one step further: it is a book of step-by-step instructions for building your own system entirely from source. Its stated reasons are to learn how a Linux system works internally and to be able to audit everything you compile. Reading it, even without doing it, shows what every package manager hides.

Some distributions rethink packaging itself. Alpine Linux describes itself as "a security-oriented, lightweight Linux distribution based on musl libc and busybox", with its own package manager called `apk` and the OpenRC init system. NixOS is built on the Nix package manager, which its manual calls purely functional; its manual has a chapter on declarative package management and another on rolling back configuration changes. Both show that "install a package" can mean something quite different from the three tools above.

## Signatures: trusting what you install

Installing a package usually runs with administrator privileges, so installing a package means trusting its publisher. Package managers therefore check **signatures**. pacman verifies package signatures with GnuPG, using a directory of trusted keys (by default `/etc/pacman.d/gnupg`), and its default setting is `SigLevel = Required TrustedOnly`: signatures are required on all packages and databases. The dnf manual documents an option, `--nogpgcheck`, that skips checking GPG signatures.

Do not turn the check off to make an install work. A signature error means "this does not come from a key I trust", which is exactly the situation the check exists for. The same logic applies to a download piped straight into a shell (`curl ... | sh`): it runs code you have not read, with your privileges.

## Practice: a package inventory

Run the line for your distribution, on your own machine or virtual machine. Outputs vary, so none is shown.

```text
$ apt show coreutils | head -n 6        # Debian, Ubuntu
$ dnf info coreutils | head -n 8        # Fedora family
$ pacman -Qi coreutils | head -n 8      # Arch
```

Find in the output: the version, the dependencies, and the description. Then count your packages with `apt list --installed 2>/dev/null | wc -l`, `dnf list --installed | wc -l` or `pacman -Q | wc -l`.

## In the field: what is installed, and from where?

When a vulnerability is announced, the first question is which versions of the affected software a machine runs. A package manager answers it in one command, and that is why people who defend or assess systems start from the package list. A second question follows: which packages did *not* come from the repositories I configured? On Arch, `pacman -Qm` lists the **foreign** packages: those that are not in the sync databases. Each of them is a trust decision somebody made.

Add the name of your package manager, the number of installed packages and, on Arch, the output of `pacman -Qm` to your `machine-card.txt`. For comparison, `pacman -Qdt` lists dependencies that nothing requires any more, which are candidates for removal.

## Key takeaways: packages

- A package holds files plus metadata and dependencies; the package manager keeps a database of what is installed and which package owns which file.
- Repositories are servers with an index; the manager works from a local copy, so you refresh it before upgrading.
- apt `update` refreshes, `upgrade` installs upgrades without removing anything, and `full-upgrade` may remove packages; pacman refreshes and upgrades with `-Syu`.
- Removal behaves differently in each tool: purge, dependents, `.pacsave`.
- Signatures prove a package comes from a trusted key; never disable the check to force an install.
- Knowing what is installed, in which version and from which source is a basic security skill.

```quiz
On Debian or Ubuntu, which command only downloads fresh package information without installing anything?
- [ ] `apt upgrade`
- [x] `apt update`
- [ ] `apt full-upgrade`
> `update` downloads package information from the configured sources. `upgrade` and `full-upgrade` use it to install new versions.
```

```quiz
What is the difference between `apt upgrade` and `apt full-upgrade`?
- [ ] `full-upgrade` only downloads, `upgrade` installs
- [x] `upgrade` never removes installed packages (it skips an upgrade that would need that), while `full-upgrade` may remove packages to upgrade the whole system
- [ ] There is no difference; they are aliases
> `upgrade` installs new versions and new dependencies but never removes a package. `full-upgrade` may remove packages when that is needed.
```

```quiz
Which pacman command finds the installed package that owns the file /usr/bin/ls?
- [ ] `pacman -Ss /usr/bin/ls`
- [x] `pacman -Qo /usr/bin/ls`
- [ ] `pacman -Rs /usr/bin/ls`
> `-Q` queries installed packages, and `-o` finds the package that owns a file. `-Ss` searches the repositories and `-Rs` removes packages.
```

```quiz
A package install fails with a signature error. What is the right reaction?
- [ ] Disable signature checking and try again
- [x] Treat it as a warning that the package or its key is not trusted, and find out why before installing
- [ ] Reinstall the package manager
> The check exists to stop untrusted packages, which run with administrator privileges when installed. Turning it off removes the protection.
```

```flashcard
What do the pacman operations -S, -R and -Q do?
---
`-S` installs from the repositories (with dependencies), `-R` removes packages, and `-Q` queries the installed packages.
```

```flashcard
Why do scripts use `apt-get` rather than `apt`?
---
The apt manual says `apt` is meant for end users and may change behavior between versions, while `apt-get` and `apt-cache` keep backward compatibility as far as possible.
```

```explain
In your own words: why use a package manager instead of downloading a program and copying it into /usr/bin by hand?
---
The package manager resolves and installs the dependencies, keeps a database of which files belong to which package so the software can be upgraded or removed cleanly, and checks signatures so I know the package comes from a publisher my system trusts. A hand-copied program has none of that: I would have to track its dependencies, its updates and its trustworthiness myself.
```

```resources
- title: pacman(8), the Arch package manager
  url: https://man.archlinux.org/man/pacman.8.en
  source: manpage
  kind: reference
  why: Every operation (-S, -R, -Q, -U, -D, -F) and the options used in this chapter, from the tool's own manual.
  checked: 2026-12-14
- title: pacman.conf(5), pacman configuration
  url: https://man.archlinux.org/man/core/pacman/pacman.conf.5.en
  source: manpage
  kind: reference
  why: How repositories and the SigLevel signature setting are written; read it once to see what a repository section looks like.
  checked: 2026-12-14
- title: apt(8) in Debian bookworm
  url: https://manpages.debian.org/bookworm/apt/apt.8.en.html
  source: manpage
  kind: reference
  why: The exact meaning of update, upgrade, full-upgrade, remove, purge and autoremove, and the note about using apt-get in scripts.
  checked: 2026-12-14
- title: dnf(8)
  url: https://man7.org/linux/man-pages/man8/dnf.8.html
  source: manpage
  kind: reference
  why: The dnf commands used in the table. This page describes DNF 4; newer Fedora releases ship a newer dnf, so check the manual on your system.
  checked: 2026-12-14
- title: Gentoo Linux
  url: https://en.wikipedia.org/wiki/Gentoo_Linux
  source: wikipedia
  kind: reference
  why: What a source-based distribution is: Portage, local compilation, USE flags, the binary packages added in 2023 and the choice of init system.
  checked: 2026-12-15
- title: Linux From Scratch
  url: https://linuxfromscratch.org/lfs/
  source: other
  kind: tutorial
  why: A book that builds a customized Linux system entirely from source, to learn how it works internally and to audit it. A long project; skim the table of contents first.
  checked: 2026-12-15
- title: About Alpine Linux
  url: https://alpinelinux.org/about
  source: other
  kind: reference
  why: The project's own summary: musl libc, BusyBox, the apk package manager, OpenRC, and its size and hardening claims. A short read.
  checked: 2026-12-16
- title: NixOS Manual
  url: https://nixos.org/manual/nixos/stable/
  source: other
  kind: reference
  why: How to install, use and extend NixOS, built on the Nix package manager. Skim the guides on configuration syntax and declarative package management.
  checked: 2026-12-16
- title: Reproducible builds
  url: https://en.wikipedia.org/wiki/Reproducible_builds
  source: wikipedia
  kind: detour
  why: How building the same source into byte-identical binaries lets you check that a package matches its source, and which distributions, Debian and Arch among them, worked on it.
  checked: 2026-12-14
```
