# Disks for Arch: what a layout has to contain

> Objectives: say what an Arch installation needs on its disk and why, plan a layout for a UEFI machine, recognise the steps that destroy data, and check the result with read-only commands.
>
> Snapshot: written against the ArchWiki Installation guide, revision 886382 (last edited 28 September 2026), and the manual pages of fdisk, mkfs.fat and mkswap as read on the dates listed in the resources. The live guide always wins: it gives the exact commands, which are not copied here because they change.

This is the chapter where a mistake costs data, so do it in the virtual machine from chapter 2. Chapter 8 of the Linux course explained disks, partitions, filesystems and mounting. Here we use those ideas to answer one question: what does an Arch system need on its disk before the first package is installed?

## Find the right device first

Disks appear as **block devices** with names such as `/dev/sda`, `/dev/nvme0n1` or `/dev/mmcblk0`. A name alone refers to the whole disk; with a number added it refers to a partition (the fdisk manual says it this way for `/dev/sda` and `/dev/sda1`). In the live environment you identify them with `lsblk` or `fdisk -l`, which only **list** and change nothing. The guide adds that entries ending in `rom`, `loop` or `airootfs` can be ignored, as can `mmcblk*` devices ending in `rpmb`, `boot0` and `boot1`.

```text
# lsblk -f
NAME   FSTYPE FSVER LABEL UUID FSAVAIL FSUSE% MOUNTPOINTS
vda
```

In a VM there is usually one disk and it is empty. On a real machine, check twice that the device you are about to change is the one you mean: partitioning and formatting are the commands the guide's warnings are about.

## What the layout must contain

The guide says a chosen device needs these partitions:

- **One partition for the root directory `/`.** Everything else lives under it unless you mount more partitions.
- **For booting in UEFI mode: an EFI system partition** (ESP). The firmware reads boot loaders from it. Chapter 3 told you which mode the machine booted in, and this is where that answer matters.

The guide's example layout for UEFI with GPT, at the time of writing, adds a swap partition:

| Mounted at | Partition type | Suggested size |
| --- | --- | --- |
| `/boot` | EFI system partition | 1 GiB |
| swap | Linux swap | at least 4 GiB |
| `/` | Linux x86-64 root (`/`) | the remainder, at least 23 to 32 GiB |

Other mount points for the ESP, such as `/efi`, are possible if the boot loader can load the kernel and initramfs from the root volume; chapter 6 returns to this. **Swap** is disk space used when memory runs short. The guide notes that swap can also be a file on a filesystem that supports it, and that disk-based swap can be avoided entirely by setting up swap on zram after the installation. For a 40 GiB VM disk, the table gives you a layout that fits comfortably.

**GPT or MBR.** A UEFI machine uses a GPT partition table; the fdisk manual describes GPT as always a better choice than MBR, especially on modern hardware with a UEFI boot loader. A BIOS machine uses MBR in the guide's second example and needs no ESP.

**Plan before you cut.** The guide advises taking time to plan a long-term scheme, to avoid risky and complicated conversion or re-partitioning later. It also says that if you want LVM, system encryption or RAID, which stack block devices on top of partitions, you create them **now**, before formatting. This course does not use them; chapter 9 mentions encryption again.

## Partitioning, formatting, mounting: three different acts

1. **Partition** with a tool such as `fdisk`, which creates and changes partition tables (GPT, MBR and others). Its manual says you can modify the table before writing it to the device, so review the final table before you write it. Nothing about a disk should surprise you after this step.
2. **Format** each partition with a filesystem. The guide's example uses ext4 for the root (`mkfs.ext4`), `mkswap` for swap and FAT32 for the ESP (`mkfs.fat` with its `-F` option, which accepts 12, 16 or 32). These "mkfs-like" tools overwrite the start of the partition: the `mkswap` manual says it "erases the first partition block to make any previous filesystem invisible", and `mkfs.fat` refuses by default to format a whole device that has partitions.
3. **Mount** the filesystems. The root volume is mounted at `/mnt` first; the remaining mount points are created under `/mnt` and mounted in their hierarchical order, and a swap partition is switched on with `swapon`. The guide says `genfstab` will later detect the mounted filesystems and swap space (chapter 5 uses its output).

The order matters. Only the third step is reversible by a reboot; the first two are not.

**The one rule that protects other systems.** The guide's warning: format the ESP **only if you created it** during partitioning. If the disk already had an ESP, use the existing partition, because reformatting it can destroy the boot loaders of other installed operating systems. In your empty VM this does not happen; on a real machine it is the line that separates a quiet afternoon from a lost one.

## Practice: plan, build, inspect

In the VM, with the live guide's *Partition the disks*, *Format the partitions* and *Mount the file systems* sections open, work in three passes and write down the result of each:

```text
Plan:   disk /dev/...  size ...  table GPT
        1 EFI system partition  1 GiB
        2 Linux swap            4 GiB
        3 Linux root            the remainder
Build:  partition, format, mount, following the live guide
Check:  lsblk -f      # each partition, its filesystem and where it is mounted
        findmnt -R /mnt
```

Compare the `lsblk -f` output with your plan: three partitions on the disk, a `vfat` filesystem on the first, `swap` on the second, `ext4` on the third, and the first and third mounted under `/mnt`. If something differs, stop and fix it before the next chapter. Do not run any command in the guide on a device you have not identified.

