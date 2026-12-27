# The examiner's lab: a workspace you can throw away, tools and copies that cannot write back

> Objectives: set up a disposable lab with a layout that keeps originals apart from working copies, install and name the tools this course uses, build the first practice image with a script, open it in three ways that cannot change it (the Sleuth Kit, a read-only loop device, a read-only mount), and start a timestamped lab log
>
> Snapshot: commands were run on Ubuntu 24.04 in a virtual machine, as root, with The Sleuth Kit 4.12.1, dc3dd 7.2.646, foremost 1.5.7, PhotoRec 7.1, GNU ddrescue 1.27, SQLite 3.45.1, e2fsprogs 1.47.0 and coreutils 9.4. Package names on other distributions may differ; check yours. The Sleuth Kit tool groups come from its wiki, and the warning about read-only mounts comes from the mount(8) manual page, both read on 27 December 2026. E01 acquisition and Windows tools were not tested here.

Chapter 1 gave three habits: do not change the original, write down what you do, and claim only what the evidence supports. This chapter turns the first two into a workspace. It is deliberately boring: a folder layout, a few installs and a script. Most beginner mistakes in forensics are not clever. They are "I mounted the evidence read-write" and "I did not note which copy I analysed".

## A lab you can throw away

Work in a **virtual machine** with a snapshot taken after setup, not on the computer you use every day. Three reasons: a mistake with `dd` or `mkfs` cannot hit your own disk, you can return to a clean state after a lab goes wrong, and anything unexpected in an image you analyse (the images in this course are made by you, but real ones are not) stays in the machine you can discard. Keep the network off while you analyse, unless a lab says otherwise. The commands that mount images need root, so the VM is also the right place for a root shell.

Every lab in this course is built for Linux. The commands were run on Ubuntu 24.04. The tools exist on most distributions, so adapt the install line to yours.

## Install the toolset

On Debian and Ubuntu, one line installs what the next chapters use:

```text
$ sudo apt install sleuthkit dc3dd foremost testdisk gddrescue sqlite3 dosfstools ntfs-3g
```

What each package gives you, and the version used for this chapter:

| Package | Programs used here | Purpose | Version tested |
|---|---|---|---|
| `sleuthkit` | `mmls`, `fsstat`, `fls`, `istat`, `icat`, `mactime` | read partitions and file systems straight from an image | 4.12.1 |
| `dc3dd` | `dc3dd` | copy a disk with built-in hashing and a log | 7.2.646 |
| `gddrescue` | `ddrescue` | copy a failing disk and keep a map of what was read | 1.27 |
| `foremost`, `testdisk` | `foremost`, `photorec` | recover files by their content signatures | 1.5.7, 7.1 |
| `sqlite3` | `sqlite3` | read the databases that applications keep | 3.45.1 |
| `dosfstools`, `ntfs-3g` | `mkfs.vfat`, `mkntfs` | build FAT and NTFS practice images | 4.2 (mkfs.fat) |

`e2fsprogs` (`mkfs.ext4`, `debugfs`) and coreutils (`sha256sum`) are already part of a standard system. Record the version of every tool you use in your log. Forensic tools change behaviour between releases, and "I used mmls" is weaker than "I used mmls from The Sleuth Kit 4.12.1".

### The Sleuth Kit in one table

The Sleuth Kit (TSK) is a set of command-line programs that read a disk image directly, with no mounting. Its wiki groups the tools by the layer they read, and the groups match the layers you studied in the Linux fundamentals course:

| Layer | What it answers | Tools |
|---|---|---|
| Volume system | How is the disk divided into partitions? | `mmls`, `mmstat`, `mmcat` |
| File system | What kind of file system is this, and how is it laid out? | `fsstat` |
| File name | Which names exist, including deleted ones? | `fls`, `ffind` |
| Metadata | What does the inode or record say about one file? | `istat`, `icat`, `ils`, `ifind` |
| Data unit | What is in this block, and who owns it? | `blkcat`, `blkls`, `blkstat`, `blkcalc` |
| Journal | What does the file system log say? | `jls`, `jcat` |
| Image file | What kind of image is this? | `img_stat`, `img_cat` |

The wiki also lists automated tools (`tsk_recover`, `tsk_gettimes`) and others, including `mactime`, which turns file times into a timeline. Chapters 5 to 9 go through these layer by layer.

TSK is the foundation under Autopsy, a graphical tool. This course uses the command-line programs because every step is visible and can be logged.

