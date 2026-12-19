# The terminal toolkit: a shell, a multiplexer and an editor

> Objectives: say which startup files a shell reads and why the order matters; keep programs running after a terminal closes with tmux; configure Neovim in the XDG location and explain what its configuration runs
>
> Snapshot: written against the ArchWiki Zsh page (last edited 23 July 2026), tmux page (20 August 2026) and Neovim page (22 August 2026), all read on 19 December 2026. The Bash page was not read, so the Bash behaviour below comes from running Bash and from bash(1). The commands were run with zsh 5.9, tmux 3.4 and Neovim 0.9.5, outside Arch; the Neovim page describes version 0.12, so what is newer than 0.9.5 (the built-in plugin manager, for one) was not run. The live pages win.

By chapter 12 you have a desktop; by chapter 13 you can replay its configuration. Most of an Arch user's day, though, happens in a terminal, and three programs shape it: the **shell** that reads what you type, a **multiplexer** that keeps your work alive, and an **editor** that changes your files. All three are configured by plain text files, which is why they belong in the repository you built last chapter.

This chapter teaches the ideas that outlast any one setup: when each file is read, what survives what, and what a configuration is allowed to run. It does not hand you a finished configuration. The wiki pages carry long, changing lists of tips and plugins, and they are the place to browse for those.

## Three programs, three configuration files

A terminal emulator is only a window. Inside it runs a shell, which starts programs. tmux sits between the two: the emulator talks to tmux, and tmux talks to your shell. Neovim is simply one more program the shell starts.

| Program | Reads, by default | Moves to XDG how |
| --- | --- | --- |
| Zsh | `~/.zshenv`, `~/.zprofile`, `~/.zshrc`, `~/.zlogin` | set `ZDOTDIR` (the files then live in that directory) |
| tmux | `~/.tmux.conf` and `~/.config/tmux/tmux.conf` | use the second path |
| Neovim | `~/.config/nvim/init.lua` or `init.vim` | already there |

That table is the chapter 13 lesson applied: of the three, only Neovim started in the XDG location, tmux accepts both, and Zsh needs a workaround variable that must be set before Zsh looks for its files. The rest of the chapter explains each row.

## Choosing a shell

There is no best shell. Bash is what you have after the base install, Zsh is what the monthly installation image uses by default (the wiki says so), and the wiki's Fish page, linked from the Zsh page, is a third option with highlighting and suggestions built in. Choose by what you will do in it.

Two rules make the choice cheap to change. First, write scripts for a specific interpreter on a `#!` line, so your interactive shell does not matter to them; the fundamentals course covered scripts. Second, remember what the Zsh page says: Zsh is not POSIX `sh` by default, only after `emulate sh`, so a habit that works in one shell may not work in another.

Changing your login shell is a step with its own wiki page, "Command-line shell#Changing your default shell", linked from the Zsh page; read that page rather than a copy here, because a mistake in this step can lock you out of a login.

## Which startup files run, and when

A shell has two independent properties. A **login shell** is the first shell of a session, such as the one you get at the console or over SSH. An **interactive shell** is one that reads commands from you at a prompt. A shell can be either, both or neither, and which files it reads depends on the combination.

Bash, tested with a throwaway home directory:

- A login shell reads `~/.bash_profile`; if that does not exist it falls back to `~/.profile`. With both present, only `~/.bash_profile` ran.
- An interactive shell that is not a login shell reads `~/.bashrc`.
- A common arrangement, not tested here, is for `~/.bash_profile` to source `~/.bashrc`, so that a login shell gets both.

Zsh, per the wiki and confirmed by running it with an `echo` in each file:

| Command | Files read, in order |
| --- | --- |
| `zsh -c true` (neither login nor interactive) | `.zshenv` |
| `zsh -l -c true` (login) | `.zshenv`, `.zprofile`, `.zlogin` |
| `zsh -i -c true` (interactive) | `.zshenv`, `.zshrc` |
| `zsh -l -i -c true` (both) | `.zshenv`, `.zprofile`, `.zshrc`, `.zlogin` |

