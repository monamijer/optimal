# From disk to directory: partitions, filesystems and mounting

> Objectives: describe the layers between a physical disk and a directory, read the output of `lsblk`, write a correct `/etc/fstab` line, and practise safely on an image file.

## Devices that store blocks

Disks appear as **block devices**, special files in `/dev`. Their names depend on the hardware and the driver: `/dev/sda` for many SATA and USB disks, `/dev/nvme0n1` for NVMe drives, `/dev/mmcblk0` for SD cards, `/dev/vda` in many virtual machines. `lsblk` lists them as a tree, reading the kernel's sysfs and the udev database. Its manual says the default output "is subject to change", so scripts should name their columns with `--output`; `lsblk -f` adds the filesystem type, label, UUID, free space and mount points. By default it hides empty devices.

```text
$ lsblk -o NAME,SIZE,TYPE,FSTYPE,MOUNTPOINTS
```

Names are not stable: the fstab manual states that "the device names of disk partitions are unstable". Keep that in mind for the file at the end of this chapter.

## The layers

Between a blank disk and a file you can open there are four layers:

1. The **partition table** divides the disk into **partitions**.
2. Each partition can hold a **filesystem**, the structure that stores files and directories.
3. The filesystem is **mounted** at a directory, which attaches it to the file tree you met in chapter 2.
4. Optionally, a **swap** area gives the kernel disk space to use when memory runs low.

## Partition tables: MBR and GPT

Two formats are in use:

- **MBR**, the older one, limits a disk to 2 TiB with 512-byte sectors and allows four primary partitions (the others are workarounds).
- **GPT** is part of the UEFI standard. It supports more than four primary partitions and 64-bit block addresses, which allows disks of 8 ZiB with 512-byte sectors. It keeps a **protective MBR** at the start so old tools do not mistake the disk for empty, and a **backup header** at the end of the disk. Each partition has a type GUID and a unique GUID.

Which one a machine uses ties to how it boots, which is the subject of the next chapter. For now, remember that new systems on UEFI use GPT.

## Filesystems

A filesystem is created on a partition with a tool named `mkfs.TYPE`, for example `mkfs.ext4`. The common choices are **ext4**, the long-standing default on many distributions, **xfs** and **btrfs**; an **EFI system partition** on a UEFI machine is formatted as FAT32 (`mkfs.fat -F 32`).

ext4 is a **journaling** filesystem. Updating a filesystem takes several separate writes, so a crash or power failure in the middle could leave it inconsistent. A journaling filesystem first records the planned changes in a log, the journal, and applies them afterwards. After a crash, recovery replays the journal instead of scanning the whole disk with `fsck`, which can take a long time.

**Creating a filesystem erases what was on the partition.** `mkfs`, `dd` and partitioning tools do not ask twice. Before any of them, identify the target with `lsblk` and read the size and the mount points. The lab below practises on a file for that reason.

## Mounting

`mount` "serves to attach the filesystem found on some device to the big file tree", and `umount` detaches it. Plain `mount` lists what is mounted; `findmnt` shows the same as a tree, and `df -h` shows the space used. Useful mount options include `ro` (read-only), `noexec` (do not run binaries from it), `nosuid` (ignore the setuid and setgid bits you met in the permissions chapter) and `nodev` (do not interpret device files).

## `/etc/fstab`: what gets mounted at boot

`/etc/fstab` describes the filesystems the system mounts. Each line has six fields, separated by spaces or tabs:

```text
# fs_spec                                fs_file  fs_vfstype  fs_mntops  fs_freq  fs_passno
UUID=7600bc45-0771-4768-8aae-07e46f79bd21  /        ext4        defaults   0        1
UUID=0c1e5a3a-1b2f-4d6e-9a41-5d2c8e0a77aa  none     swap        defaults   0        0
```

