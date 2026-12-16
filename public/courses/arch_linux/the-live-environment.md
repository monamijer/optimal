# The live environment: what to check before you touch a disk

> Objectives: explain what a live environment is, name the four checks to make before partitioning and why each one matters, and know where to find the exact commands.
>
> Snapshot: written against the ArchWiki Installation guide, revision 886382 (last edited 28 September 2026). The live guide always wins: it gives the exact commands, which are not copied here because they change.

Start the virtual machine from chapter 2 with the ISO attached. In the boot menu you choose the entry named **Arch Linux install medium** (or, for a netboot image, a nearby mirror and then **Boot Arch Linux**). You arrive logged in as `root` on the first virtual console. This is a **live environment**: a complete system running from the image, with the tools needed to install another one.

Two facts about it shape everything that follows. It is **temporary**: what you configure here does not become part of the installed system, except the mirror list that a later step copies over. And it is **not your installed system**: services that work out of the box here (networking, time synchronization) will have to be set up again on the machine you install. Switching to another console with `Alt` and an arrow key lets you read documentation next to the installer.

This chapter does not list the commands. It explains four checks, in the order that makes sense, and the live guide's *Pre-installation* section gives the commands for each. Do each check in the VM, with the guide open in a second window.

## 1. The keyboard layout

The console starts with a US layout. If yours is different, characters will not be where you expect: a mistyped `/` or a wrong character in a password is hard to notice and easy to avoid. The guide names the tools to list layouts, to load one (`loadkeys`) and to set a larger console font (`setfont`) for high-resolution screens. Do this first, so that everything you type afterwards is what you meant.

## 2. The boot mode: UEFI or BIOS

Chapter 2 chose UEFI with GPT. Check that the machine really booted that way, because the answer decides which partitions you create in the next chapter: a UEFI system needs an EFI system partition, a BIOS one does not.

The kernel exposes this under `/sys/firmware/efi`. The guide's *Verify the boot mode* section shows the exact file to read and how to interpret it: a value for a 64-bit or a 32-bit UEFI firmware (the 32-bit one limits your choice of boot loader), and a missing file, which suggests the system booted in BIOS (or CSM) mode. If the mode is not the one you wanted, change it in the firmware settings (in a VM, the settings of the VM) and boot again. You can try the idea on any Linux system you own: `ls /sys/firmware/efi` succeeds only if that machine booted in UEFI mode.

## 3. The network

The installer downloads packages, so a connection is needed before you go on. The live image comes with its network tools configured and enabled: addresses are normally assigned automatically (DHCP) on Ethernet, Wi-Fi and mobile interfaces. The guide lists the steps: make sure the interface is listed and enabled (`ip link`), connect (a cable needs nothing; Wi-Fi uses `iwctl`; mobile broadband uses `mmcli`), configure an address if DHCP is not enough, and test with `ping`.

```text
# ip -br link
lo               UNKNOWN        00:00:00:00:00:00 <LOOPBACK,UP,LOWER_UP>
enp0s3           UP             52:54:00:12:34:56 <BROADCAST,MULTICAST,UP,LOWER_UP>
# ping -c 3 ping.archlinux.org
```

Your interface names and addresses will differ. An interface that shows `DOWN` is not enabled or connected; one that is missing has no driver, or the VM has no network device. Do not go on until the `ping` works. Remember that this network setup is the live image's: the installed system will need its own (chapter 7).

## 4. The clock

The live system needs accurate time. A clock that is wrong makes package signature verification fail and TLS certificates look invalid, and the resulting errors point at the wrong cause. A time service is enabled in the live environment and synchronizes the clock once the network is up; `timedatectl` shows whether it has. Check it after the network, not before.

## Practice: the four checks, in order

In the VM, with the live guide open, do the four checks and write down the result of each in your own notes (the live system is temporary):

```text
keyboard layout: ...
boot mode: UEFI 64-bit / UEFI 32-bit / BIOS
interface and address: ...
ping ping.archlinux.org: works / fails
clock synchronized: yes / no
```