The wiki's advice follows from that order:

- `.zshenv` is read by every Zsh, including a script's, so it must print nothing and assume no terminal. It is the place for environment variables, and for `ZDOTDIR`.
- `.zprofile` is for login-time commands and session-wide variables, and it is where the wiki says to autostart a graphical session.
- `.zshrc` is for the interactive setup: prompt, completion, key bindings, history.
- `.zlogin` runs at the end of login. The wiki says not to start a graphical session from it, because by then the session may hold settings meant only for an interactive shell.

One Arch-specific warning, in the wiki's own box: `/etc/zsh/zprofile` ships with a single line that sources `/etc/profile`, and removing it breaks scripts that other packages install under `/etc/profile.d/`. System files are not yours to tidy.

### The ZDOTDIR trap

To keep Zsh's files out of the home directory, the wiki says to set `ZDOTDIR`. The question is where. Tested: with `export ZDOTDIR=$HOME/.config/zsh` in `~/.zshenv`, Zsh then read `$ZDOTDIR/.zshrc`, but it did **not** read `$ZDOTDIR/.zshenv`, because `~/.zshenv` had already run. So `ZDOTDIR` must be set in a file Zsh reads before it knows the directory: `~/.zshenv`, or the system `/etc/zsh/zshenv`. That one file stays in your home, and everything else moves.

## Zsh: what the wiki sets up

The Zsh page is mostly a list of options, and the sensible way to read it is by theme rather than top to bottom.

**History.** Tested defaults: `HISTSIZE` is 30 and `HISTFILE` is empty, so history is short, per terminal, and lost at exit, exactly as the wiki says. To keep it you set three things, and one more fact surprised the test: with only `HISTFILE` and `HISTSIZE` set, nothing was written. Adding `SAVEHIST` made it save. Zsh also did not create the directory for the history file, so the directory must exist before the first session ends.

The wiki mentions an option that makes the history skip commands that start with a space. The page's text names it `HIST_IGNORE`, which Zsh 5.9 rejected (`no such option`). The option that exists, and that worked, is `HIST_IGNORE_SPACE`; with it, a command typed with a leading space was not saved. Check an option name in zshoptions(1) before you rely on it, and when a wiki page and the program disagree, the program is right.

**The `PATH` array.** Zsh ties `PATH` to an array named `path`. With `typeset -U path PATH`, duplicates are removed: a test that added `/usr/bin` twice left it once. The wiki's example puts `~/.local/bin` first in `~/.zshenv`.

**Completion and key bindings.** Completion is the feature the wiki calls the most compelling: `autoload -Uz compinit` and `compinit` turn it on. Zsh does not use readline, so `~/.inputrc` has no effect; it has its own line editor with an Emacs mode and a vi mode. Which one you get depends on whether `VISUAL` or `EDITOR` contains `vi`, unless you set it with `bindkey -e` or `bindkey -v`.

**A warning that belongs here.** The wiki shows a setting that lets completion scripts run commands with `sudo`, and warns not to enable it if you use untrusted completion scripts. Completion code is code.

**Frameworks and plugins.** The wiki lists frameworks and plugin managers and says plainly that frameworks add abstraction and can introduce undefined behaviour; if the shell breaks, the first debugging step is to go back to plain Zsh. Several of the listed managers carry an `ABANDONED` label on the page. For syntax highlighting and suggestions it names two packages, and the order of the `source` lines matters: highlighting last. The Arch tie-in worth knowing is the "command not found" handler, which uses `pacman -F` to say which package ships a missing command; its file database is separate and needs `pacman -Fy` first.

## tmux: sessions that outlive the terminal

tmux has a **server**, **clients**, and a hierarchy of **sessions**, **windows** and **panes**. The one idea to keep is that the server owns your programs. A client is only a view.

