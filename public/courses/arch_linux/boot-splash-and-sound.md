# Splash, sound and boot polish: the parts you see and hear

> Objectives: explain why a boot splash must live in the initramfs and why order matters when disks are encrypted; restyle the GRUB menu and protect it with a password while knowing what that password does not protect; describe the PipeWire and WirePlumber split and query the sound graph from the terminal
>
> Snapshot: written against the ArchWiki Plymouth page (last edited 12 October 2026), GRUB/Tips and tricks (16 September 2026), PipeWire (13 August 2026) and WirePlumber (14 October 2026), read from a saved copy of the wiki on 19 December 2026. Only a few things were run, on a Debian-based machine with no screen, no sound card and no Arch packages: the GRUB password hasher, the Plymouth package layout and the WirePlumber client. Each section says which parts were run and which were read.

Chapter 15 made the text and the widgets look the way you want. Two other things shape the first minute of using a machine: what is on the screen between the firmware logo and the login prompt, and what happens when a program tries to make a noise. Both are layers of software that Arch installs only if you ask, which is why a fresh install boots into scrolling text and a silent desktop. This chapter explains each layer well enough that you can follow the wiki, and know where a mistake can lock you out.

## Three screens before you log in

A boot passes through three different screens, drawn by three different programs.

1. **The firmware screen.** Drawn by the UEFI or BIOS before any of your software runs. You can only change what the firmware allows.
2. **The boot loader menu.** Drawn by GRUB (or another loader, chapter 6). This is where you pick a kernel, and it is the first place you can add a theme or a password.
3. **The kernel and early userspace.** Once the kernel starts, messages scroll past while the initramfs (chapter 6) finds and unlocks the root file system. A boot splash replaces that scroll with a picture.

Everything after that, the login manager and the desktop, belongs to chapters 10 to 12. The rest of this chapter takes the second and third screens in turn, then moves to sound.

## Plymouth: a splash that has to arrive early

Plymouth is a project from Fedora, now listed among the freedesktop.org resources, that draws a flicker-free graphical boot. The wiki describes two ways it gets a picture on the screen: through kernel mode setting, where the kernel driver already owns the display and Plymouth only draws on it, or, on UEFI machines, through the framebuffer that the firmware handed over. If neither works it falls back to text mode.

That explains the first rule of Plymouth. A splash is useful because it appears before the root file system is mounted, and the only code that runs that early is the initramfs. So the Plymouth program and its theme have to be inside the initramfs image. Installing the `plymouth` package puts the files on disk; it does nothing until the image is rebuilt with the Plymouth hook.

### What the page says to do

The steps, as the wiki gives them, in order:

1. Install the `plymouth` package.
2. Add `plymouth` to the `HOOKS` array in `mkinitcpio.conf`, then regenerate the image with `mkinitcpio -P`. If you use the `systemd` hook, `plymouth` goes after it. If you encrypt the disk (chapter 17), `plymouth` must come before `encrypt` or `sd-encrypt`, because the password prompt has to be drawn by something that already exists.
3. Add `splash` to the kernel command line. Without it Plymouth does not show the graphical splash, and it only logs the messages to `/var/log/boot.log`. Add `quiet` as well if you want a silent boot.
4. Pick a theme with `plymouth-set-default-theme`. The `-l` option lists the installed themes, and `-R theme` selects one and rebuilds the initramfs in the same step. The choice is stored in `/etc/plymouth/plymouthd.conf`, in a `[Daemon]` section with a `Theme=` line.

The Arch package sets `bgrt` as the default; it is a variation of `spinner` that keeps the manufacturer's logo when the firmware provides one. Others include `spinner`, `fade-in`, `glow`, `solar`, `script`, `tribar` and a few more. Many more exist in the AUR, and the wiki points at them without vouching for any.

Two options in the same file are worth knowing. `ShowDelay` holds the splash back for a number of seconds, which stops a one-second flicker on a machine that boots fast. `DeviceScale` enlarges the theme on a HiDPI screen.

### What was tried for Plymouth

The Debian package of Plymouth installed, and it showed that the stock themes (`details`, `spinner`, `text`, `tribar`) live under `/usr/share/plymouth/themes`, one directory per theme. That is the same layout the wiki describes, so a theme you download is a directory you drop in there. The `plymouth-set-default-theme` command was not found on that machine, so the theme commands above were **not run**. No splash could be drawn either: there is no screen. Treat every command in this section as read from the wiki.

### Previewing without rebooting

The wiki gives a way to look at a theme from a text console: start the daemon, show the splash, wait, and quit. It must be done from a real virtual console as root, not inside a terminal emulator in a desktop session. Use it before you rebuild anything, since a rebuild that goes wrong costs a reboot.

