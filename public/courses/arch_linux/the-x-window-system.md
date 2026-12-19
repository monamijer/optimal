# The X Window System: the display server you can read

> Objectives: say what a display server is and what the three jobs of a graphical session are; explain X's client and server vocabulary and the role of the window manager; read the driver layers, Xorg's configuration order and its log; and start, break and leave an X session without being locked out.
>
> Snapshot: written against the ArchWiki Xorg page (last edited 7 September 2026) and the Wikipedia article on the X Window System, as read on the dates listed in the resources. The live pages always win. Package names and driver rules move fast: figures and names below are "at the time of writing".

So far this system has had a text console, which the kernel provides. A graphical session adds three jobs on top of it:

- **Drawing**: turning what applications ask for into pixels, through the graphics driver.
- **Input**: reading the keyboard and mouse and deciding which window receives each event.
- **Arrangement**: where windows go, what their borders look like, how you switch between them.

The program that does the first two is the **display server**, and the applications that want windows are its **clients**. X and Wayland differ in who does the third job. In X, a separate program, the **window manager**, arranges windows. In Wayland, one program, the **compositor**, is the display server and also arranges windows. This chapter covers X, which you can still meet on any Arch system and which shows the pieces separately. The next chapter is Wayland, and the one after chooses what runs on top.

```text
X (simplified)
  application --> X server (drawing, input, mode setting) <-- window manager
                              |
                       kernel and GPU

Wayland (simplified)
  application --> compositor (drawing, input, arrangement, mode setting)
                              |
                       kernel and GPU
```

## X in one page

X began at MIT in 1984, as part of Project Athena, and version 11 of its protocol, which is why you see "X11", was first released on 15 September 1987 (Wikipedia). Two details explain most of its behaviour.

First, the vocabulary looks reversed. The **X server runs on the machine in front of you**, providing display and input; the applications are its clients and may run on another machine. That is how a program on a remote host can show its window locally.

Second, X provides primitives for drawing and input and does not dictate the user interface. Everything about how windows look and behave is left to client programs, and that includes the window manager: the ArchWiki's window manager page says plainly that window managers are X clients. That is why you can replace one without touching the server.

On Arch, the implementation is X.Org Server, from the `xorg-server` package. The wiki calls it the most popular display server among Linux users, and says that its ubiquity made it an ever-present requirement for graphical applications. Two groups sit around it: `xorg-apps` (small tools needed for certain configuration tasks) and `xorg` (the server, the apps and fonts together). The page also mentions a fork started in 2025, XLibre, and names Wayland as the successor.

The page adds one practical rule: the `Xorg` command is usually not run directly. The server is started by a display manager or by `xinit`, and you will typically add a window manager or a desktop environment on top.

## Drivers: what sits under the display server

A graphical session is only as good as the driver below it.

For X, the wiki describes **DDX** drivers (Device Dependent X), the part of a graphics driver that lives in the X server. Three facts from the page:

- There is a generic `modesetting` DDX inside `xorg-server`. It relies on **kernel mode setting** (KMS), the kernel's interface for setting the screen mode, and uses Glamor for 2D acceleration, which needs OpenGL. The wiki says it works well on modern hardware and is usually recommended.
- Hardware-specific DDX drivers are called legacy. The page lists them (for AMD, ATI, Intel generations 2 to 9, Nouveau) and notes that the proprietary NVIDIA package ships its own DDX file, so its users cannot avoid it.
- Xorg searches for installed DDX drivers by itself. When no hardware-specific one is found, the page says it tries `fbdev`, then `vesa` (neither gives 2D or 3D acceleration), and then falls back to `modesetting`.

Wayland has no DDX layer, and its driver requirements are different: they are in the next chapter.

Which package fits which card is the job of the wiki's Graphics processing unit page, which this chapter did not read. Follow it, not a guess.

## Configuring Xorg: defaults first, small overrides second

The wiki's note is the first thing to absorb: Arch ships default configuration in `/usr/share/X11/xorg.conf.d/`, and no extra configuration is needed for most setups. Newer versions of Xorg auto-configure, so a missing file is normal.

When you do need an override:

- Put a file in `/etc/X11/xorg.conf.d/`, which is for host-specific configuration. The name must end in `.conf`.
- Files are read in **ASCII order**. By convention the name starts with two digits and a hyphen (`10-`, `20-`).
- When two files conflict, **the one read last wins**, so the most generic files get the lowest numbers.
- The older single file, `/etc/X11/xorg.conf` (or `/etc/xorg.conf`), is processed at the end.
- `Xorg :0 -configure` writes a skeleton, `xorg.conf.new`, in root's home directory; it is a starting point to read, not something to copy over blindly.