Tested: a session started with a long-running command in it had the tmux server as the parent process of that command; after the attached client was killed, `tmux ls` still listed the session. That is why a dropped SSH connection or a closed terminal does not stop your work. The official getting-started guide, in the resources, explains the server, the clients, and attaching and detaching in its first sections.

**Keys.** Commands begin with the prefix, `Ctrl+b` by default, then a key. Listed from tmux 3.4: `c` creates a window, `d` detaches, `[` enters copy mode, `%` splits into side-by-side panes and `"` splits into stacked ones. The wiki also lists `n` and `p` for the next and previous window, `w` for a window list and `q` to number the panes.

**Changing the prefix.** The wiki's three lines (`unbind C-b`, `set -g prefix C-a`, `bind C-a send-prefix`) worked: `show -g prefix` then printed `C-a`. `Ctrl+a` moves to the start of the line in Bash and in Zsh's Emacs mode, which is what `send-prefix` is for: pressing the prefix twice sends the key to the program.

**Where the configuration is read.** The wiki says tmux looks at `$XDG_CONFIG_HOME/tmux/tmux.conf` and `~/.config/tmux/tmux.conf` as of 3.2. On 3.4 it read both that file and `~/.tmux.conf`, one after the other. With the same option in both, the XDG file won. Keep one file, or you will chase a setting that something else overrides. Two more tested facts: a running server does not notice edits to the file until you run `tmux source-file path`, and `tmux -f file` reads a different file.

**The login-shell surprise.** The wiki says tmux starts a login shell by default, so `~/.profile` runs again in every new pane. Tested: in a default pane `$0` was `-bash`, the leading dash that marks a login shell; with `set -g default-command "${SHELL}"` it was the plain path. Inside any pane the variable `TMUX` is set, which is the usual way a startup file avoids starting tmux inside tmux.

**Copy mode and the clipboard.** Copy mode uses Emacs keys unless `VISUAL` or `EDITOR` contains `vi`, as the wiki says; tested with `EDITOR=vim`, `mode-keys` became `vi`. Copying to the system clipboard is where chapters 10 and 11 return: the wiki gives one set of snippets that use `xsel` or `xclip` on Xorg and another that use `wl-clipboard` on Wayland, because the clipboard belongs to the display server. Those snippets were not run here.

**Colours.** The wiki's guidance is to set `default-terminal` to `tmux-256color` and to tell tmux your terminal supports 24-bit colour with `terminal-features`, naming your terminal's `$TERM`. Not tested here, since there was no graphical terminal.

**Starting at boot.** The wiki offers several systemd units, including a user unit and a socket-activated pair. They are worth reading once you are comfortable with systemd unit files; the detail that matters for security is in the field section below.

## Neovim: modal editing and its configuration

Neovim is a fork of Vim, and the wiki's summary is its purpose: a cleaner code base, easier APIs and plugins. Its idea, inherited from vi, is **modes**: in normal mode keys are commands, in insert mode they type text, and you move between them with `i` and `Esc`. The commands to survive a first session are `i` to insert, `Esc` to leave, `:wq` to save and quit and `:q!` to quit without saving. `:Tutor` exists in Neovim 0.9.5 and is the way to learn the rest; the detour explains why the movement keys are `h`, `j`, `k` and `l`.

**Where the configuration goes.** The wiki says Neovim stores its files in the XDG locations and reads `init.lua` or `init.vim` from `$XDG_CONFIG_HOME/nvim/`, only one of them. Tested on 0.9.5:

- With no `XDG_CONFIG_HOME` the configuration directory was `~/.config/nvim`; setting `XDG_CONFIG_HOME` moved it.
- With both `init.lua` and `init.vim` present, Neovim printed `E5422: Conflicting configs` and used `init.lua`. Keep one.
- Copying a `~/.vimrc` to `init.vim`, or symlinking it as the wiki shows, applied its settings (`set number` was in effect).
- `NVIM_APPNAME=foo` switched the configuration directory to `~/.config/foo` and the data directory to `~/.local/share/foo`. That is the wiki's method for several isolated configurations side by side.