## A folder layout that protects the original

Create one folder for the whole lab and keep four kinds of thing apart:

```text
$ mkdir -p ~/lab/{originals,work,notes,scripts}
$ cd ~/lab
```

- `originals/` holds each image exactly as acquired. It is never opened by a tool that could write.
- `work/` holds copies. All analysis happens here. If you damage a copy, you copy again.
- `notes/` holds your log and your hash lists.
- `scripts/` holds the scripts that build practice images, so you can say how each one came to exist.

Make the original read-only as soon as it exists. This is a guard against your own typing, not a security barrier: a root user can undo it, and a read-only file can still be deleted by anyone who may write to the folder.

## Build the first practice image

Save this script as `scripts/make-case1.sh`. It builds a 16 MiB ext4 image with three small files in a folder and then deletes one with `debugfs`. It needs no root.

```text
#!/bin/sh
# Build a small ext4 image with a deleted file. No root needed.
set -eu
out=${1:?usage: make-case1.sh OUTPUT.img}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/root/docs"
printf 'Meeting notes: move the server room key to Amina.\n' > "$tmp/root/docs/notes.txt"
printf 'Invoice 2026-114: 480 EUR, paid.\n' > "$tmp/root/docs/invoice.txt"
printf 'Draft: do not forward this to anyone.\n' > "$tmp/root/docs/draft.txt"
truncate -s 16M "$out"
mkfs.ext4 -q -F -L CASE1 -d "$tmp/root" "$out"
debugfs -w -R 'rm docs/draft.txt' "$out" > /dev/null 2>&1
```

`mkfs.ext4 -d` fills a new file system from a folder without mounting it, which is why no root is needed. The file names, the text and the single deletion are made up and refer to nobody.

Run it, and record the hash straight away. The hash is the image's fingerprint, and chapter 3 explains why it matters:

```text
$ sh scripts/make-case1.sh originals/case1.img
$ sha256sum originals/case1.img | tee notes/case1.sha256
$ chmod a-w originals/case1.img
$ cp originals/case1.img work/case1.img
$ chmod u+w work/case1.img
$ sha256sum -c notes/case1.sha256
```

`sha256sum` printed a 64-character hash followed by the file name, `ls -l` on the original showed `-r--r--r--`, and the last command printed `originals/case1.img: OK`. Two details to notice:

- **Building twice gives two different images.** On the test machine, running the script twice produced images with different hashes (`cbba4b15...` and `ad4e8b67...`), because `mkfs.ext4` writes the current time and a fresh random volume ID. A script can rebuild "the same case" but never "the same bytes". Record the hash of the image you analyse, not of the script.
- **The copy is a second file with the same content.** `cp` made `work/case1.img`, and the hash check passes for the original. You analyse the copy and keep the original as the reference.

## Three ways to open an image without changing it

### 1. The Sleuth Kit reads the file, and nothing else

TSK opens the image file read-only and never mounts it. On the work copy:

```text
$ mmls work/case1.img
$ fsstat work/case1.img | grep -E 'File System Type|Volume Name|Last Mounted|Unmounted'
$ fls -r work/case1.img
$ istat work/case1.img 13
```

- `mmls` printed nothing and exited with status 1: this image is a bare file system, with no partition table (a partitioned disk image is the subject of chapter 5).
- `fsstat` reported `File System Type: Ext4`, `Volume Name: CASE1`, `Last Mounted at: empty` and `Unmounted properly`. The last two say nobody ever mounted this image.
- `fls -r` listed `lost+found`, then the folder `docs` with its three entries. The deleted file appears with a `*` in front of its inode number, here `+ r/r * 13: draft.txt`, and a final `V/V` line for orphaned files. The `+` marks that the entry sits inside the folder above.
- `istat` on inode 13 printed `Not Allocated` and `num of links: 0`, with Accessed, Modified, Inode Modified, Created and Deleted times. All of them were in the same second here, because the image was built and the file deleted within moments of each other.

After all of this, `sha256sum` on the work copy and on the original printed the same hash. Reading with TSK changed nothing.

In this practice image the deleted file's text is still readable: `icat work/case1.img 13` printed `Draft: do not forward this to anyone.` Do not generalise from it. `debugfs rm` is a gentle deletion, and what a deletion on a running system leaves behind depends on the file system and its settings. Chapter 6 compares the two.

### 2. A read-only loop device

If you need to mount the image, first make the block device itself read-only. `losetup --read-only` attaches the file as a loop device that refuses writes:

```text
$ L=$(losetup --read-only --find --show work/case1.img)
$ dd if=/dev/zero of=$L bs=512 count=1
```

On the test machine the `dd` was refused with `Operation not permitted`. This protects the image file even if a later option is wrong.

### 3. A read-only mount, and the journal trap

Mount with read-only options, and with `noload`:

```text
$ mkdir -p /mnt/case
$ mount -o ro,noload,nodev,noexec,nosuid $L /mnt/case
$ ls /mnt/case/docs
$ touch /mnt/case/docs/x
$ umount /mnt/case; losetup -d $L
```

The listing showed `invoice.txt` and `notes.txt`; the deleted file was not there, because a mount shows only allocated files. `touch` failed with `Read-only file system`. `findmnt` listed the options as `ro,nosuid,nodev,noexec,relatime,norecovery`, so the kernel treats `noload` as `norecovery`, and the work copy's hash was unchanged afterwards.

Why `noload`? The mount(8) manual explains, under its `-r` option, that for an ext3 or ext4 file system the system "may still write to the device" even when mounted read-only, and suggests mounting with `ro,noload`, or making the block device read-only. The cause is journal recovery: a file system that was not cleanly unmounted has a journal that the kernel replays on mount, and replaying writes to the image. `noload` skips the replay, and the read-only loop device refuses any write that gets through. Using both is a belt and braces habit.

`nodev`, `noexec` and `nosuid` do a different job. They stop the mounted image from creating device files, running programs or granting set-uid powers, which matters when the image came from a machine you do not trust.

### What the opposite looks like

On a copy, as an experiment, attach the image without `--read-only` and mount it normally, create one file, and unmount. On the test machine, the hash changed from `18306cbd...` to `9eaa3c2e...`, and a new file appeared in the listing. That is the single most common way to ruin evidence, and it took three commands. If it happens to an original, the original is no longer the original.

## A lab log you will actually keep

Chapter 1 asked for a notebook. Make it cheap enough that you cannot skip it. Add this function to your shell, and use it before and after every significant command:

```text
$ note() { printf '%s  %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*" >> ~/lab/notes/log.txt; }
$ note "built case1.img with make-case1.sh, tools: TSK 4.12.1"
$ note "hash recorded in notes/case1.sha256"
$ cat ~/lab/notes/log.txt
```

The log printed two lines starting with an ISO 8601 time ending in `Z`, which means UTC. The test machine's own clock was one hour ahead of UTC, and `stat` printed local time with `+0100`; `TZ=UTC stat -c '%y' file` prints it in UTC with `+0000`. Use UTC in the log, and convert times from tools to UTC before you compare them.

## Practice: your first controlled session

1. Create the folder layout, save `make-case1.sh`, build `originals/case1.img`, record its hash and make it read-only.
2. Copy it to `work/` and verify the original with `sha256sum -c`.
3. Run `mmls`, `fsstat`, `fls -r` and `istat` on the copy. For each command, write one `note` line with the command and one thing it told you.
4. Attach the work copy with `--read-only`, mount it with `ro,noload,nodev,noexec,nosuid`, list `docs`, try to write, unmount and detach. Hash the copy again and compare.
5. Build a second image under another name. Hash both and confirm the two hashes differ. Explain in a note why.
6. Break something on purpose, on a copy: mount a copy normally, create a file, unmount, hash. Then check that the original still passes `sha256sum -c`.

## In the field: the evidence that got mounted

A teammate says "I just mounted the suspect's image to take a quick look, and now the hash does not match." What is the damage, and what do you do? The original is the only thing that was meant to stay unchanged, so the first question is which file got mounted. If it was a copy, discard it and copy again from the original, then add a line to the log. If it was the original and you have no other copy, the hash recorded at acquisition no longer matches, and you must say so in the report with the time and the command, not hide it. You can still examine it, because the alterations may be small (a journal replay, a changed superblock field), but every conclusion carries a caveat. The cheapest fix is the one you already made: keep the original read-only and never mount it.

## Key takeaways: the examiner's lab

