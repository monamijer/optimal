# Wayland: one program instead of two

> Objectives: explain Wayland as a protocol and the compositor as display server, window manager and input router in one program; state what the GPU driver and the kernel must provide; tell which session you are in and which applications run through Xwayland; and name what changes in tools and behaviour when you leave X.
>
> Snapshot: written against the ArchWiki Wayland page (last edited 12 December 2026), the Wayland project's architecture page and the Wikipedia article on Wayland (protocol), as read on the dates listed in the resources. The live pages always win. Compositor lists, toolkit defaults and driver rules move fast: they are "at the time of writing".

Chapter 10 ended with X splitting a graphical session in two: a server that draws and routes input, and a window manager that arranges windows. Wayland removes that split, and the rest of this chapter is what follows from it.

## What Wayland is

**Wayland** is a protocol, plus a C library that implements it, for talking between a display server and its clients. A display server that speaks it is called a **compositor**, because it also acts as a compositing window manager. Kristian Høgsberg started it in 2008 as a spare-time project, and it became a freedesktop.org project in 2010 (Wikipedia).

The project's architecture page is the clearest comparison, and it says four things:

- In X, clients send drawing requests to the server, which programs the hardware. In Wayland, **clients render into buffers themselves** and the compositor composites them.
- In X, the server decides which window gets an input event without knowing about transformations done on screen. In Wayland, the compositor knows what is drawn where, so it picks the window itself.
- In X, damage notices go from the server to a separate compositor. In Wayland, clients tell the compositor directly.
- Both depend on the kernel for input drivers; in Wayland the events go to the compositor instead of the X server.

Because Wayland is only the protocol, there is no common display server to install. The wiki's requirement list is short: a compatible display driver and a compositor, which may come with a desktop environment such as GNOME or Plasma. The compositor you choose also decides how you arrange windows, so that choice is the whole of the next chapter. Two names to know now: **Weston** is the project's reference compositor, and **wlroots** is a library used as the base of several compositors, including Sway and labwc (Wikipedia). At the time of writing the wiki's list has well over thirty entries, which is why this chapter names none as "the" answer.

### Under the compositor: KMS and GBM

