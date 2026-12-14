# From power button to login prompt

> Objectives: name the stages of a Linux boot in order, say what the firmware, the boot loader, the kernel, the initramfs and init each do, and tell whether a machine booted in UEFI or BIOS mode.

## The chain

Booting is a relay race. Each stage does a little work and hands control to the next:

```text
power on -> firmware (BIOS or UEFI) -> boot loader -> kernel + initramfs -> init (systemd, PID 1) -> targets -> login
```

On a systemd system the bootup(7) manual page gives the same order: the firmware does minimal hardware initialization and hands control to a boot loader; the boot loader starts the kernel; the kernel mounts an in-memory filesystem, the initramfs, which finds the real root filesystem; and the initramfs hands over to the system manager, systemd, which starts the services.

## Firmware: BIOS and UEFI

The firmware is the first code to run. **BIOS** is the older design. On a PC it runs a power-on self-test, then looks for a bootable device, and the first stage of the boot loader sits in the disk's **MBR**. **UEFI** is the specification that replaces BIOS; it can still offer BIOS compatibility through a mode called CSM. Intel developed the original EFI, then handed the work to the UEFI Forum, which released UEFI 2.0 in January 2006.

A UEFI machine looks for boot loaders and other UEFI applications in the **EFI system partition** (ESP), a partition formatted as FAT, usually FAT32. UEFI works with GPT disks, which you met in the last chapter. **Secure Boot** is a UEFI feature that blocks drivers and boot loaders that do not carry an acceptable digital signature.

To find out which mode your machine used, run this on a system that has booted:

```text
$ cat /sys/firmware/efi/fw_platform_size
64
```

`64` means a 64-bit UEFI, `32` a 32-bit UEFI, and "No such file or directory" means the system may have booted in BIOS (or CSM) mode.

## The boot loader

The **boot loader** finds the kernel, and usually an initramfs, loads them into memory and starts the kernel. GRUB and systemd-boot are two common boot loaders. The boot loader also passes the kernel a **command line**: a list of parameters such as which root filesystem to use. GRUB lets you edit these at start-up, and a running system shows them in `/proc/cmdline`. On EFI systems, the firmware may load the kernel directly without a separate boot loader, as bootup(7) notes.

## The kernel and the initramfs

The kernel decompresses itself, sets up memory and basic hardware, and then needs the **root filesystem**. The kernel cannot always reach it alone: the drivers it needs may be modules, and the root may sit on RAID, LVM, the network or an encrypted partition. So the boot loader also loads an **initramfs**, an initial root filesystem in memory, sometimes called "early user space". It contains the tools and modules needed to find and prepare the real root. When that is done, the system **switches root**: the real root filesystem takes over, and the temporary one disappears.

## Init, services and targets

The kernel then starts the first user-space process, **init**, which always has PID 1, the process you met in the processes chapter. On most distributions it is systemd. It mounts the remaining filesystems, probes the rest of the hardware and starts services as units. systemd works towards a **default target**, usually an alias for `multi-user.target` (a text system) or `graphical.target` (with a graphical login). The order is: `sysinit.target`, then `basic.target`, then `multi-user.target` and `graphical.target`.

## Practice: read your own boot

Read only. These commands change nothing.

```text
$ cat /proc/cmdline
$ ls /sys/firmware/efi
$ ls -ld /boot
$ ls /boot
$ uname -r
$ sudo dmesg | head -n 5
$ journalctl -b | head -n 5
```

`/proc/cmdline` shows the kernel command line. `/sys/firmware/efi` exists only on a machine booted through UEFI. `/boot` usually holds the kernel and initramfs files, and its names carry the kernel release that `uname -r` prints. `dmesg` prints kernel messages since the boot (it may need `sudo`), and `journalctl -b` shows the boot log on a systemd system. Your outputs will differ, so none is shown.

Do not edit boot loader files on a machine you rely on. A mistake there can make it unbootable; the Arch Linux course installs a boot loader inside a virtual machine.

## In the field: a chain of trust

Every stage starts the next, so whoever controls an early stage controls everything after it. That is why Secure Boot exists, and why people who assess a system look at the boot path: who can write to `/boot` and the ESP, what the kernel command line contains, and whether the initramfs is the one the distribution made. Add to your `machine-card.txt`: your boot mode, the output of `cat /proc/cmdline`, and the owner and permissions of `/boot` from `ls -ld /boot`. Use only your own machine or virtual machine.