- Use a disposable virtual machine with a snapshot, and keep the network off while you analyse.
- Keep four things apart: `originals/`, `work/`, `notes/` and `scripts/`. Analyse copies only.
- Make the original read-only and record its SHA-256 hash straight away. Record tool versions in the log.
- `mkfs.ext4 -d` builds an ext4 image from a folder without root. Building twice gives different hashes, so hash the image you analyse.
- TSK reads an image directly, without mounting, in layers: volume (`mmls`), file system (`fsstat`), names (`fls`), metadata (`istat`, `icat`) and data units (`blkls`).
- A deleted entry shows a `*` in `fls`, and `istat` reports it as `Not Allocated`.
- A read-only mount of ext4 can still replay the journal. Use `ro,noload`, a read-only loop device and `nodev,noexec,nosuid`.
- Write the log in UTC, with the time and the version of every tool.

```quiz
Why did the hash of the work copy stay the same after you ran mmls, fsstat, fls and istat on it?
- [ ] Because the copy was marked read-only by the system
- [x] Because The Sleuth Kit opens the image file read-only and reads it directly, without mounting
- [ ] Because the tools restore the original contents when they finish
> TSK reads the image file and never writes to it. The hash of the copy and of the original were identical after the session.
```

```quiz
According to the mount(8) manual, what can happen when an ext3 or ext4 file system is mounted read-only with `ro` alone?
- [ ] Nothing, since the mount cannot write anything
- [x] The system may still write to the device, for example when it replays the journal, so you should add noload or make the block device read-only
- [ ] The mount is refused for any file system that has a journal
> The manual's -r section says the system "may still write to the device" and suggests ro,noload or a read-only block device.
```

```quiz
You run the build script twice for two images named a.img and b.img, with the same content. What do you expect from their SHA-256 hashes?
- [ ] They are identical, because the files and the script are identical
- [ ] They are identical only if you build them on the same day
- [x] They differ, because mkfs.ext4 writes the current time and a new random volume ID
> On the test machine, two builds had different hashes. The script rebuilds the same case, not the same bytes, so you record the hash of the image you analyse.
```

```quiz
In the output of fls -r, what does an asterisk before an inode number show?
- [ ] The file is encrypted
- [ ] The file is larger than 1 MiB
- [x] The entry is deleted: the name remains but the inode is not allocated
> In the lab, draft.txt showed as `r/r * 13`, and istat reported inode 13 as Not Allocated with a link count of 0.
```

```flashcard
Which three layers of protection did this chapter combine for mounting an ext4 image safely?
---
A read-only loop device (`losetup --read-only`), a read-only mount that skips the journal (`ro,noload`), and the extra options `nodev,noexec,nosuid` so the mounted image cannot make devices or run programs.
```

```flashcard
Why record the version of each forensic tool in your log?
---
Tools change behaviour between releases, so "I used mmls" is weaker than "I used mmls from The Sleuth Kit 4.12.1". The version lets someone else reproduce or question your result.
```

```explain
In your own words: why do you analyse a copy in `work/` instead of the original in `originals/`, even when the tool you use only reads?
---
Because any tool, option or typing mistake can write, and a mounted ext4 can replay its journal even when read-only. If I damage a copy, I copy again from the original and lose nothing. If I damage the original, nothing can restore it, and the hash I recorded no longer proves what I acquired. So the original stays read-only and untouched, and I can show that with its hash.
```

```resources
- title: TSK Tool Overview, The Sleuth Kit wiki
  url: https://wiki.sleuthkit.org/TSK-Tool-Overview/
  source: other
  kind: reference
  why: The tools grouped by layer (volume, file system, file name, metadata, data unit, journal, image file), plus the automated tools and the others such as mactime. Keep it open as the map for chapters 5 to 9.
  checked: 2026-12-27
- title: mount(8), Linux manual page
  url: https://man7.org/linux/man-pages/man8/mount.8.html
  source: manpage
  kind: reference
  why: The -r option and its warning about ext3 and ext4, plus the ro, nodev, noexec and nosuid descriptions used in this chapter. The page is long, so search for those names.
  checked: 2026-12-27
- title: RFC 3227, Guidelines for Evidence Collection and Archiving
  url: https://datatracker.ietf.org/doc/html/rfc3227
  source: other
  kind: reference
  why: The chain of custody questions that your lab log answers in practice: where, when and by whom the evidence was collected and handled. Short and worth rereading now that you have a notebook.
  checked: 2026-12-27
- title: The Sleuth Kit, Wikipedia
  url: https://en.wikipedia.org/wiki/The_Sleuth_Kit
  source: wikipedia
  kind: detour
  why: Optional. Where the toolkit comes from: it was started by Brian Carrier, is based on The Coroner's Toolkit, is licensed under IPL, CPL and GPL, and is the foundation of the Autopsy interface.
  checked: 2026-12-27
```