Wayland has no DDX layer, as the previous chapter said for X. The compositor talks to the kernel interfaces itself: the architecture page says it takes over KMS (the kernel's way of setting a screen mode) and `evdev` (its input interface). The wiki therefore gives two requirements: the GPU driver must support **GBM**, a buffer-allocation interface, which all the open-source drivers do, and most compositors only run on systems that use kernel mode setting. The proprietary NVIDIA driver qualifies from version 495. At the time of writing the wiki adds that NVIDIA hardware limited to older drivers can no longer use the proprietary driver on Wayland, so those users must choose Nouveau or keep an Xorg session. That sort of sentence changes with each release; read the live page before choosing hardware or drivers. Which package fits which card is the wiki's Graphics processing unit page, not read for this chapter.

### What changes when you switch

Some tools do not carry over. The Wayland page names these counterparts; pairing them with their X cousins is ours:

| Job | On X | On Wayland (the wiki's names) |
| --- | --- | --- |
| Debug input events | `xev` | `wev` |
| Describe the display server | `xdpyinfo` | `wayland-info` (package `wayland-utils`) |
| Set output layout | `xrandr` | `wlr-randr`, for compositors that support the wlr output management protocol |
| Send fake keys or clicks | `xdotool`, `xdo`, `xautomation` | `ydotool`, `wtype`, `wlrctl` |

Three behaviours also differ, and each shows up in real use:

- **No exclusive input grab.** The compositor, not the application, catches shortcut keys and confines the pointer. Remote-desktop and virtual-machine windows therefore lose hotkeys and can show a pointer offset, until the compositor and toolkit support the protocol extensions the wiki lists (keyboard shortcuts inhibit, relative pointer, pointer constraints).
- **Clipboard data lives in the source application.** The wiki says it disappears when that application closes and suggests `wl-clip-persist`. A note on the page itself says this is also normal on Xorg, and that many clipboard managers exist.
- **Screen capture and input injection need permission.** Wikipedia says applications generally cannot take screenshots or inject input without going through `xdg-desktop-portal` or having privileged access. Screenshot, screen-sharing and macro tools are the usual casualties.

### Xwayland: old applications on a new session

**Xwayland** is an X server that runs as a client of the compositor, so applications that have not been ported still work. It is in the `xorg-xwayland` package and the compositor starts it, so look in the compositor's own documentation. The wiki's cautions: it is an X server, so it does **not** have Wayland's security features; its performance is nearly identical to X11 in most cases; and compatibility with X11 is not complete.

To find out which of your applications are going through it, the wiki gives three ways. Run `xeyes` (from `xorg-xeyes`) and move the pointer over a window: if the eyes follow, that window is X. Run `xwininfo` in a terminal and hover: over an Xwayland window the pointer becomes a `+`. Or list them all with `xlsclients -l`.

### Telling the session apart, and how toolkits choose

Two environment variables answer the question. In a Wayland session `WAYLAND_DISPLAY` begins with `wayland-` and `XDG_SESSION_TYPE` is `wayland`. On a text console neither says so.

Toolkits (the libraries that draw buttons and windows) choose their backend, and the same idea recurs: an environment variable forces the other one. At the time of writing, per the wiki:

| Toolkit | Wayland by default? | To force X11 through Xwayland |
| --- | --- | --- |
| GTK 3 and 4 | Yes | `GDK_BACKEND=x11` |
| Qt 6 | Yes, in a Wayland session | `QT_QPA_PLATFORM=xcb` (Qt 5 needs the `qt5-wayland` package to use Wayland at all) |
| SDL 3 | Yes, if the compositor supports the `fifo-v1` protocol | `SDL_VIDEO_DRIVER=x11` |
| Electron | Since 38.2 | not given on the page; before 38.2, Wayland had to be switched on with `--ozone-platform=auto` or `wayland` |
| Java (OpenJDK) | No native support yet; work in progress | not applicable: it uses Xwayland |

The wiki's troubleshooting advice starts the same way for any odd application: first confirm that the session really is Wayland, then check whether that one program is running under Xwayland.

## Starting a Wayland session

Three ways to arrive in a session, as for X.

1. **A display manager** shows a login screen and starts the session you pick. The Wayland page lists the ones that can launch compositors, with where each runs. At the time of writing: GDM and SDDM (Wayland or Xorg), `greetd` (Wayland, Xorg or the text console), LightDM (Xorg), `ly` and `emptty` (text console) and the KDE login manager (Wayland). Many compositors add a session entry: the wiki says to look at `/usr/share/wayland-sessions/` to see how one is started.
2. **From the console.** A compositor can usually be started from a text console; its own manual says how, and chapter 12 does it for the one you choose.
3. **A systemd service**, the least common. The wiki shows a unit that conflicts with `getty@tty1.service` and starts a compositor for one user, and says the Universal Wayland Session Manager (`uwsm`) can generate such units and integrate applications with systemd.

The rule from chapter 10 holds: a display manager starts a session you did not type, so know how to get back to a console, and how to disable it from the live image if needed, before you enable one.

## Practice: read a Wayland session

Do this in the VM, after a **snapshot**. You need a compositor running. The wiki's list names Weston as the project's reference compositor, with its own package; if you have already built your own in chapter 12, use that one instead, because the observations are the same. How a compositor starts is in its manual page.

```text
Observe:  echo "$XDG_SESSION_TYPE" "$WAYLAND_DISPLAY" "$DISPLAY"
          ls /usr/share/wayland-sessions
          wayland-info | head                 (package wayland-utils)
Events:   wev                                 (the wiki's tool for Wayland events)
Xwayland: install xorg-xwayland, xorg-xeyes and xorg-xlsclients
          xeyes &                             (do the eyes follow the pointer?)
          xlsclients -l
Toolkit:  run one GTK program, list clients with xlsclients -l;
          run it again with GDK_BACKEND=x11 and list again
```

Write down: the value of the three variables (the wiki says `WAYLAND_DISPLAY` begins with `wayland-` and `XDG_SESSION_TYPE` is `wayland`), the first lines of `wayland-info`, whether Xwayland started at all, and which of the two GTK runs appears in `xlsclients -l`. If the wiki is right, only the forced run does. Xwayland is started by the compositor, so if no X program will open, the wiki's own instruction is to read the compositor's documentation about it. A virtual machine's graphics may also make a compositor refuse to start, which depends on the virtual GPU your hypervisor offers and is not covered by the pages read here; read its error message first.

If something fails, restore the snapshot. Common mistakes: comparing two runs in different sessions; forgetting that `xeyes` and `xlsclients` are X tools and so only see Xwayland windows; and testing a driver change on the only machine you have.

The expected results above are the wiki's claims, not ours: the lab was not run on a Wayland session while writing this chapter, and the authoring environment has no graphics at all.

## In the field: isolation, portals and remote screens

- **System administration.** Remote display works differently. The wiki lists several options at the time of writing: a VNC backend through `wayvnc` for wlroots-based compositors, remote desktop built into GNOME's compositor and KDE's `krfb`, and `waypipe`, a transparent proxy for Wayland applications that comes with a wrapper to run over SSH. The RDP backend of wlroots has been removed, the page says.
- **Security engineering.** Wayland isolates each window's input and output, which closes the X problem from chapter 10. Wikipedia adds the other half: applications generally cannot take screenshots or inject input without going through `xdg-desktop-portal` or having privileged access, and a proposed Wayland Security Module aims to centralise those decisions. Xwayland is the exception to remember: it is an X server, so what runs through it keeps X's weaknesses.
- **Forensics.** Xorg has one well-known log. The pages read for this chapter name no common Wayland log, so find where your compositor writes before an incident, and look in the systemd journal too.
- **Penetration testing.** Automation and capture tools are where the two stacks differ most (the table above). Input injection with `ydotool` is not limited to Wayland, and the wiki says to start its user service first. Practise only on your own VM.

For a view from someone who made the move, read the blog post in the resources: an i3 user who switched to sway reports Intel and AMD machines working well, proprietary NVIDIA causing glitches and crashes, and screenshot and screen-sharing scripts that had to be rewritten.

On your own VM, read-only, add to `machine-card.txt`: the session type, the output of `xlsclients -l | head`, and `env | grep -e GDK -e QT -e SDL`, which shows whether any toolkit variable has been set by hand. Change nothing, and examine only systems you own or have written permission to examine.

## Key takeaways: Wayland

- Wayland is a protocol; the compositor that speaks it is the display server and also arranges windows. There is no display server to install, only a compositor to choose.
- Clients render into buffers themselves; the compositor decides which window gets each input event.
- The GPU driver must support GBM and the system must use kernel mode setting; the NVIDIA rules depend on driver version.
- `WAYLAND_DISPLAY` and `XDG_SESSION_TYPE` say what you are running. Xwayland runs old X applications, shows up under `xeyes` and `xlsclients -l`, and has none of Wayland's isolation.
- Toolkit environment variables pick the backend, for example `GDK_BACKEND=x11`.
- Tools and behaviours change: input grabbing, clipboard persistence, screen capture and automation all need a Wayland-aware tool or a portal.

```quiz
In a Wayland session, which program is the display server?
- [ ] The X server, started by the window manager
- [x] The compositor, which also arranges the windows
- [ ] The display manager, which draws the login screen and the windows
> Wayland is a protocol; a display server that speaks it is called a compositor, and it also does the work of a compositing window manager. There is no separate X server or window manager in the native case.
```

```quiz
What must a GPU driver support for Wayland compositors to run on it?
- [ ] A DDX driver for each application
- [x] GBM, with kernel mode setting in use for most compositors
- [ ] The xf86-video-vesa package
> The wiki's requirement: GBM support, which all open-source drivers have and the proprietary NVIDIA driver has from version 495 at the time of writing. There is no DDX layer on Wayland.
```

```quiz
A graphical program runs in a Wayland session but you suspect it is not native. How does the wiki suggest checking?
- [ ] Look for it in /var/log/Xorg.0.log
- [x] Run xeyes and move the pointer over the window: if the eyes follow, it is going through Xwayland
- [ ] Check whether it was installed from the AUR
> Xwayland is an X server running as a Wayland client, so an X program shows up under X tools. xeyes, xwininfo and xlsclients -l are the three methods the wiki gives.
```

```quiz
You want a GTK application to run through Xwayland inside a Wayland session. What does the wiki say to set?
- [ ] QT_QPA_PLATFORM=wayland
- [x] GDK_BACKEND=x11
- [ ] XDG_SESSION_TYPE=x11
> GTK defaults to Wayland but an environment variable can force X. The Qt equivalent is QT_QPA_PLATFORM=xcb.
```

```flashcard
What is the difference between a window manager and a compositor?
---
A window manager arranges windows and is an ordinary client of the X server, which does the drawing and the input. A Wayland compositor is the display server itself and also arranges the windows, so there is only one program.
```

```flashcard
Name two ways to tell whether your session is Wayland.
---
WAYLAND_DISPLAY starts with wayland- and XDG_SESSION_TYPE is wayland. To find out whether one program runs through Xwayland, run xeyes and see whether the eyes follow the pointer over its window, or list X clients with xlsclients -l.
```

```explain
In your own words: what does Wayland change about one program reading the keys you type into another, and what does Xwayland change again?
---
Wayland has the compositor decide which window receives each event and gives each window its own buffer, so a normal client sees only its own input; screen capture and fake input go through portals with permission. Xwayland is an X server, so applications running through it keep the old behaviour inside that server, and it does not have Wayland's security features.
```

```resources
- title: Wayland, ArchWiki
  url: https://wiki.archlinux.org/title/Wayland
  source: archwiki
  kind: reference
  why: The requirements, a list of compositors and display managers, Xwayland and how to detect it, toolkit backend variables, useful tools and troubleshooting. The lists change often.
  checked: 2026-12-19
- title: Wayland architecture
  url: https://wayland.freedesktop.org/architecture.html
  source: other
  kind: tutorial
  why: The project's own comparison of X and Wayland: who renders, who routes input, how clients and compositor talk, what the compositor takes over from the X server.
  checked: 2026-12-19
- title: Wayland (protocol), Wikipedia
  url: https://en.wikipedia.org/wiki/Wayland_(protocol)
  source: wikipedia
  kind: reference
  why: Origins, the split between protocol and compositor, Weston and wlroots, Xwayland, portals for capture and remote desktop, and the security criticism and claims.
  checked: 2026-12-14
- title: Six months with Wayland, sway and i3
  url: https://jpetazzo.github.io/2024/04/29/six-months-with-wayland-sway-i3
  source: blog
  kind: discussion
  why: A user's report of moving from i3 to sway: what worked on Intel and AMD, what broke with proprietary NVIDIA, and which tools had to be replaced. One person's experience from 2024, with a 2025 note.
  checked: 2026-12-19
- title: Wayland Explorer
  url: https://wayland.app/protocols/wayland-protocols
  source: other
  kind: detour
  why: Optional. A third-party site that renders the protocol definitions as readable pages, grouped by maturity and by project (wlr, KDE, Hyprland, COSMIC and others). It shows how a protocol grows by extensions.
  checked: 2026-12-19
```