## Key takeaways: booting

- The stages are firmware, boot loader, kernel with initramfs, then init as PID 1 and the targets.
- UEFI replaces BIOS; it boots from the EFI system partition (FAT) and works with GPT; Secure Boot checks signatures.
- The boot loader loads the kernel and initramfs and passes the kernel command line, visible in `/proc/cmdline`.
- The initramfs holds the drivers and tools needed to reach the real root filesystem, then the system switches root.
- A missing `/sys/firmware/efi` suggests BIOS (or CSM) mode.
- Each stage trusts the previous one, which makes the boot path a security topic.

```quiz
Which order of stages is correct for a normal Linux boot?
- [ ] Boot loader, firmware, init, kernel
- [x] Firmware, boot loader, kernel with initramfs, init
- [ ] Kernel, firmware, boot loader, init
> Firmware starts first and hands over to a boot loader, which loads the kernel and the initramfs; the kernel then starts init as PID 1.
```

```quiz
Why is an initramfs often needed?
- [ ] To store the user's home directory
- [x] To provide the drivers and tools the kernel needs to reach the real root filesystem, for example on RAID, LVM or an encrypted partition
- [ ] To replace the boot loader
> The kernel often cannot read the real root filesystem alone, so a small in-memory root prepares it and then the system switches to the real root.
```

```quiz
`cat /sys/firmware/efi/fw_platform_size` prints "No such file or directory". What does this suggest?
- [ ] The machine booted in 64-bit UEFI mode
- [x] The system may have booted in BIOS (or CSM) mode
- [ ] The disk uses GPT
> The file exists when the system booted through UEFI and holds 64 or 32. Without it, the system may be in BIOS or CSM mode.
```

```quiz
What does Secure Boot do?
- [ ] Encrypts the root filesystem
- [x] Blocks UEFI drivers and boot loaders that lack an acceptable digital signature
- [ ] Prevents users from running sudo
> Secure Boot checks digital signatures of what the firmware loads, which protects the early stages of the boot.
```

```flashcard
What is the EFI system partition?
---
The partition where a UEFI machine finds boot loaders and other UEFI applications. It is formatted as FAT, usually FAT32.
```

```flashcard
Which process starts first in user space, and who starts it?
---
init, always with PID 1, is started by the kernel. On most distributions it is systemd.
```

```explain
In your own words: describe what happens between pressing the power button and seeing a login prompt.
---
The firmware (BIOS or UEFI) initializes the hardware and hands control to a boot loader. The boot loader loads the kernel and an initramfs into memory and passes the kernel command line. The kernel starts, and the initramfs finds and prepares the real root filesystem, then the system switches root. The kernel starts init as PID 1, usually systemd, which mounts the remaining filesystems and starts the services needed to reach the default target, and then the login prompt appears.
```

```resources
- title: bootup(7), system bootup process
  url: https://man7.org/linux/man-pages/man7/bootup.7.html
  source: manpage
  kind: reference
  why: The stages of a systemd boot in order, how the initrd hands over to the system manager, and the order of sysinit.target, basic.target and the default targets.
  checked: 2026-12-14
- title: Booting process of Linux
  url: https://en.wikipedia.org/wiki/Linux_boot_process
  source: wikipedia
  kind: tutorial
  why: The same path told from firmware to init, including the BIOS and MBR side and the role of the initramfs as early user space.
  checked: 2026-12-14
- title: Initial ramdisk
  url: https://en.wikipedia.org/wiki/Initial_ramdisk
  source: wikipedia
  kind: reference
  why: Why a temporary root in memory is needed (modules, RAID, LVM, encryption) and how initrd and initramfs differ in the handover.
  checked: 2026-12-14
- title: UEFI
  url: https://en.wikipedia.org/wiki/Extensible_Firmware_Interface
  source: wikipedia
  kind: reference
  why: What UEFI replaces, the EFI system partition, Secure Boot and the relation with GPT. Read the first sections.
  checked: 2026-12-14
- title: LinuxBoot
  url: https://en.wikipedia.org/wiki/LinuxBoot
  source: wikipedia
  kind: detour
  why: A project that replaces most of a UEFI firmware's driver stage with a Linux kernel, so that the first code that runs is Linux. It began at Google and became a Linux Foundation project in 2018.
  checked: 2026-12-14
```