Common mistakes: loading a keymap and not noticing that the font is unreadable on a large screen; ignoring a missing UEFI interface; moving on with a `ping` that fails; and blaming the network for a certificate error that a wrong clock explains.

## In the field: first look at an unknown machine

Which firmware? Which interfaces? Is the clock right? Those are the first questions of a technician at an unfamiliar machine, and of someone responding to an incident, where a wrong clock spoils log timelines. A live system is also the usual tool for rescuing a machine whose own system will not start (chapter 9).

Run the three machine checks on your own computer and compare it with the VM: does `ls /sys/firmware/efi` succeed, which interfaces exist (`ip -br link`), and what does `timedatectl` say. Put the answers next to each other in your notes.

## Key takeaways: the live environment

- A live environment is a temporary system booted from the image; it is not the system you install, and little carries over.
- Check four things first: keyboard layout, boot mode, network, clock.
- The boot mode decides whether you need an EFI system partition.
- The live image has networking and time synchronization ready; the installed system does not until you set them up.
- A wrong clock causes signature and TLS errors that look like network problems.
- This chapter explains; the live guide gives the exact commands, and wins if they differ.

```quiz
What does a missing `/sys/firmware/efi` on the live system suggest?
- [ ] The network is down
- [x] The system probably booted in BIOS (or CSM) mode, not UEFI
- [ ] The keyboard layout is wrong
> That interface exists only when the firmware is UEFI. If it is missing, the machine probably booted in BIOS mode, which changes the partitions you need.
```

```quiz
Why does the live system need an accurate clock?
- [ ] To name the partitions
- [x] A wrong clock makes package signature verification fail and TLS certificates look invalid
- [ ] Because the keyboard layout depends on it
> The installation guide says accurate time prevents signature verification failures and TLS errors. A time service synchronizes it once the network is up.
```

```quiz
What carries over from the live environment to the installed system?
- [ ] Everything you configured as root
- [x] Almost nothing: the guide says no configuration is carried over except the mirror list
- [ ] Only the keyboard layout
> The live image is temporary. The mirror list is copied by a later step, which is why networking and the keymap are set up again for the installed system.
```

```quiz
This chapter does not list commands. Why?
- [ ] Because the commands are secret
- [x] Because the live guide changes and our copy would silently become wrong; the guide wins
- [ ] Because the commands are the same on every distribution
> The wiki changes continuously and Optimal cannot follow it day and night, so the course explains the steps and points to the guide for the commands.
```

```flashcard
Which four checks come before partitioning in the live environment, and why in that order?
---
Keyboard layout (so you type what you mean), boot mode (decides the partitions), network (packages are downloaded), clock (signatures and TLS need it, and it can only sync once the network is up).
```

```flashcard
What does the boot-mode check tell you, and what does a missing UEFI interface suggest?
---
It tells you whether the machine booted in UEFI mode (and with a 64-bit or 32-bit firmware). A missing `/sys/firmware/efi` suggests BIOS or CSM mode, which means no EFI system partition is needed.
```

```explain
In your own words: why check the boot mode before creating any partition?
---
The boot mode decides what the disk needs: UEFI needs an EFI system partition and a GPT layout in the course's example, while BIOS needs a different arrangement. If I partitioned for one mode and booted in the other, the installed system could not start. Checking first costs one command and prevents repartitioning later.
```

```resources
- title: Installation guide, ArchWiki
  url: https://wiki.archlinux.org/title/Installation_guide
  source: archwiki
  kind: reference
  why: The "Boot the live environment" and "Pre-installation" sections hold the exact commands for the four checks. Keep it open in a second window; it wins over this chapter.
  checked: 2026-12-14
- title: ip(8), show and manipulate routing, devices and tunnels
  url: https://man7.org/linux/man-pages/man8/ip.8.html
  source: manpage
  kind: reference
  why: The manual for the command used to list and check interfaces; the Linux fundamentals course used it too.
  checked: 2026-12-15
- title: LinuxBoot
  url: https://en.wikipedia.org/wiki/LinuxBoot
  source: wikipedia
  kind: detour
  why: What happens when firmware itself runs a Linux kernel: a look at the boot chain from a direction the installation guide never mentions.
  checked: 2026-12-14
```
