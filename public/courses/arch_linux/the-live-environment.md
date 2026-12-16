# The live environment: keyboard, boot mode, network and clock

> Objectives: log in to the installation image, set a keyboard layout, check whether the machine booted in UEFI or BIOS mode, get a working network connection and confirm the clock.

Start the virtual machine from chapter 2 with the ISO attached. In the boot menu choose **Arch Linux install medium** and press Enter. If you booted a netboot image instead, pick a mirror near you and then **Boot Arch Linux**. The ISO uses systemd-boot for UEFI and syslinux for BIOS; pressing `e` or `Tab` in its menu lets you edit the boot parameters.

You arrive logged in as `root` on the first virtual console, at a Zsh prompt. This is a **live environment**: a complete system running from the image, with the tools needed to install another one. To open another console, for example to read documentation next to the installer, use `Alt` with an arrow key. `nano`, `vim` and `mcedit` are there to edit files. The installation image is not your installed system: nothing you configure here carries over, except the mirror list that a later step copies.

## Keyboard layout and font

The default console keymap is US. List the layouts with `localectl list-keymaps` and set one with `loadkeys`. For a German layout:

```text
# loadkeys de-latin1
```

Console fonts live in `/usr/share/kbd/consolefonts/`. Set one with `setfont`, leaving out the path and the extension; for a high-resolution screen the guide uses `setfont ter-132b`. If the screen is a HiDPI one that was not detected, the boot parameter `fbcon=font:TER16x32` also helps.

## Which firmware booted this machine?

Chapter 2 chose UEFI. Check that the machine did boot that way, because the answer decides which partitions you create:

```text
# cat /sys/firmware/efi/fw_platform_size
```

- `64`: UEFI mode on a 64-bit x64 UEFI. This is the expected result.
- `32`: UEFI mode on a 32-bit IA32 UEFI. It works, but limits your choice of boot loader to those that support mixed mode booting.
- `No such file or directory`: the system may have booted in BIOS (or CSM) mode.

If the mode is not the one you wanted, fix it in the machine's firmware settings (in a VM, the settings of the VM), then boot again.

## The network

The installer downloads packages, so you need a connection before you continue. In the live environment `systemd-networkd`, `systemd-resolved`, `iwd` and `ModemManager` are preconfigured and enabled. That will **not** be the case on the installed system, so you will set up networking again later (chapter 8). The steps:

1. Make sure your interface is listed and enabled: `ip link`. For wireless and mobile broadband, check with `rfkill` that the card is not blocked.
2. Connect. Ethernet: plug in the cable (a VM usually has a virtual one already). Wi-Fi: authenticate with `iwctl`. Mobile broadband: connect with the `mmcli` tool.
3. Configuration: DHCP, which assigns the address and the DNS servers, should work out of the box on Ethernet, Wi-Fi and mobile interfaces. For a static address, the guide points to the network configuration page of the ArchWiki.
4. Test it with `ping ping.archlinux.org`.

Here is what step 1 looks like. Your names and addresses will differ:

```text
# ip -br link
lo               UNKNOWN        00:00:00:00:00:00 <LOOPBACK,UP,LOWER_UP>
enp0s3           UP             52:54:00:12:34:56 <BROADCAST,MULTICAST,UP,LOWER_UP>
```

If an interface appears but shows `DOWN`, it is not enabled or not connected. If no interface appears, the machine has no driver for it or the VM has no network device attached.

## The clock

The live system needs accurate time to prevent package signature verification failures and TLS certificate errors. `systemd-timesyncd` is enabled by default in the live environment and synchronizes the time once a connection to the internet exists. Check it with `timedatectl`. A clock that is wrong by hours or years is a common reason for confusing download and signature errors, so look at it before blaming the network.

## Practice: five checks, in order

In the VM, run and write down the result of each, in your own notes (the live system is temporary):

```text
# localectl list-keymaps | head        # pick your layout
# loadkeys YOUR-KEYMAP
# cat /sys/firmware/efi/fw_platform_size
# ip -br link
# ping -c 3 ping.archlinux.org
# timedatectl
```

Common mistakes: running `cat` on the boot-mode file and ignoring `No such file or directory` (you are probably in BIOS mode); forgetting to enable a Wi-Fi interface; and moving on with a `ping` that fails. Do not continue until the ping works and the clock is right.

## In the field: first look at an unknown machine

Doing these checks first is how a technician opens an unfamiliar machine: which firmware, which interfaces, is the clock right? The same habit helps when you answer a security incident, because a wrong clock spoils log timelines and breaks TLS. A live system is also the usual tool for rescuing a machine whose own system will not start (chapter 13).

Do the exercise on the Arch VM, and on your own computer: note the boot mode (on Linux, `ls /sys/firmware/efi` exists only in UEFI mode), the interface names and whether the clock is synchronized. Compare the two.

## Key takeaways: the live environment

- The ISO boots a live system that logs you in as `root`; what you configure there does not carry to the installed system.
- `loadkeys` sets the keyboard layout and `setfont` the console font.
- `cat /sys/firmware/efi/fw_platform_size` prints `64` or `32` in UEFI mode, and `No such file or directory` means BIOS or CSM mode.
- Check the interface with `ip link`, connect with Ethernet, `iwctl` for Wi-Fi or `mmcli` for mobile broadband, and test with `ping`.
- The live image has DHCP and a time service ready; the installed system does not, until you set them up.
- A wrong clock causes signature and TLS errors.

```quiz
`cat /sys/firmware/efi/fw_platform_size` prints `No such file or directory`. What does it suggest?
- [ ] The system booted in UEFI mode with a 32-bit firmware
- [x] The system may have booted in BIOS or CSM mode
- [ ] The disk is not detected
> The file exists in UEFI mode and contains 64 or 32. Without it, the system may have booted in BIOS (CSM) mode.
```

```quiz
Why does the live system need an accurate clock?
- [ ] To name the partitions
- [x] To avoid package signature verification failures and TLS certificate errors
- [ ] Because the keyboard layout depends on it
> The installation guide says accurate time prevents signature verification failures and TLS errors. systemd-timesyncd synchronizes it once the network is up.
```

```quiz
Which tool authenticates to a Wi-Fi network in the live environment?
- [ ] `loadkeys`
- [ ] `rfkill`
- [x] `iwctl`
> `iwctl` is used to authenticate to a wireless network. `rfkill` checks that the card is not blocked, and `loadkeys` sets the keyboard.
```

```quiz
What carries over from the live environment to the installed system?
- [ ] Everything you configured as root
- [x] Almost nothing: the guide says no configuration is carried over except /etc/pacman.d/mirrorlist
- [ ] Only the keyboard layout
> No configuration, except the mirror list, is carried over, which is why networking and the keymap are set up again for the installed system.
```

```flashcard
What do the three results of the boot-mode check mean?
---
64: UEFI mode, 64-bit firmware. 32: UEFI mode, 32-bit firmware (limits the boot loader choice). No such file or directory: probably BIOS or CSM mode.
```

```flashcard
What are the steps to get online in the live environment?
---
Check the interface with `ip link` (and `rfkill` for wireless), connect (cable, `iwctl` for Wi-Fi, `mmcli` for mobile), rely on DHCP or configure a static address, then test with `ping ping.archlinux.org`.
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
  why: The "Boot the live environment" and "Pre-installation" sections cover everything in this chapter, in the same order: keymap, boot mode, network, clock.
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