### When it goes wrong

Plymouth is a place where a harmless-looking change can hide the one thing you need to see: the password prompt. The wiki lists several cases. On UEFI, Plymouth draws with the SimpleDRM driver first, and on a laptop with a second monitor the disk password prompt may appear on a screen you are not looking at. The parameter `plymouth.use-simpledrm=0` turns that behaviour off. With the `systemd` hook the prompt may not refresh as you type.

Know the escape routes before you need them:

- Press Esc during the splash to see the boot messages.
- Add `plymouth.enable=0` to the kernel line at the GRUB menu, together with `disablehooks=plymouth`, to boot without it for one session.
- Add `plymouth.debug` to get a log in `/var/log/plymouth-debug.log`.

The next section is about how to reach that kernel line.

## GRUB: restyling the menu you actually use

Chapter 6 installed GRUB and generated its configuration. Its appearance is a separate matter, and the wiki's Tips and tricks page covers it. All of it lives in `/etc/default/grub`, except that since GRUB 2.12-1 you can also put fragments in `/etc/default/grub.d/*.cfg`. That directory does not exist by default, and it is not the same as `/etc/grub.d`, which holds scripts. A fragment keeps your changes out of a file the package might touch.

### Graphics mode, background and theme

GRUB draws text by default. For a picture you need three things in order:

1. `GRUB_TERMINAL_OUTPUT="gfxterm"` to switch to the graphical terminal.
2. `GRUB_GFXMODE` set to a resolution your screen supports, for example `1024x768x32`, with a list and `auto` as a fallback. `GRUB_GFXPAYLOAD_LINUX=keep` hands that mode on to the kernel. The loader's `videoinfo` command, or the `hwinfo --framebuffer` tool, lists the modes available.
3. Either `GRUB_BACKGROUND` for a plain image, or `GRUB_THEME` pointing at a `theme.txt`. The GRUB package ships a `starfield` theme in `/usr/share/grub/themes/`. With a theme set, the background image is usually ignored.

The catch that trips people: GRUB loads a theme from a path it can read **at boot**. It cannot read a theme out of an encrypted partition before that partition is unlocked. If `/boot` is encrypted, the theme has to be copied to somewhere GRUB can reach, such as `/boot/grub/themes/`, or installed with `grub-install --themes=`.

After any change you regenerate the configuration with `grub-mkconfig -o /boot/grub/grub.cfg`. The command prints a line such as "Found theme: ..." or "Found background image: ..." for the one it picked up, which is the quickest check that GRUB saw your file.

### Colours and the hidden menu

Without a theme, `GRUB_COLOR_NORMAL` and `GRUB_COLOR_HIGHLIGHT` set the menu colours. For timing, `GRUB_TIMEOUT` is the number of seconds the menu waits, and `GRUB_TIMEOUT_STYLE` decides what is shown during that wait: `countdown` shows a timer, and `hidden` shows nothing. A hidden menu with a timeout of zero boots straight away. The wiki says you can still reach the menu by holding Shift or pressing Esc or F4 during start-up, but timing is tight, so do not make the hidden menu your only way to reach `plymouth.enable=0` on a machine you cannot afford to lose.

## A GRUB password, and the threat it does not cover

The same wiki page explains how to put a password on the boot menu. The reason is simple: the menu lets anyone at the keyboard edit the kernel command line, and adding `init=/bin/bash` to it is a classic way into a machine without knowing any account password.

The process, in the wiki's order:

1. Run `grub-mkpasswd-pbkdf2`. It asks for a password twice and prints a hash.
2. In `/etc/grub.d/40_custom`, set `set superusers="name"` and add a `password_pbkdf2 name hash` line using that hash.
3. Run `chmod o-r /etc/grub.d/40_custom`, because the file now contains a hash that others should not read.
4. Regenerate `grub.cfg`.

Without more options this locks every entry. The wiki describes `--unrestricted` on a menu entry to allow booting it without credentials while still blocking edits.

### What was tried for the hasher

The hasher was run twice, with the same password both times. Both outputs had the shape `grub.pbkdf2.sha512.10000.<salt>.<hash>`. The first four fields are fixed: the scheme, the hash function SHA-512 and 10,000 rounds. The salt and the hash were each 128 hexadecimal characters, and the two salts started `A358CD9A743FE3FE` and `804B40E39F8DC217`. So the same password gives a different line every time, which is what a salt is for, and it means you cannot tell two machines share a password by comparing their lines.

Writing the line into `40_custom` and running `grub-mkconfig` was **not run**, because there is no boot loader on that machine.

### The limit