Common mistakes: formatting before checking which device is which; skipping the boot mode check and creating a layout for the wrong mode; forgetting to mount the ESP before the next chapter's installation; and mounting in the wrong order, which hides one mount under another.

## In the field: formatting is not erasing

A mkfs-like command makes the old filesystem invisible; it does not scrub the disk. The `mkswap` manual describes it as erasing the first block. Removing data for good is a separate task, and the wiki has a page for it. Recovering evidence from a disk and wiping a disk are therefore different skills, and both depend on understanding partition tables and filesystems.

On your own machine, read-only: record in `machine-card.txt` which disks and partitions the system has, the partition table type, the filesystem of each and where each is mounted. Use `lsblk -f` and `findmnt`; add `fdisk -l` as root if you want the table type. Change nothing.

## Key takeaways: disks for Arch

- Identify the device first with commands that only list: `lsblk`, `fdisk -l`.
- A UEFI install needs a root partition and an EFI system partition; GPT is the table to use on UEFI.
- The guide's example adds swap; sizes are examples at the time of writing.
- Create LVM, encryption or RAID before formatting, not after.
- Partition, format and mount are separate acts; formatting overwrites the start of a partition and mounting follows a fixed order, root first.
- Never format an existing EFI system partition that other systems use.
- Check the result with `lsblk -f` and `findmnt` before moving on.

```quiz
Which partition does a UEFI installation need that a BIOS (MBR) one does not?
- [ ] A swap partition
- [x] An EFI system partition
- [ ] A separate home partition
> The guide lists a root partition for every installation and an EFI system partition for booting in UEFI mode. Swap is part of the example layout, not a requirement.
```

```quiz
The disk already has an EFI system partition used by another operating system. What does the guide say to do?
- [ ] Format it as FAT32 to be sure it is clean
- [x] Use the existing partition and do not format it, because reformatting can destroy other boot loaders
- [ ] Delete it and create a new one
> The warning is explicit: only format the EFI system partition if you created it during the partitioning step.
```

```quiz
In which order do you mount the filesystems for the installation?
- [ ] The ESP first, then the root volume
- [x] The root volume at /mnt first, then the other mount points under /mnt in hierarchical order
- [ ] In any order, because genfstab sorts them
> The root volume must be mounted first so that the other mount points can be created beneath it. genfstab later detects what is mounted.
```

```quiz
What does `fdisk -l` do?
- [ ] Creates a new partition table
- [ ] Formats the partitions it finds
- [x] Prints the partition tables of the given devices and exits
> The manual describes --list as printing the partition tables and exiting, which makes it a safe way to identify devices.
```

```flashcard
What are the three partitions of the guide's UEFI example layout, and what are their types?
---
An EFI system partition (1 GiB, mounted at /boot), a Linux swap partition (at least 4 GiB) and a Linux x86-64 root partition (the rest, at least 23 to 32 GiB, mounted at /). The sizes are the guide's example at the time of writing.
```

```flashcard
What is the difference between partitioning, formatting and mounting?
---
Partitioning writes the partition table (fdisk). Formatting creates a filesystem in a partition and overwrites its start (mkfs.ext4, mkfs.fat, mkswap). Mounting attaches a filesystem to a directory so it can be used, root first.
```

```explain
In your own words: why do you identify the device and plan the layout before running any partitioning or formatting command?
---
Partitioning and formatting overwrite what is on the device I point them at, and I cannot undo them with a reboot. Identifying the device with commands that only list, and planning the layout from the boot mode, means each destructive command is aimed at the right disk and creates what the system needs, such as an EFI system partition only for UEFI. It also lets me compare the result with the plan afterwards.
```

```resources
- title: Installation guide, ArchWiki
  url: https://wiki.archlinux.org/title/Installation_guide
  source: archwiki
  kind: reference
  why: The "Partition the disks", "Format the partitions" and "Mount the file systems" sections hold the exact commands and the warnings quoted in this chapter. Keep it open in a second window; it wins over this chapter.
  checked: 2026-12-14
- title: fdisk(8), manipulate disk partition table
  url: https://man.archlinux.org/man/fdisk.8.en
  source: manpage
  kind: reference
  why: What fdisk does, the difference between GPT and MBR, the -l option and how device names refer to disks and partitions.
  checked: 2026-12-17
- title: mkfs.fat(8), create an MS-DOS FAT filesystem
  url: https://man.archlinux.org/man/mkfs.fat.8.en
  source: manpage
  kind: reference
  why: How the FAT size is chosen (the -F option), labels, and why it refuses to format a whole device that has partitions. FAT32 is the filesystem of the EFI system partition.
  checked: 2026-12-17
- title: mkswap(8), set up a Linux swap area
  url: https://man.archlinux.org/man/mkswap.8.en
  source: manpage
  kind: reference
  why: What mkswap writes, why it erases the first block of the device, and where to read the restrictions on swap files.
  checked: 2026-12-17
- title: GUID Partition Table
  url: https://en.wikipedia.org/wiki/GUID_Partition_Table
  source: wikipedia
  kind: detour
  why: How a GPT disk is laid out, the protective MBR kept for older tools, the backup header at the end of the disk and how the limits differ from MBR.
  checked: 2026-12-14
```