**Plugins and the new built-in manager.** The wiki says plugins installed as packages are found automatically, and that the common way to add others is a plugin manager such as lazy.nvim, which works only in Neovim, or vim-plug, which works in both. It adds that Neovim 0.12 introduced `vim.pack`, a built-in manager it calls experimental but stable enough for daily use. That is newer than the version tested here.

**Language support.** The wiki notes a built-in client for the Language Server Protocol, with the `nvim-lspconfig` plugin providing common configurations, and Tree-sitter for parsing source code, managed through `nvim-treesitter`. The listed fix after a system upgrade is to sync the plugins and update the parsers. Both are examples of the page's pattern: a core feature plus a plugin ecosystem that moves faster than the page.

**Clipboard, again.** The wiki says the system clipboard may need `xclip` on X11 or `wl-clipboard` on Wayland, because Neovim delegates it to external providers. It is the same dependency as tmux's, for the same reason.

**A configuration is code that runs as you.** The wiki's LazyVim section tells you to `git clone` a starter repository into your configuration directory and delete its `.git` folder. That is a fine way to start, and it is also running someone else's code every time you open an editor. Treat it as you treated the AUR in chapter 8: read what you adopt, and prefer a small configuration you understand over a large one you do not.

## Practice: three configurations, one repository

Do this in the VM, after a **snapshot**. Everything below was run in a throwaway home directory with the versions named in the snapshot line; the package installation, your own login shell and your real home were not.

Install the packages, then create the files one by one (paste each block as it is):

```text
sudo pacman -S zsh tmux neovim
```

```text
cat > ~/.zshenv << 'EOF'
export XDG_CONFIG_HOME="$HOME/.config"
export XDG_STATE_HOME="$HOME/.local/state"
export ZDOTDIR="$XDG_CONFIG_HOME/zsh"
EOF
mkdir -p ~/.config/zsh ~/.local/state/zsh
cat > ~/.config/zsh/.zshrc << 'EOF'
HISTFILE="$XDG_STATE_HOME/zsh/history"
HISTSIZE=5000
SAVEHIST=5000
setopt HIST_IGNORE_SPACE
autoload -Uz compinit && compinit -d "$XDG_STATE_HOME/zsh/zcompdump"
EOF
```

Run `zsh -i`, type a command, then a second command that starts with a space, then `exit`, and read `~/.local/state/zsh/history`.

```text
mkdir -p ~/.config/tmux
cat > ~/.config/tmux/tmux.conf << 'EOF'
unbind C-b
set -g prefix C-a
bind C-a send-prefix
set -g history-limit 10000
set -g default-command "${SHELL}"
bind r source-file ~/.config/tmux/tmux.conf \; display "reloaded"
EOF
```

Start `tmux new -s lab`, run `sleep 600` in it, detach with `Ctrl+a` then `d`, close the terminal window, open a new one, and run `tmux ls` and `tmux attach -t lab`.

```text
mkdir -p ~/.config/nvim
printf 'vim.opt.number = true\nvim.opt.expandtab = true\n' > ~/.config/nvim/init.lua
nvim ~/.config/nvim/init.lua
```

Line numbers should show; leave with `:q`. Then track the four files with the alias from chapter 13:

```text
dotfiles add .zshenv .config/zsh/.zshrc .config/tmux/tmux.conf .config/nvim/init.lua
dotfiles commit -m "terminal toolkit"
dotfiles ls-files
```

Write down: the contents of the history file, and whether the line that began with a space is in it; whether your command was still running after you reattached; the output of `echo $0` in a tmux pane before and after `default-command`; and the four paths `dotfiles ls-files` lists. Expected from the test: the history file holds your commands but not the space-prefixed one, the session survives the closed window, and `ls-files` prints the four paths.

