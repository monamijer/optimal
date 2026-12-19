# Dotfiles, XDG and Git: a configuration you can replay

> Objectives: say what dotfiles are and where the XDG Base Directory specification says user files belong; classify a program as supported, partial or hardcoded and apply the workaround the wiki gives; track configuration with a bare Git repository and replay it on a clean home directory; and handle machine-specific differences and secrets.
>
> Snapshot: written against the ArchWiki dotfiles page (last edited 20 August 2026), the XDG Base Directory page (6 December 2026) and the XDG specification itself (version 0.8, published 8 May 2021), as read on the dates listed in the resources. The Git steps were run with Git 2.43.0 in throwaway home directories. The wiki marks its support tables as out of date and in need of expansion, so treat per-program rows as hints; the live pages always win.

Chapter 12 ended with a desktop you configured. All of that configuration is files in your home directory, and a reinstall, a broken upgrade or a second machine means doing it again unless you can replay it. This chapter is about where those files should live, which programs ignore the rule, and how to keep them under version control so that restoring a setup is a few commands.

## What a dotfile is

The wiki's description: user-specific application configuration is traditionally stored in **dotfiles**, files whose names start with a dot. `ls` hides them and `ls -A` shows them (the fundamentals course covered hidden files). Every program chose its own name: `~/.bashrc`, `~/.tmux.conf`, `~/.xinitrc`, and your home directory fills up with them.

The hiding is an accident of history, not a design: see the detour in the resources. The clutter is the problem the next section addresses.

## The XDG Base Directory specification

The wiki's page says it summarises the specification, whose version 0.8 is the one linked in the resources, and tells you to read the full text. It defines where a program should put what it writes for a user:

| Variable | What goes there | Default | The system-wide analogue |
| --- | --- | --- | --- |
| `XDG_CONFIG_HOME` | user-specific configuration | `$HOME/.config` | `/etc` |
| `XDG_DATA_HOME` | user-specific data files | `$HOME/.local/share` | `/usr/share` |
| `XDG_STATE_HOME` | state that should persist across restarts, such as history or open files | `$HOME/.local/state` | `/var/lib` |
| `XDG_CACHE_HOME` | non-essential cached data | `$HOME/.cache` | `/var/cache` |
| `XDG_RUNTIME_DIR` | sockets, pipes and other files that last for one login | no default; `pam_systemd` sets `/run/user/$UID` | none |

The rules worth remembering, from the specification:

- If a variable is unset or empty, a program uses the default. The paths must be absolute; a relative path is invalid and must be ignored.
- If a program has to create one of these directories, it should use mode `0700`.
- The runtime directory belongs to you, is accessible only to you (mode `0700`), is tied to your login session and may be a memory-backed filesystem, so it is not for large files.
- Two lists, `XDG_DATA_DIRS` (default `/usr/local/share/:/usr/share/`) and `XDG_CONFIG_DIRS` (default `/etc/xdg`), work like `PATH`: colon-separated, first one most important, and your own home directory outranks all of them.

The wiki adds that only `XDG_RUNTIME_DIR` is set by default, through `pam_systemd(8)`, and that you define the others yourself if you want them to exist as variables (its Environment variables page covers where; it was not read for this chapter). Because unset means "use the default", scripts should not assume the variable is set. The idiom that handles both:

```text
$ echo "${XDG_CONFIG_HOME:-$HOME/.config}"
/root/.config
```

(That output is from the throwaway test environment, where the variable was unset and the user was root.)

Why four directories instead of one? The split tells you what to do with each kind of file. Our rule of thumb, not the wiki's: **track configuration, back up data, ignore cache**, and treat state as history you may want to keep but never edit by hand. A program that follows the rule makes that easy; one that does not scatters all four kinds into dotfiles.

## Who follows it: supported, partial, hardcoded