The wiki is blunt about it: if `/boot` is not encrypted, an attacker who can boot a live USB stick bypasses the GRUB password entirely, since they never use your GRUB. They simply mount your disk. The password only stops someone from editing the menu of a machine that otherwise cannot be opened another way. It is a speed bump on a locked-down system, not a lock. The real fix is full-disk encryption, including `/boot` or a signed boot chain, and that is chapter 17. Keep this in mind whenever you see a tutorial that treats a boot loader password as security.

## Sound: three layers that used to be one

Sound on Linux is a stack of cooperating parts, and Arch's current default is PipeWire. Knowing the layers explains most of the commands and most of the errors.

- **ALSA** is the kernel's sound layer. It owns the hardware, and a driver for your card must exist (some cards need a firmware package, as chapter 5 showed for other hardware).
- **PipeWire** is a user-level server that sits above ALSA. Its job is to move audio, and video too, between programs and devices with low delay. It was built to replace both PulseAudio and JACK.
- **A session manager** decides what connects to what. PipeWire itself has no connection logic: it does not decide that a new browser stream should go to your headphones rather than the speakers. That decision belongs to **WirePlumber**, the recommended session manager (the older `pipewire-media-session` is deprecated).

Think of PipeWire as the plumbing and WirePlumber as the person who opens and closes the valves. When sound goes to the wrong place, the fault is usually in the valve policy, not in the pipes.

### Compatibility packages

Programs written for older sound systems still work, through small packages that put PipeWire behind the old interface:

- `pipewire-alsa` routes programs that speak ALSA through PipeWire.
- `pipewire-pulse` provides a PulseAudio-compatible server. Installing it replaces `pulseaudio`. The check the wiki gives is `pactl info`, whose "Server Name" line should read "PulseAudio (on PipeWire x.y.z)".
- `pipewire-jack` is the equivalent for JACK programs. The metapackage `pipewire-audio` pulls in the usual set.

### Starting it

PipeWire runs as systemd **user** units, with socket activation: it starts when something first asks for sound. To start it at login instead, enable the `pipewire.service`, `pipewire-pulse.service` and `wireplumber.service` user units. A user unit belongs to you, not to the system, so these commands are run without `sudo` and with `systemctl --user`.

### WirePlumber configuration, and a format change

This part has a trap. WirePlumber changed its configuration format in version 0.5, from Lua scripts to `.conf` files in an SPA-JSON syntax, and most older advice online is for the old format. The current rules from the wiki:

- Stock files are in `/usr/share/wireplumber/` and are never edited.
- Your overrides go in `/etc/wireplumber/` (system-wide) or `~/.config/wireplumber/` (per user), as small files in a `wireplumber.conf.d/` directory.
- A file in the user directory beats one with the same name in a lower-priority place, and files inside one directory are read in alphanumeric order.

The Debian machine used for testing had WirePlumber 0.4.17, and it showed the old layout directly: `main.lua.d`, `policy.lua.d` and `bluetooth.lua.d` under `/usr/share/wireplumber`. That is a small, real example of why a 2022 tutorial and a 2026 wiki page disagree. Because that machine had the old version, the `.conf.d` snippets in this section were **not run**.

### Asking the graph

To change anything by rule you first need the name of the thing. The wiki's method: run `wpctl status` to list every object with a numeric ID, then `wpctl inspect ID` to see its properties, such as `node.name`. A rule then matches on that name and sets properties like `node.description` through `update-props`.

The same tool does the everyday jobs. These are the commands the wiki lists for volume keys:

- `wpctl set-volume -l 1.5 @DEFAULT_AUDIO_SINK@ 5%+` raises the volume with a 150% ceiling.
- `wpctl set-volume @DEFAULT_AUDIO_SINK@ 5%-` lowers it.
- `wpctl set-mute @DEFAULT_AUDIO_SINK@ toggle` mutes, and `@DEFAULT_AUDIO_SOURCE@` does the same for the microphone.
- `wpctl get-volume @DEFAULT_AUDIO_SINK@` prints a number between 0 and 1.

The `@DEFAULT_AUDIO_SINK@` form means "whatever is the default output right now", so the command keeps working when you plug in different headphones. When tried here, `wpctl status` without a running server answered `Could not connect to PipeWire` and stopped. That is a useful first test in itself: the client works, and the failure is in reaching the server, which points you at the user units, not at your configuration.

If WirePlumber's saved state is corrupt, the wiki's recovery is to stop the user unit, delete `~/.local/state/wireplumber`, and start it again. That directory also holds per-application volumes, so you lose those.

## Practice: dress the boot and tune the sound

