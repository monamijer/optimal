# The base system: install it, remember the mounts, step inside, name the machine

> Objectives: say what `pacstrap` puts on the new disk and what you still have to choose, explain why `genfstab` writes UUIDs into `/etc/fstab`, use `arch-chroot` and know why some tools do not work inside it, and set the time zone, locale and host name by editing files.
>
> Snapshot: written against the ArchWiki Installation guide, revision 886382 (last edited 28 September 2026), and the manual pages of pacstrap, genfstab and arch-chroot as read on the dates listed in the resources. The live guide always wins: it gives the exact commands, which are not copied here because they change.

At the end of chapter 4 you had a partitioned disk with your filesystems mounted under `/mnt`. It is an empty house. This chapter puts the walls up: the first packages, the file that remembers what is mounted where, and the first settings that make the machine yours. It stops before the machine can boot; that is chapter 6.

## What pacstrap installs

`pacstrap` creates a new system installation from scratch in the directory you give it, here `/mnt`. If you name no packages it installs `base`. The guide's example adds a kernel and firmware: `base`, `linux` and `linux-firmware`. Its manual lists the options; one worth knowing is `-K`, which initializes an empty pacman keyring in the new system, so that package signatures can be checked there (chapter 7 returns to signatures).

Two things surprise newcomers.

**`base` is not the live system.** The guide says so plainly: `base` does not include all the tools from the live installation, and **no configuration** from the live environment is carried over, except the mirror list. The mirror list is the file telling pacman which servers to download from; the guide notes that `pacstrap` copies it to the new system, so it is worth checking before you run the command (the live guide explains how, including the `reflector` tool).

**You choose the rest.** The guide asks you to review this list and install what you need:

- a **kernel** of your choice;
- **CPU microcode** updates (`amd-ucode` or `intel-ucode`), for hardware bug and security fixes;
- **firmware** for devices that `linux-firmware` does not cover;
- userspace utilities for the **filesystems** you use (to create them and to run `fsck`), and for RAID or LVM if you use them;
- software for **networking**: a network manager or a DHCP client, authentication software for Wi-Fi, ModemManager for mobile broadband;
- a **console text editor**, for example `nano`, because you will edit configuration files from the console;
- the packages to read documentation: `man-db`, `man-pages` and `texinfo`.

The guide adds a tip: the first selection only needs to hold what is required to boot, and everything else can be installed or replaced later. In a virtual machine, microcode and firmware can be left out entirely; in a container, even the kernel can. For the VM of chapter 2, a kernel, a network manager, an editor and the manual packages are a sensible first list. Choosing it yourself is the point of the exercise: every package you name is one you can explain.

## Remembering the mounts: genfstab

The mounts you made in chapter 4 vanish at the next boot. A system needs a file that says which filesystems to mount, where, and how: `/etc/fstab`. `genfstab` writes it for you. Its manual says it prints the filesystems it detects below a mount point, in fstab format, to **standard output**; it does not write anything itself. That is why the guide redirects its output into the new system's file, using the `-U` option to name each filesystem by its **UUID**.

Why UUIDs? A name like `/dev/sda2` depends on the order in which the kernel finds disks, and that order can change when you add a disk or a USB stick. A UUID is written into the filesystem when it is created and follows it. The guide calls this persistent block device naming.

Two habits come from this:

1. **Look at the result.** The guide says to check the file and edit it in case of errors. Expect one line per mounted filesystem and one for swap, if you enabled it.
2. **The redirection appends.** The guide's command uses `>>`, which adds to the end of a file. Running it twice writes every line twice, because that is what appending means. If you repeat the step, look at the file first.

## Stepping inside: arch-chroot

So far every command ran in the live system and pointed at `/mnt`. To work **as** the new system, you change root into it. `chroot` makes a directory look like `/` to a program. `arch-chroot` wraps it and, per its manual, makes sure the important functionality is available: it mounts `/dev`, `/proc` and the other API filesystems, and it exposes the live system's `resolv.conf` so name resolution works unless you ask otherwise. The guide runs it with `-S`, which, per the manual, spawns a transient systemd service and lets the service manager handle the namespace and the chroot.