The specification dates from 2003 (the wiki's words). The wiki keeps a catalogue, with three groups:

- **Supported**: the program reads the XDG paths by itself.
- **Partial**: it can be made to, with an environment variable, a flag or an alias.
- **Hardcoded**: no workaround exists that avoids patching the source, evaluating code in a variable or compile-time options. The wiki's rule for what counts as a workaround is deliberate: configuration should stay portable between systems.

A few rows, at the time of writing:

| Program | Status | What the wiki says |
| --- | --- | --- |
| Git | Supported | `XDG_CONFIG_HOME/git/config`, `ignore`, `attributes`, `credentials` |
| tmux | Supported | `~/.config/tmux/tmux.conf` since 3.1; the `XDG_CONFIG_HOME` form since 3.2 |
| sway | Supported | `XDG_CONFIG_HOME/sway/config` |
| nano, htop | Supported | under `XDG_CONFIG_HOME/nano` and `XDG_CONFIG_HOME/htop/htoprc` |
| zsh | Partial | `ZDOTDIR=$XDG_CONFIG_HOME/zsh`; the file that sets it has to stay in the default place unless the wider system sets it first |
| GnuPG, Docker, wget, readline, xinit | Partial | `GNUPGHOME`, `DOCKER_CONFIG`, `WGETRC`, `INPUTRC`, `XINITRC` and `XSERVERRC` |
| Bash | Hardcoded | `~/.bashrc` and friends stay; the wiki's tip is to move only the history, with `HISTFILE="$XDG_STATE_HOME"/bash/history` |

Three lessons from reading the whole catalogue:

1. **The legacy path may win.** Several supported programs keep using the old location if it exists. The wiki notes it for Emacs (legacy paths take precedence and Emacs never creates the XDG directory), for Firefox (the old `~/.mozilla/firefox` is used if present) and for others. Migrating means moving the old file away, not only creating the new one.
2. **Workarounds need the variable set before the program starts.** The zsh row is the bootstrapping paradox in miniature: the variable that relocates zsh's files has to be set in a file zsh finds without it.
3. **Some will never move.** The hardcoded group includes entries marked "will not fix". Pick your battles: move what is easy, track what exists.

To find offenders, the wiki names `xdg-ninja` (AUR), which detects unwanted files in your home that could be moved, and `boxxy`, which wraps a program and redirects what it writes. Both are packages from outside the official repositories in the wiki's list, so chapter 8 applies before you install them.

One idiom, tested, for the Bash history tip: the wiki's form needs `XDG_STATE_HOME` to be set, and the default-aware form does not.

```text
d="${XDG_STATE_HOME:-$HOME/.local/state}/bash"
mkdir -p "$d"
HISTFILE="$d/history"
```

## Tracking configuration with Git

The wiki calls it common practice to track dotfiles with a version control system, to see changes and to synchronise hosts. It lists two families of approach: tracking the files **directly** in the home directory, or keeping them in a subdirectory and **symlinking, copying or generating** them with a script or a dedicated tool. We start with the direct approach, which needs only Git and no symlinks.

### Method 1: a repository in your home, ignoring everything

Run `git init` in `~` and put a single `*` in `.gitignore`, then add files by force. The wiki names two drawbacks and the second is easy to confirm: after `echo x > newfile`, `git status -s` printed nothing, so you can no longer see which files are untracked. The first drawback is that a repository in your home confuses you about which one you are in whenever you forget to initialise one in a project.

### Method 2: a bare repository and an alias

The wiki's alternative, which it says was popularised on Hacker News, takes three commands:

```text
$ git init --bare ~/.dotfiles
$ alias dotfiles='/usr/bin/git --git-dir="$HOME/.dotfiles/" --work-tree="$HOME"'
$ dotfiles config status.showUntrackedFiles no
```

Read it piece by piece. A **bare** repository holds only history, with no checked-out files. `--git-dir` says where the history is and `--work-tree` says where the files live, so the alias makes Git treat your home as the working tree of a repository stored elsewhere. The last line stops `dotfiles status` from listing everything else in `~`. From then on, `dotfiles add`, `dotfiles commit`, `dotfiles log` and `dotfiles push` behave as usual, and plain `git` in your other projects is not affected. An alias typed in a terminal lasts only for that shell; put the line in `~/.bashrc` (and track `~/.bashrc` itself) so it survives.

On a new system, the wiki's replay is four commands:

```text
$ git clone --bare <git-repo-url> $HOME/.dotfiles
$ alias dotfiles='/usr/bin/git --git-dir="$HOME/.dotfiles/" --work-tree="$HOME"'
$ dotfiles checkout
$ dotfiles config --local status.showUntrackedFiles no
```

It will usually stop at the third, because a fresh account already has a stock `.bashrc`. Real output from the test (Git 2.43.0; the wiki's wording differs slightly, as the text of Git's messages changes between versions):

```text
error: The following untracked working tree files would be overwritten by checkout:
	.bashrc
Please move or remove them before you switch branches.
Aborting
```

You have two ways out. `dotfiles checkout -f` overwrites the existing files, which is the destructive one. The wiki's safer approach is a short script that moves every conflicting file into `.dotfiles-backup/` first, and then checks out. In the test, the script moved the stock `.bashrc` aside and the next `checkout` succeeded, leaving the tracked content in place.

Without a remote at all, the wiki shows that a **bundle** carries the history in one file: `dotfiles bundle create --progress dotfiles.bundle --all` on the source machine and `git clone --bare dotfiles.bundle $HOME/.dotfiles` on the target. The test cloned from a bundle and listed the tracked files correctly.

### Two things to watch: permissions and secrets

- **Permissions.** The wiki notes that Git does not store file permissions. In the test, a tracked file with mode `600` came back as `644` after the replay, the same as the other tracked file. (General knowledge, not from the page: Git records only whether a file is executable.) A file that must be private has to be fixed with `chmod` after checkout, or not tracked at all.
- **Secrets.** A tracked file is a copy in history for good: deleting it later does not remove it from earlier commits. The wiki's tip points to its Git page for filtering confidential information, which was not read for this chapter. Our rule: keep the repository **private** until you have listed every tracked file with `dotfiles ls-files` and read each one.

One detail connects to the table above: Git itself reads `XDG_CONFIG_HOME/git/config`. In the test, when only `~/.config/git/config` existed and there was no `~/.gitconfig`, `git config --global` edited the XDG file, so your Git settings can live in the tracked configuration tree like any other.

## Host-specific configuration

Laptop and desktop rarely want identical files. The wiki gives two answers before suggesting a tool:

- **Branches.** Keep a `master` branch for everything shared, and a branch per machine; commit host-specific changes on the machine branch, and rebase each machine branch on the master whenever shared configuration changes.
- **Conditions inside the file.** For shell configuration, test the machine name. This is the wiki's example, which printed `other` on a machine not named `archlaptop`:

```text
if [[ "$(hostname)" == "archlaptop" ]]; then
    # laptop specific commands here
else
    # desktop or server machine commands
fi
```

The wiki says the same idea works for `.Xresources`. If rebasing is too awkward, it lists tools that group files into profiles or process them as templates. A selection, at the time of writing, with where each comes from:

| Tool | In the repositories? | Grouping | Processing |
| --- | --- | --- | --- |
| GNU Stow | official (`stow`) | directory-based | none |
| chezmoi | official | directory-based | Go templates |
| yadm | official | by class, OS, distribution, host name or user | built-in templates, Jinja2 or ESH, optional |
| vcsh | official | one repository per group | none |
| dotbot | AUR | a configuration file | none |

Several of these wrap Git for people who would rather not touch it (the wiki's "tools wrapping Git" list). Our advice: start with the bare repository, since it needs nothing installed, and move to a tool only when host differences start to hurt.

The wiki also keeps a table of dotfile repositories published by Arch users, with their shell, window manager, editor and terminal. It is the best place to see how other people configure sway, i3, tmux or Neovim. It also warns that none of it is verified by Arch staff. Treat it as chapter 8 treats the AUR: read before you run, because a shell configuration executes every time a shell starts.

## Practice: track, replay and restore a home

Do this in the VM, after a **snapshot**. The Git steps below were run in throwaway home directories; the Arch-specific parts (your real home, the history move) were not.

```text
Setup:    cd ~
          echo 'alias ll="ls -l"' >> ~/.bashrc
          mkdir -p ~/.config/demo && echo 'greeting = hello' > ~/.config/demo/demo.conf
Track:    git init --bare ~/.dotfiles
          alias dotfiles='/usr/bin/git --git-dir="$HOME/.dotfiles/" --work-tree="$HOME"'
          dotfiles config status.showUntrackedFiles no
          dotfiles add .bashrc .config/demo/demo.conf
          dotfiles commit -m "first"
          dotfiles ls-files
Replay:   mkdir /tmp/newhome && echo stock > /tmp/newhome/.bashrc
          git clone --bare ~/.dotfiles /tmp/newhome/.dotfiles
          alias newdot='/usr/bin/git --git-dir=/tmp/newhome/.dotfiles --work-tree=/tmp/newhome'
          newdot checkout                     (expect the error above)
          mkdir /tmp/newhome/backup && mv /tmp/newhome/.bashrc /tmp/newhome/backup/
          newdot checkout && cat /tmp/newhome/.bashrc
Mode:     chmod 600 on a tracked file, commit it, replay, then run stat -c '%a %n' on both copies
XDG:      echo "${XDG_CONFIG_HOME:-$HOME/.config}"
          ls -A ~ | head -30                  (classify each against the wiki's three groups)
          move the Bash history as in the idiom above
Restore:  edit ~/.bashrc, run dotfiles diff, then dotfiles checkout -- .bashrc
```

Write down: the output of `dotfiles ls-files`; the exact text of the checkout error on your Git version; the mode before and after the replay; and, for your own home, which dotfiles fall into which group. Expected from the test: the error names `.bashrc`, the backup route lets the second checkout succeed, mode `600` comes back as `644`, and `dotfiles checkout -- .bashrc` puts the committed version back.

If something fails, restore the snapshot. Common mistakes: forgetting `status.showUntrackedFiles no`, so `dotfiles status` floods with every file in the home; using `checkout -f` on real configuration; running `dotfiles add .` (which adds everything below your home, including secrets and caches); an alias that exists in one shell and not the next; and pushing to a public remote before reading every tracked file.

## In the field: replayable, auditable and easy to leak

- **System administration.** A configuration you can replay is a machine you can rebuild, and Git history is a record of who changed what and when, with the previous working version one `checkout` away. That is exactly the rescue for chapter 12's deliberate break. (Putting server configuration under version control follows the same idea; it is general practice, not something these pages cover.)
- **Security engineering.** The repository is the risk: configuration files hold tokens and credentials, and the wiki's own catalogue lists Git's credentials file and GnuPG's home directory among the places programs write. A private remote, a read-through of `dotfiles ls-files` and an ignore list for secrets are the controls. The other half is trust: someone else's dotfiles are code that runs as you.
- **Forensics.** Where a program keeps its files tells you where to look. If Bash history was moved, as the wiki suggests, it is under `XDG_STATE_HOME/bash/history` and no longer in `~/.bash_history`, so check both, and check the legacy path of a supported program too, since it may be the one in use. `git log` on a tracked file is a timeline of changes to it.
- **Penetration testing.** A home directory is a map of what a user runs and what it connects to. Listing it and reading what is in plain text teaches you what an attacker could read, and what you should never leave there. Practise only on your own VM.

On your own VM, read-only, add to `machine-card.txt`: the number of dotfiles in your home (`ls -A ~ | grep -c '^\.'`), the ones the wiki's tables mark as hardcoded, where your Bash history is written (`echo "$HISTFILE"`), and the result of `dotfiles ls-files | grep -i -e cred -e token -e secret -e key`. That last command only matches **file names**, not contents; it is a first look, not a scan. Change nothing, and examine only systems you own or have written permission to examine.

## Key takeaways: dotfiles, XDG and Git

- Dotfiles are per-user configuration whose names start with a dot; `ls -A` shows them.
- The XDG specification separates configuration, data, state, cache and runtime files, with defaults in `~/.config`, `~/.local/share`, `~/.local/state` and `~/.cache`. Unset means the default, and paths must be absolute.
- Programs are supported, partial or hardcoded. Legacy paths may win over the new ones, workaround variables must be set before the program starts, and some will never move.
- A bare repository plus an alias tracks your home without symlinks; `status.showUntrackedFiles no` keeps its status readable; a bundle replays it with no remote.
- Replay stops when stock files are in the way: move them to a backup before `checkout`, and avoid `checkout -f` on real configuration.
- Git does not carry permissions, and committed secrets stay in history. Keep the repository private until you have read every tracked file.
- Host differences are handled with branches, conditions in the files, or a tool; start without a tool.

```quiz
Which variable holds user-specific configuration files, and what is its default?
- [ ] XDG_DATA_HOME, defaulting to $HOME/.local/share
- [x] XDG_CONFIG_HOME, defaulting to $HOME/.config
- [ ] XDG_CACHE_HOME, defaulting to $HOME/.cache
> The specification names XDG_CONFIG_HOME for configuration, with $HOME/.config as the default when the variable is unset or empty. Data, state and cache have their own variables.
```

```quiz
A program writes its command history. In which XDG directory does the specification say state such as history belongs?
- [ ] XDG_CACHE_HOME, because history can be rebuilt
- [ ] XDG_RUNTIME_DIR, because it is created at login
- [x] XDG_STATE_HOME, which is for state that persists across restarts, such as history
> The specification gives history and open files as examples of state, with $HOME/.local/state as the default. The wiki's tip for Bash uses HISTFILE under XDG_STATE_HOME.
```

```quiz
What does `dotfiles config status.showUntrackedFiles no` do in the bare-repository method?
- [ ] It stops Git from tracking files that are not already listed
- [x] It stops dotfiles status from listing every untracked file in the home directory
- [ ] It makes Git ignore the permissions of tracked files
> The work tree is your whole home, so without that setting the status would list everything that is not tracked. Hiding untracked files keeps the status readable; you still add files explicitly.
```

```quiz
On a new machine, dotfiles checkout stops with "untracked working tree files would be overwritten". What is the safer way out?
- [ ] Run dotfiles checkout -f to overwrite the stock files
- [x] Move the conflicting files into a backup directory, then run the checkout again
- [ ] Delete the .dotfiles directory and clone again
> The checkout -f option overwrites the existing files for good. The wiki's safer approach moves each conflicting file into a backup directory first, which the test reproduced.
```

```flashcard
Name the four everyday XDG variables and their defaults.
---
XDG_CONFIG_HOME, $HOME/.config; XDG_DATA_HOME, $HOME/.local/share; XDG_STATE_HOME, $HOME/.local/state; XDG_CACHE_HOME, $HOME/.cache. A fifth, XDG_RUNTIME_DIR, has no default and is set per login to /run/user/$UID.
```

```flashcard
Why can a replayed dotfiles repository come back with the wrong file modes, and what do you do about it?
---
Git does not store file permissions (it records only whether a file is executable), so a file that was mode 600 comes back with the default mode, for example 644. Fix it with chmod after checkout, or do not track files that must stay private.
```

```explain
In your own words: why do we track configuration but not cache, and what could go wrong if you commit your whole ~/.config directory to a public repository?
---
Configuration is what I chose and cannot rebuild automatically, while cache is disposable and recreated by the program, so tracking it only adds noise and size. A whole config directory may include tokens, credentials or keys that programs store there, and once committed they stay in history even after I delete the file. I would review every tracked file, keep the repository private until then, and add secrets to an ignore list.
```

```resources
- title: dotfiles, ArchWiki
  url: https://wiki.archlinux.org/title/Dotfiles
  source: archwiki
  kind: reference
  why: The bare-repository and alias method with its replay and backup commands, bundles, host-specific configuration, a table of tools with their packages, and a list of dotfile repositories from Arch users. The tables change; the page wins.
  checked: 2026-12-19
- title: XDG Base Directory, ArchWiki
  url: https://wiki.archlinux.org/title/XDG_Base_Directory
  source: archwiki
  kind: reference
  why: A summary of the specification and a long catalogue of programs sorted into supported, partial and hardcoded, with workarounds. It carries its own notices that parts are out of date; use it to look up one program at a time.
  checked: 2026-12-19
- title: XDG Base Directory Specification
  url: https://specifications.freedesktop.org/basedir/latest/
  source: other
  kind: reference
  why: The specification itself: the directory variables and their defaults, the rules on absolute paths and directory modes, the runtime directory and the search order of the system lists. Short enough to read whole.
  checked: 2026-12-19
- title: A question about ls(1), TUHS mailing list
  url: https://www.tuhs.org/pipermail/tuhs/2019-April/017765.html
  source: other
  kind: detour
  why: Optional. Unix historians discuss why early versions of ls hid every name starting with a dot, and the reply that it was most likely a programming error, left unnoticed because so few dotfiles existed. It explains where a whole convention came from.
  checked: 2026-12-18
```