Everything below is for a real Arch machine. None of it was run for this chapter, apart from the hasher. Do it in a virtual machine first, take a snapshot, and keep an installation USB at hand.

1. **Make a safety net.** Copy `/boot/grub/grub.cfg` and `/etc/mkinitcpio.conf` to a dated name in your home directory. Find the key that opens the GRUB menu and confirm that you can edit a kernel line and boot with `plymouth.enable=0` before you install anything.
2. **Add the splash.** Install `plymouth`, add the hook in the position that matches your setup, add `splash` and `quiet` to `GRUB_CMDLINE_LINUX_DEFAULT` in a `grub.d` fragment, choose `spinner` with `plymouth-set-default-theme -R spinner`, regenerate `grub.cfg` and reboot. Press Esc to see the messages underneath.
3. **Break it on purpose.** Boot once with `plymouth.enable=0 disablehooks=plymouth` at the menu, so the recovery path is something you have done and not just read.
4. **Restyle GRUB.** In another fragment, set the graphical terminal, a mode from `videoinfo` and the `starfield` theme. Regenerate and look for the "Found theme" line.
5. **Hash a password.** Run `grub-mkpasswd-pbkdf2` twice with the same password and compare the lines. Do not install the password yet; read the last paragraph of the password section first and decide whether your `/boot` makes it worth anything.
6. **Walk the sound graph.** Run `pactl info` and read the server name, then `wpctl status`, pick a sink ID and run `wpctl inspect` on it. Write down its `node.name`.
7. **Rename a device.** Create a `wireplumber.conf.d/` file in `~/.config/wireplumber/` with a `monitor.alsa.rules` entry that matches your `node.name` and sets a new `node.description`. Restart the `wireplumber.service` user unit and confirm in `wpctl status`.
8. **Track it.** Put the two GRUB fragments and the WirePlumber file in the dotfiles repository from chapter 13, with a note on the one file that lives outside your home directory.

## In the field: what a boot password and a sound server tell an investigator

An examiner looking at a machine reads these layers as evidence. A boot loader password with an unencrypted `/boot` says the owner thought about physical access and stopped halfway, which tells the examiner that the disk itself is probably readable from a live system. A splash hook placed before the encryption hook is a small sign of a deliberately configured system, and the hook order in `mkinitcpio.conf` is one of the first files to check when a machine will not unlock. On the defensive side, the lesson is the one the GRUB page gives: a control that can be bypassed by booting different software is not a control, and an honest security review lists it as a speed bump. A sound server is a smaller lesson but a real one. The wiki says PipeWire asks Flatpak or Wayland for permission before a program may record the microphone or the screen, instead of trusting the `audio` and `video` groups, so permission to record is something you can ask about and revoke. As always, try these on your own machines and on systems you are allowed to inspect.

## Key takeaways: boot polish and the sound stack

- A boot splash runs before the root file system is mounted, so Plymouth must be in the initramfs. Installing the package is not enough; the hook and a rebuild are.
- With an encrypted disk, `plymouth` goes before `encrypt` or `sd-encrypt` in `HOOKS`, and a wrong order can leave you without a proper password prompt. Know `plymouth.enable=0 disablehooks=plymouth` before you need it.
- GRUB can only load a theme it can read at boot, and every change needs `grub-mkconfig` to take effect. The "Found theme" line confirms it.
- `grub-mkpasswd-pbkdf2` produces a salted hash: the same password gives a different line each time. The password stops menu editing, not an attacker who boots a live USB when `/boot` is not encrypted.
- PipeWire moves audio, WirePlumber decides the connections, and `pipewire-alsa`, `pipewire-pulse` and `pipewire-jack` let older programs keep working.
- WirePlumber 0.5 moved from Lua to `.conf` files in `wireplumber.conf.d/`. Check the version before copying a snippet.
- `wpctl status`, then `wpctl inspect ID`, is how you find the name a rule must match.

```quiz
You installed the plymouth package and added splash to the kernel line, but the next boot still shows scrolling text. What is the most likely missing step?
- [ ] Running grub-mkpasswd-pbkdf2 so that GRUB trusts the splash
- [x] Adding the plymouth hook to HOOKS and regenerating the initramfs, since the splash must exist before the root file system is mounted
- [ ] Moving the theme into /boot/grub/themes so that GRUB can display it
> Plymouth runs in early userspace. The package only puts files on disk; the hook and mkinitcpio -P put them inside the image the kernel boots from.
```

