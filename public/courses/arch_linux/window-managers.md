# Window managers and compositors: choosing who arranges your windows

> Objectives: say what a window manager decides and what a standalone one leaves to you; tell stacking, tiling and dynamic apart and recognise the ways a window manager is configured; explain how the X pairing of window manager and compositing manager maps onto a Wayland compositor; and choose one, start it, and always know the way out.
>
> Snapshot: written against the ArchWiki Window manager page (last edited 13 November 2026), the compositor list on the Wayland page (12 December 2026), the i3(1) manual page (i3 4.25.1) and the sway(1) manual page (package 1.12-4), as read on the dates listed in the resources. The live pages always win. Project names, packages and "who is maintained" change fast: every name below is an example "at the time of writing", not a recommendation list.

After chapters 10 and 11 you can run a display server. On its own it shows an empty screen, or a single application. This chapter is about the piece that turns that into a place where you work: the program that decides where windows go and how they look. On X it is a **window manager**. On Wayland it is the **compositor** you chose, doing the same job as part of its work, and the wiki says so directly: window managers are unique to Xorg, and their Wayland equivalents are called compositors because they also act as compositing window managers.

## What a window manager decides

The wiki's definition is short: system software that controls the placement and appearance of windows in a graphical interface. Concretely it decides the border and the title bar, the size and whether a window can be resized, how windows are switched, and often a few extras such as areas where small docked applications sit, or tabbing windows together. A specification called the Extended Window Manager Hints lets window managers talk to the server and to applications in standard ways, so applications do not need to know which one you run.

There are two ways to get one:

- **Inside a desktop environment.** The window manager is one part of a bundle that also provides panels, settings, file manager, wallpapers and so on, so the pieces fit together.
- **Standalone.** You choose the window manager and add everything else yourself. The wiki's list of what that means: an application launcher, a file manager, a notification daemon, a taskbar or bar, a wallpaper setter, and desktop widgets, each a separate program. Our two additions, because this chapter's lab needs them on day one: a **terminal emulator**, without which you cannot type commands, and a **screen locker**.

Some standalone window managers can replace the one inside a desktop environment, and the reverse is true as well. The trade is the same each time: freedom and a light system against the time you spend assembling and maintaining the pieces.

## Three kinds of arrangement

The wiki sorts window managers into three types. The examples are the wiki's, for X and for Wayland, at the time of writing.

| Type | What it does | How you drive it | Examples |
| --- | --- | --- | --- |
| **Stacking** (also floating) | Windows act like sheets of paper on a desk and can overlap | Mouse first, as in most desktops | X: Openbox, Fluxbox, IceWM, JWM, Xfwm. Wayland: labwc (inspired by Openbox), KWin, Mutter, Wayfire |
| **Tiling** | Windows are "tiled" so that none overlap; layouts can be manual, predefined, or both | Key bindings, with little or no use of the mouse | X: i3, bspwm, herbstluftwm, Ratpoison, Stumpwm. Wayland: sway, niri, Cagebreak |
| **Dynamic** | Switches between a tiling and a floating layout as needed | Mostly keys | X: awesome, dwm, xmonad, qtile, spectrwm. Wayland: Hyprland, dwl, river-classic |

Two cautions on reading those lists. The same project can be classified differently in different lists (the wiki puts Qtile among dynamic window managers on X and among tiling compositors on Wayland), so treat the labels as a starting point. And the Wayland list also has a fourth group, "Other", for compositors that are not meant for a normal desktop, such as Cage, which shows a single application fullscreen like a kiosk.

## How a window manager is configured

This is the question most people skip and then regret, because it decides how you keep, share and repair your setup. The wiki's descriptions show five styles:

- **A text file read at start.** spectrwm and Ratpoison are described this way. i3's manual says it reads `~/.config/i3/config` (or an older location). sway's manual says it looks in several paths, including i3's, and suggests `$XDG_CONFIG_HOME/sway/config`.
- **A script that talks to the running window manager.** herbstluftwm's configuration "file" is a script run at startup that sends commands with `herbstclient`; bspwm is configured and controlled through messages.
- **A programming language.** awesome is configured in Lua, Qtile in Python, xmonad in Haskell (the wiki says that every change means recompiling, and that the Haskell compiler weighs over 100 MB), and two Wayland compositors on the list take Lua or Rust, or a TOML file or a shared library.
- **The source code itself.** dwm has no text configuration; the wiki says you change its C source, then recompile and restart.
- **A command-line client plus a key daemon.** berry is controlled through a client that a hotkey daemon such as `sxhkd` calls.

Why it matters: a text file is easy to copy and compare (chapter 13 is about tracking exactly such files); a language gives power and a way to break things in new ways; source edits mean a compiler is part of your recovery plan.

### i3 and sway: one habit, two stacks

i3 is a tiling window manager for X, whose manual says it was written because the developers' favourite, wmii, lacked multi-monitor support, had bugs and was hard to hack on. Its layout is a tree: split containers hold windows or further containers, and workspaces are sets of containers, like virtual desktops. sway is described as an i3-compatible Wayland compositor, made because the i3 developers had no plan to port i3 to Wayland. It checks i3's configuration locations, and accepts i3-style commands. That makes a useful pairing: what you learn on one largely carries to the other, and the blog post in chapter 11's resources describes someone running one configuration on both. The sway manual I read lists no incompatibilities, so check sway's own documentation for the differences before relying on a file.

## Compositing: optional on X, built in on Wayland

On X, a window manager does not have to draw shadows or transparency. The Composite extension makes the server render windows into an off-screen buffer, and a **compositing manager** merges them. Some window managers do that themselves (the wiki names Compiz, KWin, Mutter and Xfwm among others); for the rest you run a standalone one, such as picom (shadows, blur, fading) or xcompmgr. That is where the look of an X desktop comes from.

On Wayland there is no choice: the compositor composites. One compositor on the wiki's list, River, goes the other way on purpose: it is non-monolithic, and lets you choose any window manager that implements its window-management protocol. It is a reminder that the merge of roles in Wayland is a design decision, not a law.

## Choosing one

These criteria are ours, not the wiki's; use them to read the live lists.