Why two digits? Because ASCII order compares character by character, not as numbers. Here is the experiment, run in a temporary directory with empty files (in the C locale, which is plain ASCII order):

```text
$ LC_ALL=C ls *.conf
05-early.conf
10-quirks.conf
40-libinput.conf
5-late.conf
90-monitor.conf
```

`5-late.conf` lands after `40-libinput.conf`, so a file you meant to run early runs late. (The reasoning is ours; the order is the wiki's rule, and the listing is real output.) Never edit files under `/usr/share/X11/xorg.conf.d/`: they belong to packages, and chapter 9 showed what happens to package files at the next upgrade.

### Input and screen size

For input devices, X defaults to the `libinput` driver. Udev, which comes with systemd, detects the hardware, and the default files `10-quirks.conf` and `40-libinput.conf` in the shared directory choose the driver. To see which driver took each device, search the log (next section):

```text
$ grep -e "Using input driver " Xorg.0.log
```

On screen size, the wiki says Xorg has set the DPI to 96 by default since 2009-01-30 (a change in version 21.1 to detect it automatically was reverted). To check what your server believes: `xdpyinfo | grep -B2 resolution` (from `xorg-xdpyinfo`). If it is wrong, the physical size can be declared in a drop-in, in millimetres:

```text
Section "Monitor"
    Identifier             "<default monitor>"
    DisplaySize            286 179    # In millimeters
EndSection
```

That snippet is the wiki's example. The arithmetic behind it is worth doing once, because it is what you do when a datasheet only gives a diagonal. For a 13.3 inch screen of 1280 by 800 pixels, the pixel diagonal is the square root of 1280 squared plus 800 squared, 1509.43698. The width in millimetres is 13.3 divided by 1509, times 1280, times 25.4, which gives 286.43; the height gives 179.02. Those are the wiki's formulas, and running them gives exactly those numbers. DPI is then pixels divided by inches: 1280 px over 286 mm (11.26 in) is about 113.7. The wiki recommends staying on multiples of 96 (96, 120, 144, 168, 192) to limit scaling artefacts. It also warns that GTK may override the server value through the `Xft.dpi` resource, visible with `xrdb -query | grep dpi`.

## The log, and how to get out of trouble

When X misbehaves, read its log before changing anything.

- In the default rootless setup the log is `~/.local/share/xorg/Xorg.0.log`, where `0` is the display number. Systems that run Xorg as root write to `/var/log/`. GDM users read the systemd journal instead.
- To pick the right file, look at the session start time and the console it started from: `grep -e Log -e tty Xorg.0.log`.
- Lines marked `(EE)` are errors and `(WW)` are warnings. Read those first.

The commands above were run on a hand-made sample log built from the lines the wiki quotes, to check that the patterns select what they should: the first picks the "Log file" line and the controlling terminal, the second picks the input drivers, and `grep -c -e "(EE)" -e "(WW)"` counted the two flagged lines. They are checks of the commands, not of a real Xorg.

Traps the wiki documents, each worth a sentence:

- An **empty `~/.xinitrc`** makes X start to a blank screen with no apparent error. Delete or edit the file.
- A **full filesystem** (the page names `/tmp`) makes `startx` fail with a keymap error, "Keyboard initialization failed". Free space and it starts.
- Having once run Xorg **as root** can leave socket files in `/tmp/.X11-unix` that stop a later start (`SocketCreateListener` error). Delete them.
- "Invalid MIT-MAGIC-COOKIE-1 key" when root runs a graphical program means only the current user may talk to the server. The page's fix is `xhost +si:localuser:root`, which grants one named user and nobody else.

If the screen goes black, the page's escape route is the text console: switch to another virtual console (its example is Ctrl+Alt+F6), log in blind, and either `pkill -x X` or `reboot`. To stop X from starting before login at all, the wiki lists changing the default target to `rescue.target`, disabling the display manager, disabling automatic start of X, or renaming `~/.xinitrc`. If even that is impossible (GRUB timeout at zero, say), boot the live image and chroot in, as in chapter 9. The reason this works is structural: nothing that goes wrong in the graphical layer can take the text console with it.

## Starting an X session

The wiki's rule from the top of the page applies: Xorg is not run directly. Two starters exist.

1. **A display manager** shows a login screen and starts the session you pick. The next chapter lists some, because most of them also start Wayland sessions. The consequence to remember now: a display manager starts a graphical session you did not type, so know how to disable it (see "The log, and how to get out of trouble") before you enable one.
2. **From the console**, with `xinit` or `startx`, which reads `~/.xinitrc`. The Xorg troubleshooting section refers to the `exec` line in that file, which is where the window manager or desktop session is started. Rootless Xorg needs care: the wiki says to run `startx` as a subprocess of the login shell rather than `exec startx`, and to make sure Xorg uses the virtual terminal that was set up, which is passed in `$XDG_VTNR` through `.xserverrc`. The wiki also says that some proprietary drivers cannot auto-detect kernel mode setting, so the setting `needs_root_rights = no` has to be written in `/etc/X11/Xwrapper.config`.

The xinit page has the exact steps and is the live guide for this chapter's lab.

## Practice: read the stack you have

Do this in the VM. From the VM manager take a **snapshot** first.

```text
Plan:    install xorg-server and the driver packages the GPU page lists for the VM
         -> start a minimal X session with one terminal (follow the xinit page)
         -> observe -> read the log -> add one drop-in -> one controlled break -> clean up
Observe: echo "$XDG_SESSION_TYPE" "$WAYLAND_DISPLAY" "$DISPLAY"
         ps -o user= -C Xorg
Log:     cd ~/.local/share/xorg
         grep -e Log -e tty Xorg.0.log
         grep -e "Using input driver " Xorg.0.log
         grep -e "(EE)" -e "(WW)" Xorg.0.log
Drop-in: /etc/X11/xorg.conf.d/90-monitor.conf with the Monitor section above
         xdpyinfo | grep -B2 resolution   (before and after, then delete the file)
Break:   create an empty ~/.xinitrc, start X, leave with the console switch and pkill -x X
```

Write down: the value of `XDG_SESSION_TYPE` on the console, the user Xorg runs as (the wiki says a normal user in the rootless default, so it should be you), the video driver named in the log, the input driver, how many `(EE)` and `(WW)` lines there are, and the resolution line before and after the drop-in. For the break, the wiki says to expect a blank screen with no error in the log; yours may differ, and what you actually see is the exercise. A 1920-pixel-wide screen declared 286 mm wide should report roughly 170 DPI (the formula above), so compare.

If something fails, restore the snapshot. Common mistakes: editing files under `/usr/share/X11/xorg.conf.d/`; a drop-in with no `.conf` suffix, or with a one-digit prefix; not knowing the console-switch key before starting X; testing a display change on the only machine you have; and reading the wrong log (root logs in `/var/log/`, rootless in your home).

The expected results above are the wiki's claims, not ours: the lab was not run on a graphical Arch system while writing this chapter. What was run is the ASCII ordering listing, the DPI arithmetic and the log search patterns on a made-up log.

## In the field: who can read your keystrokes

Each of the four professions in the course meets the display stack.

- **System administration.** Servers with no monitor still sometimes need an X server. The wiki gives a headless configuration that uses a dummy video driver (`xf86-video-dummy`) with a made-up monitor section. The text console and `rescue.target` stay your way back.
- **Security engineering.** Wikipedia's security section says X has no sandboxing: any client that connects can reach global input and output. A program running as you can therefore watch keys typed into other windows. The Xorg page lists hardening options: run rootless (`ps -o user= -C Xorg` tells you), start the server with `-nolisten tcp -nolisten local` to close the TCP and abstract sockets that can undermine sandboxes, and, on a shared machine, the server flags `DontVTSwitch` (blocks switching to a text console) and `DontZap` (prevents a user from killing X). The next chapter shows what Wayland changes about the first problem, and what it does not.
- **Forensics.** Log lines carry the seconds since the server started, and the header line carries the absolute start time, so one `grep` gives you the timeline of a session. The wiki's `tail -f ... | ts` shows readable timestamps for new lines only.
- **Penetration testing.** The lesson is access control: the server decides who may connect, and `xhost +si:localuser:root` is what a narrow grant looks like. Widening it to everyone (general knowledge, not from the pages above) would be the opening a local attacker looks for. Practise only on your own VM.

The wiki adds one detail worth knowing: running `startx` without `exec` leaves the login shell open if X crashes, and since some lock screens run inside X, anyone with physical access could land in a logged-in shell. A small example of how a convenience choice becomes a security one.

On your own VM, read-only, add to `machine-card.txt`: the user Xorg runs as, and the output of `ss -ltn` and `ss -xl`, noting whether X appears in either (the wiki recommends `-nolisten tcp` for a reason, so record what yours does). Change nothing, and examine only systems you own or have written permission to examine.

## Key takeaways: the X Window System

- A graphical session draws, reads input and arranges windows. X splits that between the X server and a window manager.
- The X server runs on the machine you sit at; applications are its clients, even when they run elsewhere. The window manager is one more client. Xorg is normally started by a display manager or `xinit`.
- Xorg uses the generic `modesetting` driver on modern hardware; hardware-specific DDX drivers are legacy.
- Xorg configuration: package defaults in `/usr/share/X11/xorg.conf.d/`, your drop-ins in `/etc/X11/xorg.conf.d/`, `.conf` suffix, ASCII order, last file wins, two-digit prefixes.
- The log is `~/.local/share/xorg/Xorg.0.log` when rootless; read `(EE)` and `(WW)`. The text console is always the way out.
- X has no isolation between clients: that is its security problem, and access control and rootless operation are the mitigations.

```quiz
You run a graphical program on a remote machine and its window appears on your screen. On which machine does the X server run?
- [ ] On the remote machine, because the program runs there
- [x] On your machine, the one with the screen; the remote program is a client
- [ ] On both machines at once, one per window
> X's vocabulary takes the application's point of view: the server provides display and input where you sit, and clients can run anywhere on the network.
```

```quiz
Two files in /etc/X11/xorg.conf.d/ set the same option differently. Which setting is used?
- [ ] The one in the file read first
- [x] The one in the file read last, in ASCII order of the file names
- [ ] The one in the file with the longest name
> Files are parsed in ASCII order and on conflict the last one read is processed last, which is why generic files get low numbers. Because ASCII order is not numeric, 5-late.conf sorts after 40-libinput.conf.
```

```quiz
In X, what is a window manager?
- [ ] A part of the X server that cannot be replaced
- [x] An ordinary X client that arranges windows and draws their borders
- [ ] The kernel module that sets the screen resolution
> The wiki says window managers are X clients, which is why one can be swapped for another without touching the server.
```

```quiz
X fails to start and the screen stays black. Where do you look first, and what do you look for?
- [ ] In the pacman log, for lines marked (II)
- [x] In Xorg.0.log (under ~/.local/share/xorg/ when rootless), for lines marked (EE) and (WW)
- [ ] In /etc/X11/xorg.conf.d/, for files with a .log suffix
> The log is the starting point: (EE) lines are errors and (WW) lines are warnings. The wiki also lists common causes, such as an empty ~/.xinitrc or a full filesystem.
```

```flashcard
What is the precedence rule for Xorg drop-in files, and why two-digit prefixes?
---
Files in /etc/X11/xorg.conf.d/ ending in .conf are read in ASCII order and the last one read wins on conflict. Two digits keep the order numeric: 5-late.conf would sort after 40-libinput.conf, 05-early.conf before it.
```

```flashcard
X has gone black and you have no mouse. What is the way out?
---
Switch to another virtual console (the wiki's example is Ctrl+Alt+F6), log in, and run pkill -x X or reboot. To stop X from starting at all, use rescue.target, disable the display manager, or rename ~/.xinitrc; from the live image, chroot in as in chapter 9.
```

```explain
In your own words: why can a program on X watch the keys you type into other windows, and what mitigations does X itself offer?
---
On X, the server sends events and screen contents to any client that is connected and allowed, and there is no isolation between clients, so a connected program can ask for global input. The mitigations are access control (who may connect, for example a narrow xhost grant), running the server without root, closing the network sockets with -nolisten, and restricting console access on shared machines.
```

```resources
- title: Xorg, ArchWiki
  url: https://wiki.archlinux.org/title/Xorg
  source: archwiki
  kind: reference
  why: Installation, drivers, configuration order, input, DPI, rootless Xorg, sockets and a long troubleshooting section. This chapter summarises it; the live page wins.
  checked: 2026-12-19
- title: X Window System, Wikipedia
  url: https://en.wikipedia.org/wiki/X_Window_System
  source: wikipedia
  kind: reference
  why: History from Project Athena, the client-server vocabulary, network use, security and the governance of X.Org. Use it for context, not for commands.
  checked: 2026-11-30
- title: Xplain, the window tree
  url: https://magcius.github.io/xplain/article/window-tree.html
  source: other
  kind: detour
  why: Optional. An interactive article on why an X window is a rectangle that owns pixels, and why a toolkit that made one per widget caused lag and flicker. It shows what later "client-side" drawing was a reaction to.
  checked: 2026-12-19
```