Keep track of where you are: a command typed inside the chroot acts on the new system, and the same command typed outside acts on the live one. `exit` (or Ctrl+d) takes you back to the live system.

One note in the guide explains a rule for the next section: some systemd tools, such as `hostnamectl`, `localectl` and `timedatectl`, **cannot be used inside a chroot**, because they need an active connection to the system bus. That is why the guide sets the time zone, the language and the host name by creating or editing files rather than by calling those tools.

## Configuration is files

You met this idea in the Linux course: the state of a Unix-like system is mostly text files you can read. Setting up the machine is writing a few of them.

**Time.** The time zone is a **symbolic link**: `/etc/localtime` points to a file under `/usr/share/zoneinfo/`, named by area and location (the guide's pattern is `Area/Location`). Then `hwclock --systohc` writes the system time to the hardware clock and generates `/etc/adjtime`. The guide says this assumes the hardware clock is set to UTC. To keep the clock accurate over time, set up a network time client such as `systemd-timesyncd`.

**Language and region.** Two steps. First `/etc/locale.gen`: uncomment the UTF-8 locales you want and run `locale-gen` to build them. A locale is a set of rules for dates, currency, decimal separators and text. Second `/etc/locale.conf`, which sets the `LANG` variable. If you changed the console keyboard layout in chapter 3, make it permanent in `/etc/vconsole.conf` with the `KEYMAP` variable.

**Name.** `/etc/hostname` holds the machine's name on one line. The guide points to RFC 1178 for advice and to hostname(7) for the rules: 1 to 63 characters, lowercase `a` to `z`, digits, and `-`, and it must not start with `-`. Choose a name you can type: you will see it in every prompt.

**Network.** The guide asks you to complete the network configuration of the new system: install suitable software, configure it if needed and enable its systemd unit so that it starts at boot. The live environment's network is gone; the installed system starts with none unless you set one up. Chapter 7 uses this connection again.

## Practice: the base system, then read it back

In the VM, with the live guide open at *Install essential packages* and *Configure the system*, write your choices before you type:

```text
Packages:  kernel ...   microcode ...   firmware ...
           network ...  editor ...      manuals ...
Time:      Area/Location ...
Locale:    LANG=...   (and the line you uncommented in locale.gen)
Hostname:  ...
```

Build it by following the guide up to and including the network step, but **stop before** the initramfs, the root password and the boot loader. Then read each file back instead of trusting it:

```text
# cat /mnt/etc/fstab                   (from the live system)
# readlink /etc/localtime              (inside the chroot)
# grep -v '^#' /etc/locale.gen
# cat /etc/locale.conf /etc/hostname
```

Compare with your plan: one fstab line per filesystem with UUIDs, a link to your time zone, only your chosen locales uncommented, and your host name on one line.

Common mistakes: running `genfstab` twice; forgetting `locale-gen` after editing `locale.gen`; typing a host name with an underscore or capital letters; and leaving the chroot too early, then editing `/etc/...` of the live system instead of `/mnt/etc/...`.

## In the field: the files that describe a machine

Three small files you just wrote say a lot about a system: `/etc/hostname` its name, `/etc/localtime` the time zone its clock is read in, and `/etc/fstab` how its disks are laid out. An administrator reads them to know what they are logging in to; anyone reading timestamps needs the time zone to interpret them. The same habit, reading a system's configuration before touching it, is the first move in administration, security work and incident response.

On your own machine, read-only: add to `machine-card.txt` the host name, the target of `/etc/localtime` and the number of lines in `/etc/fstab` that are not comments. Change nothing, and do the same on other people's systems only when you have permission.

## Key takeaways: the base system

- `pacstrap` builds a system from scratch in `/mnt`; `base` alone is minimal, and you choose the kernel, microcode, firmware, filesystem tools, networking, editor and manuals.
- Nothing from the live configuration carries over except the mirror list.
- `genfstab` prints; the redirection writes. `-U` names filesystems by UUID, which does not change when disk order does. Check the file, and do not append twice.
- `arch-chroot` makes the new system the working root, with `/dev`, `/proc` and name resolution available.
- Tools that need the system bus (`timedatectl`, `localectl`, `hostnamectl`) do not work in a chroot, so these settings are made by editing files.
- The time zone is a symlink, a locale needs `locale-gen`, and a host name has simple rules.
- Read every file back before you continue.

```quiz
Why does the guide run genfstab with the -U option?
- [ ] To make the output shorter
- [x] To identify filesystems by UUID, which stays the same when the order of disks changes
- [ ] To unmount the filesystems after writing the file
> Device names such as /dev/sda2 depend on detection order. A UUID is written into the filesystem and follows it. The guide describes the result as persistent block device naming.
```

```quiz
You ran the genfstab command with >> twice by mistake. What is the likely result?
- [ ] Nothing: genfstab refuses to write twice
- [ ] The second run overwrites the first
- [x] Every line appears twice in /mnt/etc/fstab, because >> appends
> genfstab only prints. The redirection operator >> adds to the end of the file, so repeating the command repeats the lines. Read the file and remove the duplicates.
```

```quiz
Why does the guide set the time zone, locale and host name by editing files instead of using timedatectl, localectl and hostnamectl?
- [ ] Those tools are not installed in the live image
- [ ] Files are always faster to edit
- [x] Those tools need an active connection to the system bus, which a chroot does not have
> The guide's note says some systemd tools cannot be used inside a chroot for this reason. The files they would modify are the same ones you edit by hand.
```

```quiz
What does the time zone setting in /etc/localtime consist of?
- [ ] A text file containing the name of the time zone
- [x] A symbolic link to a file under /usr/share/zoneinfo/
- [ ] A copy of the hardware clock
> The guide creates it with ln -sf pointing at /usr/share/zoneinfo/Area/Location. A symlink means the real data stays in one place and the system reads it from there.
```

```flashcard
What does pacstrap install when you give it no package names, and what does the guide add in its example?
---
It installs base. The guide's example adds a kernel and firmware: base, linux and linux-firmware. Everything else (microcode, filesystem tools, networking, editor, manuals) you choose from the guide's list.
```

```flashcard
Which three files hold the host name, the time zone and the disk mounts of an installed system?
---
/etc/hostname (the name), /etc/localtime (a symlink into /usr/share/zoneinfo) and /etc/fstab (what to mount at boot, by UUID).
```

```explain
In your own words: why do you read /etc/fstab, /etc/localtime and the locale files back after writing them, instead of assuming the commands worked?
---
Each step changes a file that the machine will rely on at boot, and a mistake such as a duplicated fstab line, a missing locale-gen or a link to the wrong zone does not show until later, when it is harder to find. Reading the file back right away, while I know what I intended, turns a vague worry into a quick check and keeps the error in the chapter where I made it.
```

```resources
- title: Installation guide, ArchWiki
  url: https://wiki.archlinux.org/title/Installation_guide
  source: archwiki
  kind: reference
  why: The "Install essential packages" and "Configure the system" sections hold the exact commands, the package list and the notes quoted in this chapter. Keep it open in a second window; it wins over this chapter.
  checked: 2026-12-14
- title: pacstrap(8), install packages to the specified new root directory
  url: https://man.archlinux.org/man/pacstrap.8
  source: manpage
  kind: reference
  why: What pacstrap does, the default of installing base, and options such as -K, -c, -G, -M and -i.
  checked: 2026-12-17
- title: genfstab(8), generate output suitable for addition to an fstab file
  url: https://man.archlinux.org/man/genfstab.8
  source: manpage
  kind: reference
  why: What genfstab prints and the options for naming filesystems by UUID, label or partition identifiers.
  checked: 2026-12-17
- title: arch-chroot(8), enhanced chroot command
  url: https://man.archlinux.org/man/arch-chroot.8
  source: manpage
  kind: reference
  why: What arch-chroot adds to chroot, and what its -S, -N, -u and -r options do.
  checked: 2026-12-17
- title: Chroot
  url: https://en.wikipedia.org/wiki/Chroot
  source: wikipedia
  kind: detour
  why: Where chroot comes from (it dates to Version 7 Unix, and one source says it was added to test the installation and build system), and why it is not a security boundary against a determined root user.
  checked: 2026-11-30
```