1. **Session type.** X or Wayland? Hardware may decide (chapter 11's NVIDIA note), and so might an application that only runs on X.
2. **Keys or mouse.** Tiling and dynamic managers assume you will use the keyboard heavily.
3. **Configuration style**, from the list above, against your tolerance for each.
4. **What you must add.** A desktop environment's compositor comes with panel and settings; a standalone one does not.
5. **Who maintains it, and from where.** Many entries on the wiki's lists are packages from the AUR, marked with "AUR" next to the name; chapter 8's rules apply to them. Some entries state their own maturity, for example that they are experimental or early stage. Check the project's last release and recent activity yourself.
6. **Documentation.** A window manager with a good manual and a wiki page will cost you less than one without.

If you want a starting point and do not have a strong preference, three reasonable first choices, each different:

- **Familiar and floating:** Openbox on X, or labwc on Wayland (described as inspired by Openbox). Low surprise.
- **Keyboard-driven tiling:** i3 on X, or sway on Wayland. Learn one and you have most of the other.
- **Dynamic and visual:** Hyprland on Wayland, which the wiki describes as a dynamic tiling compositor that does not sacrifice on looks.

None of these is the "right" one. The exercise is to pick, then live with it for a week before changing your mind.

## Before you launch: know the way out

The wiki says tiling managers rely heavily on key bindings and little or not at all on the mouse, so on a fresh install you may see a blank screen with no menu and no obvious way to quit. Before you start any of them, find in its documentation and write down: the key that opens a terminal, the key that closes a window, the key that reloads the configuration, and the key that ends the session. If you have none of those, the console switch from chapter 10 is the way out.

Two more habits, both ours. Keep a working copy of the configuration before every edit. And where the project offers a way to check a configuration without starting, use it: the i3 manual lists a `-C` option for this.

What starts the session is what you saw before. On X, `~/.xinitrc` has an `exec` line naming the window manager, or a display manager starts a session entry; i3's manual recommends launching it from `~/.xsession`. On Wayland, a display manager session entry, the console, or a systemd unit (chapter 11).

## Practice: build one, break one

Do this in the VM, after a **snapshot**.

```text
Choose:   one window manager or compositor from the live lists; read its wiki page
          and manual; write down: open terminal, close window, reload, exit
Install:  it, a terminal emulator its documentation mentions, and a launcher
          (an AUR package: read the PKGBUILD first, chapter 8)
Start:    from the console (X: through xinit; Wayland: its manual)
Observe:  echo "$XDG_SESSION_TYPE" "$WAYLAND_DISPLAY" "$DISPLAY"
          ps -e | grep -i <its name>
Change:   copy the config, change one binding or one gap, reload, confirm
Break:    put a deliberate error in the config, reload or restart, record what happens
Recover:  from a console, restore the copy; exit the session and note how
```

Write down: the four keys, what you saw after the change, and what the window manager did with the deliberate error (some refuse to load, some fall back to defaults, some show a message; do not guess, record it). The point is that you now know how to repair your own desktop from a text console.

If something fails, restore the snapshot. Common mistakes: no key to open a terminal, so nothing to type into; editing the configuration with no copy; starting from the wrong session type; installing from the AUR without reading it; and choosing five tools at once instead of one.

The expected results above are guidance, not measurements: the lab was not run on a graphical Arch system while writing this chapter, and no window manager's setup steps are given here because the pages read describe each project only briefly. Follow the project's own documentation for the exact steps.

## In the field: what runs when you log in

A window manager is a program that starts other programs as you, at login. That is the common thread for all four professions.

- **System administration.** Single-purpose sessions exist for a reason: the wiki lists Cage, which shows one application fullscreen like a kiosk, and a GNOME-based kiosk compositor for fixed-purpose uses such as wall displays and point-of-sale systems. A session that can only run one thing is easier to keep correct.
- **Security engineering.** Every extra you add (launcher, bar scripts, notification daemon, wallpaper setter) is software running with your rights. A configuration written as a script runs at each login, so review it as you would any startup file. Chapter 10's note on lock screens applies: on X, some run inside the server.
- **Forensics.** Persistence on a desktop account hides in places that run at login. Our short list: `~/.xinitrc`, the `exec` lines in the window manager's configuration, session entries under `/usr/share/wayland-sessions/` (the wiki names this directory), and the user's enabled systemd units.
- **Penetration testing.** The same list is what someone with brief access to an account would modify. Learn it on your own VM and nowhere else.

On your own VM, read-only, add to `machine-card.txt` the places that run something at your login: the contents of `~/.xinitrc` if it exists, the autostart lines in your window manager's configuration, `ls /usr/share/wayland-sessions`, and `systemctl --user list-unit-files --state=enabled`. Change nothing, and examine only systems you own or have written permission to examine. (The authors have not run these commands.)

## Key takeaways: window managers and compositors

- A window manager controls placement and appearance of windows. On X it is an ordinary client, inside a desktop environment or standalone; on Wayland the compositor does the job.
- A standalone one leaves the launcher, bar, notifications, wallpaper and file manager to you, and in practice also a terminal and a screen locker.
- Stacking windows overlap and favour the mouse; tiling windows never overlap and favour keys; dynamic ones switch between the two.
- Configuration is a text file, a startup script, a program in a language, the source code, or a client plus a key daemon. The style decides how you back up and recover.
- i3 is for X and sway is its i3-compatible Wayland counterpart.
- Before launching, know the keys to open a terminal, close a window, reload and exit; keep a copy of the working configuration.
- Everything a window manager starts at login runs as you, so review it as startup code.

```quiz
Which kind of window manager arranges windows so that none overlap, and is driven mostly with the keyboard?
- [ ] Stacking
- [x] Tiling
- [ ] Compositing
> The wiki describes tiling managers as tiling windows so that none overlap and relying heavily on key bindings. Stacking (floating) windows overlap like paper on a desk.
```

```quiz
How does the wiki say dwm is configured?
- [ ] With a text file in the home directory
- [ ] With a script that sends commands to the running window manager
- [x] By changing its C source code, then recompiling and restarting
> dwm has no text configuration file; configuration is done entirely by modifying the source. That is why a compiler belongs in your recovery plan when you use it.
```

```quiz
You start a standalone window manager and see an empty screen with no menu or launcher. What does that tell you?
- [ ] The display server failed to start
- [ ] The window manager is broken
- [x] A launcher, bar and the other extras are separate programs that you have to install and start
> The wiki says a standalone window manager leaves things like a launcher, taskbar, notification daemon and wallpaper setter to dedicated applications. A terminal emulator is on that list too, in practice.
```

```quiz
On Wayland, what does the wiki call the equivalent of an X window manager?
- [ ] A display manager
- [x] A compositor, which also acts as a compositing window manager
- [ ] An Xwayland session
> Window managers are unique to Xorg; on Wayland the equivalent is called a compositor because it also acts as a compositing window manager.
```

```flashcard
Name the three types of window manager and one example of each.
---
Stacking (floating), where windows overlap, for example Openbox; tiling, where windows never overlap and keys drive everything, for example i3 or sway; dynamic, which switches between tiling and floating, for example dwm, awesome or Hyprland.
```

```flashcard
What four things do you write down before you start a new window manager?
---
The key that opens a terminal, the key that closes a window, the key that reloads the configuration, and the key that ends the session. Keep a working copy of the configuration too, and know the console switch from chapter 10.
```

```explain
In your own words: pick the window manager or compositor you will build and justify it with at least three of the criteria in this chapter (session type, keys or mouse, configuration style, what you must add, maintenance, documentation).
---
I would pick sway on Wayland: my VM's graphics work with it, I want keyboard-driven tiling, its configuration is a plain text file I can keep in Git, and I accept that I must add a launcher, a bar and a screen locker myself. It is in the official repositories, so I do not have to read an AUR recipe first, and its manual page lists the related pages I need. I will keep a copy of the working config before each change.
```

```resources
- title: Window manager, ArchWiki
  url: https://wiki.archlinux.org/title/Window_manager
  source: archwiki
  kind: reference
  why: The definition, the three types, the standalone-versus-desktop trade and the long lists of window managers with a line on each. The lists change; the page wins over this chapter.
  checked: 2026-12-19
- title: Wayland, ArchWiki (Compositors section)
  url: https://wiki.archlinux.org/title/Wayland#Compositors
  source: archwiki
  kind: reference
  why: The Wayland counterpart of the lists above, sorted into stacking, tiling, dynamic and other, with the package for each. Read the line for your candidate, and the AUR marker.
  checked: 2026-12-19
- title: i3(1), manual page
  url: https://man.archlinux.org/man/i3.1
  source: manpage
  kind: reference
  why: What i3 is, how its tree of containers and its workspaces work, where it reads its configuration, the options to start it and to check a configuration, and where the user's guide is.
  checked: 2026-12-09
- title: sway(1), manual page
  url: https://man.archlinux.org/man/sway.1
  source: manpage
  kind: reference
  why: What sway is, its relation to i3 and to i3's configuration paths, how to start it from a console, and the list of related manual pages for configuration, input, output and bar.
  checked: 2026-12-09
- title: TinyWM
  url: https://github.com/mackstann/tinywm
  source: github
  kind: detour
  why: Optional. A window manager written as a teaching example, in as few lines of C as possible while staying readable: it moves, resizes, focuses and raises windows. There is an annotated copy of the code. Reading it shows how little a window manager must do.
  checked: 2026-10-07
```