If something fails, restore the snapshot. Common mistakes: leaving out `SAVEHIST` and concluding Zsh cannot save history; forgetting that the history directory must exist; editing `tmux.conf` and expecting a running server to notice (it will not, until you press the prefix and `r`); and leaving both `init.lua` and `init.vim` in the Neovim directory.

## In the field: sessions, history and startup files

- **System administration.** A tmux session on a remote machine is what lets a long upgrade or a restore survive a dropped connection, which is the practical reason this tool exists. The cost is a process that keeps running with your privileges after you leave.
- **Security engineering.** A detached tmux session as `root` is a root shell waiting for anyone who can become that user. The tmux socket lives in a directory under `/tmp` that was mode `0700` in the test, with the socket itself mode `0660`, so the directory protects it from other users but not from the account that owns it. Shell history files are the other leak: commands often carry passwords or tokens as arguments, which is what the leading-space option and a history file kept out of a public repository are for. The bare repository from chapter 13 can leak exactly this.
- **Forensics.** The history file, wherever `HISTFILE` points, is a record of what a user typed, but only if the shell was configured to save it: with the Zsh defaults there is nothing on disk. A running tmux server shows up as a process and a socket, and its scrollback holds recent output in memory, up to `history-limit` lines per pane (2000 by default in the test). Check the legacy paths and the XDG ones.
- **Penetration testing.** Files that run at startup are where persistence hides: `.zshenv` ran for every Zsh in the test, including `zsh -c`, and `~/.bashrc`, `~/.config/tmux/tmux.conf` and `~/.config/nvim/init.lua` all run code as the user. Knowing exactly when each is read tells you where to look on a system you defend, and what you would be allowed to change on a lab VM you own. Practise only on your own VM.

On your own VM, read-only, add to `machine-card.txt`: your login shell (`echo $SHELL`), the path your shell history is written to, the versions from `tmux -V` and `nvim --version | head -1`, and the output of `ls -ld /tmp/tmux-$(id -u)` while a session is running.

## Key takeaways: shell, tmux and Neovim

- A shell is login, interactive, both or neither, and that decides which startup files it reads. Zsh always reads `.zshenv`, so it must stay silent; `ZDOTDIR` has to be set there.
- Zsh keeps no history by default: set `HISTFILE`, `HISTSIZE` and `SAVEHIST`, and create the directory. Check option names against the manual, because a wiki page can have a typo.
- The tmux server owns your programs; a closed terminal only removes a client. Detaching and attaching is the point of the tool.
- tmux 3.4 read both `~/.tmux.conf` and the XDG file, and the XDG file won. A running server does not see edits until `source-file`.
- tmux starts login shells by default; `default-command` changes that.
- Neovim reads `init.lua` or `init.vim` from `~/.config/nvim`, and complains if both exist. `NVIM_APPNAME` gives you isolated configurations.
- Startup files, tmux configuration and editor configuration all run as you. Read what you adopt, keep sessions you do not need closed, and keep history out of repositories.

```quiz
Which Zsh file is read by every instance, including a non-interactive `zsh -c`?
- [ ] .zshrc, because it holds the interactive setup
- [x] .zshenv, which is always read when it exists
- [ ] .zprofile, because every shell starts as a login shell
> The test printed only .zshenv for `zsh -c true`. The wiki says the same: it is always read, so it must not print output or assume a terminal.
```

```quiz
You close the terminal window attached to a tmux session that is running a long command. What happens to the command?
- [ ] It stops, because its parent process was the terminal
- [x] It keeps running, because the tmux server is its parent and only the client was closed
- [ ] It pauses until a terminal attaches again
> In the test the pane's process had the server as its parent, and killing the attached client left the session listed. This is the reason to use tmux over SSH.
```