1. **fs_spec**: what to mount: a device, or `LABEL=`, `UUID=`, `PARTUUID=` or `PARTLABEL=`. The manual recommends `LABEL=` or `UUID=` because device names can change.
2. **fs_file**: the mount point; for swap it is `none`.
3. **fs_vfstype**: the filesystem type (`ext4`, `xfs`, `swap`...).
4. **fs_mntops**: mount options; `defaults` means the usual set (typically `rw, suid, dev, exec, auto, nouser, async`).
5. **fs_freq**: used by the `dump` backup tool to decide what to dump; it defaults to 0 when absent.
6. **fs_passno**: the order of `fsck` at boot: 0 means not checked, 1 is for the root filesystem, 2 for the others.

`noauto` keeps a filesystem out of `mount -a`, and `nofail` stops the boot from complaining if the device is missing. A mistake in `/etc/fstab` can stop a machine from booting normally, so test with `mount -a` before you restart. The UUIDs above are examples; find your own with `lsblk -f`.

## Swap

Swap is disk space the kernel can use when memory is full, as a partition or a file. You prepare it with `mkswap` and enable it with `swapon`. In `/etc/fstab` it has type `swap` and mount point `none`.

## Practice: build a disk out of a file

A regular file can stand in for a disk. Nothing here touches a real device. You need `sudo` (or a root shell) only for the `mount` steps.

```text
$ cd ~/lab
$ truncate -s 64M disk.img
$ mkfs.ext4 -q -F -L labdisk disk.img
$ file -s disk.img
disk.img: Linux rev 1.0 ext4 filesystem data, UUID=..., volume name "labdisk" ...
$ mkdir mnt
$ sudo mount -o loop disk.img mnt
$ findmnt mnt
TARGET SOURCE     FSTYPE OPTIONS
.../mnt /dev/loop1 ext4   rw,relatime
$ echo hello | sudo tee mnt/hello.txt
$ ls mnt
hello.txt  lost+found
$ df -h mnt
$ sudo umount mnt
$ fallocate -l 16M swap.img
$ chmod 600 swap.img
$ mkswap swap.img
Setting up swapspace version 1, size = 16 MiB (16773120 bytes)
```

`-F` makes `mkfs.ext4` accept a regular file instead of a device, and `-o loop` lets the kernel treat the file as a disk. The `loop` device number and the other values vary. Notice two things: `lost+found` is created by `mkfs.ext4` itself, and `mkswap` refuses a sparse file made with `truncate` ("contains holes"), which is why the swap file is made with `fallocate`. Do **not** enable the swap file with `swapon` on a machine you rely on unless you know what you are doing.

## In the field: work on a copy

Investigators do not examine the original disk of a machine if they can avoid it: a common practice is to make an **image**, a file holding the disk's content, and to analyse the copy, so the original stays as it was. The lab shows the first half of that skill: a disk image is just a file, and tools can read it. Examine yours without mounting it:

```text
$ dumpe2fs -h disk.img 2>/dev/null | grep -E 'volume name|UUID|features'
$ blkid disk.img
```

`dumpe2fs -h` prints the filesystem's header and shows the journal in the features (`has_journal`), and `blkid` prints its label, UUID and type. Add the output of `lsblk -f` on your own machine to your `machine-card.txt`. Then look at your `/etc/fstab` with `cat /etc/fstab` and, for each line, name the mount point and the options. Mount options such as `nosuid` and `noexec` on a shared or removable filesystem are a security measure; see whether yours use any. Work only on your own machine or images you made.

## Key takeaways: disks and filesystems

- Disks are block devices in `/dev`; `lsblk` lists them, and names such as `/dev/sda` can change.
- The layers are: partition table, partitions, filesystems, then mounts (and swap).
- GPT is part of UEFI and removes MBR's 2 TiB and four-partition limits; the EFI system partition is FAT32.
- ext4 is journaling: it logs changes first, so recovery replays the journal instead of scanning the whole disk.
- `mkfs`, `dd` and partitioning tools destroy data: identify the target with `lsblk`, and practise on an image file.
- `/etc/fstab` has six fields; prefer `UUID=` or `LABEL=` to device names; test with `mount -a`.
- Mounting with `nosuid`, `noexec` or `ro` limits what a filesystem can do.