```quiz
Your disk is encrypted with the encrypt hook. Where does the plymouth hook go in the HOOKS array?
- [ ] After encrypt, so that the disk is unlocked before anything is drawn
- [ ] Anywhere, because mkinitcpio sorts the hooks by itself
- [x] Before encrypt, so that the password prompt is drawn by something that is already loaded
> The wiki says plymouth must come before encrypt or sd-encrypt. If it comes after, the prompt appears without a splash around it, or may not be shown properly.
```

```quiz
You ran grub-mkpasswd-pbkdf2 twice with the same password and the two lines differ. What does that show?
- [ ] One of the runs failed, because a hash of the same input must always be equal
- [x] A random salt is mixed in each time, so equal passwords give different lines
- [ ] The tool counts how many times it was run and stores the number in the line
> In the test the first four fields were identical and the 128-character salts differed, starting with A358CD9A and 804B40E3. That is intended behaviour.
```

```quiz
GRUB has a password and /boot is not encrypted. An attacker holds a live USB stick and your machine. What does the password protect?
- [ ] Your files, because the password is used as the disk key
- [ ] Nothing at all, even the boot menu can be edited freely
- [x] Only the GRUB menu, not the disk, because the attacker boots their own system and mounts your disk
> The password blocks edits to the menu of your boot loader. A live USB never loads your boot loader, so the disk is readable. Encrypting the disk is chapter 17.
```

```flashcard
Which part of the sound stack opens the valves, and which part is the plumbing?
---
PipeWire is the plumbing: it moves audio and video between programs and devices. WirePlumber is the session manager that decides which stream connects to which device. When sound goes to the wrong output, look at WirePlumber's rules first.
```

```flashcard
Name two ways to get a system back when a Plymouth change hides the disk password prompt.
---
Press Esc to see the boot messages, or edit the kernel line at the GRUB menu and add plymouth.enable=0 together with disablehooks=plymouth to boot once without it. Adding plymouth.use-simpledrm=0 stops the splash from drawing on the wrong monitor.
```

```explain
A friend says: "I put a password on GRUB, so nobody can get into my laptop without it." Explain in your own words what the password does protect, what it does not, and what you would change to make the claim true.
---
The password stops someone from editing the boot menu, for example from adding init=/bin/bash to the kernel line. It does not protect the disk. If /boot and the root file system are not encrypted, an attacker can start a live USB stick, which never loads the laptop's GRUB, and mount the disk to read everything. To make the claim true, encrypt the disk (and /boot, or use a signed boot chain), so that the files are unreadable without the key whatever software is used to boot.
```

```resources
- title: Plymouth, ArchWiki
  url: https://wiki.archlinux.org/title/Plymouth
  source: archwiki
  kind: reference
  why: Hook placement for mkinitcpio, dracut and Booster, kernel parameters, theme selection, ShowDelay and HiDPI, SimpleDRM on UEFI and the troubleshooting list. Read the encryption notes before changing any hook.
  checked: 2026-12-20
- title: GRUB/Tips and tricks, ArchWiki
  url: https://wiki.archlinux.org/title/GRUB/Tips_and_tricks
  source: archwiki
  kind: reference
  why: Graphics mode, background, themes, colours, hidden menu, grub.d drop-ins and password protection with its limits. Some paragraphs carry accuracy banners, so check a change with grub-mkconfig output before trusting it.
  checked: 2026-12-20
- title: PipeWire, ArchWiki
  url: https://wiki.archlinux.org/title/PipeWire
  source: archwiki
  kind: reference
  why: Install, session manager, user units, GUI and terminal tools, ALSA, PulseAudio and JACK compatibility, Bluetooth and the filter chain for audio effects. A long page, so use the headings to jump to what you need.
  checked: 2026-12-20
- title: WirePlumber, ArchWiki
  url: https://wiki.archlinux.org/title/WirePlumber
  source: archwiki
  kind: reference
  why: Configuration file layout for 0.5 and later, how to find a node's properties with wpctl, renaming devices, node priority, volume keys and Bluetooth tips. Check your version, since older Lua advice no longer applies.
  checked: 2026-12-20
- title: wpctl(1), Arch manual pages
  url: https://man.archlinux.org/man/wpctl.1
  source: manpage
  kind: reference
  why: Every wpctl command with its arguments: status, inspect, volume, mute and default devices, including the @DEFAULT_AUDIO_SINK@ shortcuts. Short enough to read in one sitting and it settles questions the wiki leaves open.
  checked: 2026-12-20
- title: Mode setting, Wikipedia
  url: https://en.wikipedia.org/wiki/Mode_setting
  source: wikipedia
  kind: detour
  why: Optional. What it means to set a screen's resolution and refresh rate, and why moving that job into the kernel is what made flicker-free boot screens like Plymouth possible. It explains where early graphics come from.
  checked: 2026-12-20
```