```quiz
You set ZDOTDIR in ~/.zshenv, and later put a .zshenv inside the new directory. What happens to that second file?
- [ ] It is read first, because ZDOTDIR points to it
- [x] It is not read, because ~/.zshenv already ran before Zsh knew the directory
- [ ] It is read twice, once for each file
> The test read $ZDOTDIR/.zshrc but not $ZDOTDIR/.zshenv. Zsh looks for the first file in your home, so ZDOTDIR must be set in a file it already reads there, or in /etc/zsh/zshenv.
```

```quiz
Neovim finds both init.lua and init.vim in ~/.config/nvim. What did the test show?
- [ ] It merged the two files in alphabetical order
- [x] It reported E5422 Conflicting configs, and only one file should exist
- [ ] It ignored init.lua and loaded init.vim silently
> The wiki says only one of the two can be used. On Neovim 0.9.5 the editor printed the error and used init.lua, so keep one file.
```

```flashcard
Why do new tmux panes run your profile again, and how do you stop it?
---
By default tmux starts a login shell in each pane, so files such as ~/.profile are read every time (the test showed $0 as -bash). Setting default-command to "${SHELL}" starts a plain shell instead.
```

```flashcard
What must you set so Zsh keeps its history between sessions, and what else can go wrong?
---
Set HISTFILE, HISTSIZE and SAVEHIST (without SAVEHIST nothing was written in the test) and make sure the history directory exists, because Zsh does not create it. The defaults are HISTSIZE 30 and no HISTFILE, so history is lost at exit.
```

```explain
In your own words: why is a tmux session left running as root, or a Neovim configuration copied from a stranger's repository, a security decision and not only a convenience?
---
Both keep code or access alive with someone's privileges. A detached root session is a root shell that anyone who can become that user can attach to without a password, and a copied editor configuration runs the author's code as me every time I open a file. In both cases the safe habit is the same as with the AUR: only keep what I need, read what I adopt, and close what I am not using.
```

```resources
- title: Zsh, ArchWiki
  url: https://wiki.archlinux.org/title/Zsh
  source: archwiki
  kind: reference
  why: Startup file order with the Arch warning about /etc/zsh/zprofile, completion, key bindings, history, prompts, pacman rehash tips, and lists of frameworks and plugin managers. Check option names in zshoptions(1): the history section names HIST_IGNORE, which Zsh 5.9 rejected.
  checked: 2026-12-19
- title: tmux, ArchWiki
  url: https://wiki.archlinux.org/title/Tmux
  source: archwiki
  kind: reference
  why: Configuration location, the prefix key, copy mode, colours, clipboard integration for Xorg and Wayland, several systemd units for starting a server, and a long tips section. Some tips are old; the page's own troubleshooting lists options that have changed.
  checked: 2026-12-19
- title: Neovim, ArchWiki
  url: https://wiki.archlinux.org/title/Neovim
  source: archwiki
  kind: reference
  why: Packages and providers, the XDG configuration location, migrating from Vim, plugin managers and the built-in one in 0.12, language servers, Tree-sitter, isolated configurations with NVIM_APPNAME and the LazyVim example.
  checked: 2026-12-19
- title: Getting Started, tmux wiki
  url: https://github.com/tmux/tmux/wiki/Getting-Started
  source: github
  kind: tutorial
  why: The project's own guide: the server and clients, sessions, windows and panes, attaching and detaching, copy mode, the configuration file and the usual first changes such as the prefix key. Start here before any list of tips.
  checked: 2026-12-06
- title: ADM-3A, Wikipedia
  url: https://en.wikipedia.org/wiki/ADM-3A
  source: wikipedia
  kind: detour
  why: Optional. A 1976 terminal whose keyboard printed arrows on the H, J, K and L keys, put Escape where vi's users still reach for it, and has a Home label on the key that may be the origin of the tilde for a home directory. It explains why a modern editor moves with letters.
  checked: 2026-12-14
```