```quiz
Why does the fstab manual recommend UUID= or LABEL= instead of /dev/sdb1?
- [ ] They load faster at boot
- [x] Device names can change when hardware detection order changes, but a UUID or label identifies the filesystem
- [ ] /dev/sdb1 cannot be used in fstab
> The manual calls device names of disk partitions unstable and strongly recommends identifiers such as UUID or LABEL.
```

```quiz
Which statement about MBR and GPT is correct?
- [ ] MBR supports disks of 8 ZiB; GPT is limited to 2 TiB
- [x] GPT is part of the UEFI standard and goes beyond MBR's 2 TiB limit (with 512-byte sectors) and four primary partitions
- [ ] They are the same format with different names
> With 512-byte sectors, MBR is limited to 2 TiB and four primary partitions. GPT uses 64-bit addresses and supports many more partitions.
```

```quiz
What does a journaling filesystem such as ext4 do that makes crash recovery faster?
- [ ] It keeps two complete copies of the disk
- [x] It logs planned changes in a journal first, so recovery replays the journal instead of scanning the whole disk
- [ ] It never writes to the disk until you unmount it
> Without a journal, repair usually needs a full scan such as fsck; with one, the logged changes are replayed.
```

```quiz
Why does the lab build a filesystem on `disk.img` instead of a real partition?
- [ ] Because ext4 cannot be created on real disks
- [x] Because `mkfs` erases its target, and a regular file cannot harm real data
- [ ] Because partitions cannot be mounted
> Creating a filesystem overwrites what was there. Practising on a file removes the risk of picking the wrong device.
```

```flashcard
Name the layers between a blank disk and a file you can open.
---
Partition table and partitions, a filesystem on each partition, and a mount that attaches the filesystem to a directory in the file tree.
```

```flashcard
How is a swap area written in /etc/fstab?
---
With the mount point `none` and the filesystem type `swap`.
```

```explain
In your own words: why is `/etc/fstab` safer with `UUID=...` than with `/dev/sdb1`, and what do you do before restarting after editing it?
---
Device names depend on the order in which the kernel detects hardware, so /dev/sdb1 can point to a different disk after a change, while a UUID belongs to the filesystem itself. After editing, I run `mount -a` to check that every line mounts correctly, because a faulty fstab can stop the machine from booting normally.
```

```resources
- title: lsblk(8), list block devices
  url: https://man7.org/linux/man-pages/man8/lsblk.8.html
  source: manpage
  kind: reference
  why: What lsblk reads, why scripts should choose their columns, and what -f adds.
  checked: 2026-12-14
- title: fstab(5), static information about the filesystems
  url: https://man7.org/linux/man-pages/man5/fstab.5.html
  source: manpage
  kind: reference
  why: The six fields, the naming options, and the meaning of defaults, noauto, nofail and the fsck pass number.
  checked: 2026-12-14
- title: mount(8)
  url: https://man7.org/linux/man-pages/man8/mount.8.html
  source: manpage
  kind: reference
  why: The mount options used here (ro, nosuid, noexec, nodev, noauto), what mount -a does, and the warning that device names are unstable.
  checked: 2026-12-14
- title: GUID Partition Table
  url: https://en.wikipedia.org/wiki/GUID_Partition_Table
  source: wikipedia
  kind: tutorial
  why: Layout of a GPT disk, the protective MBR, the backup header and the size limits compared with MBR.
  checked: 2026-12-14
- title: Journaling file system
  url: https://en.wikipedia.org/wiki/Journaling_file_system
  source: wikipedia
  kind: detour
  why: Why filesystems keep a log, the trade-off between journaling metadata only and journaling data too, and the history from IBM's JFS in 1990 to ext3 in 2001.
  checked: 2026-12-14
```
