# Acquiring an image: copying a disk without changing it

> Objectives: explain why you work from an image and never from the original disk, put a source behind a software write blocker, make a raw image with dd, dc3dd and ddrescue, make an E01 image and verify it, and record every acquisition so that the hashes of the source and the copy can be compared later
>
> Snapshot: commands were run on Ubuntu 24.04 in a virtual machine, as root, with dc3dd 7.2.646, GNU ddrescue 1.27, ewf-tools 20140814 (an old libewf release), util-linux 2.39.3 and coreutils 9.4. The "disk" is a 32 MiB image file attached as a loop device, not real hardware. Hardware write blockers were not available and are described only from the NIST test programme page. No real read errors could be produced here, so ddrescue was run on a healthy image only.

Chapter 3 told you to hash the original at the moment you acquire it. This chapter is the moment itself: reading a whole disk, bit for bit, without writing to it, and leaving behind enough records that someone else can check what you did.

## Why an image, and what kind

You do not examine the original disk. Every mount, every tool, every crash is a chance to change it, and a disk you changed cannot be restored to what it was. You copy it once, carefully, then work only on copies.

An **image** is a file that holds the disk's bytes. Two formats cover most of this course:

- **Raw** (often called `dd` format): sector 0 first, then sector 1, and so on, with no headers. The file size equals the disk size. Every tool reads it, and `sha256sum` of the file equals `sha256sum` of the disk.
- **E01** (the EnCase format, also written by `ewfacquire`): a container that can hold case notes, checksums for each chunk of data, compression, and can be split into segments. According to the forensics wiki page on the format, the header holds case information, chunks carry Adler-32 checksums, the file stores an MD5 hash (and a SHA-1 in newer EnCase versions), and the default chunk is 32 KiB compressed with deflate.

Raw is simpler and universal. E01 saves space and keeps the case notes with the data. Choose by what the people you work with can open, and record the choice.

You image the **whole device** (for example `/dev/sdb`), not a partition (`/dev/sdb1`). The whole device contains the partition table, the gaps between partitions, and any space outside the partitions, all of which chapter 5 depends on.

## Build the practice disk

Save this as `scripts/make-disk1.sh`. It makes a 32 MiB GPT disk with two partitions. The first holds an ext4 file system with two files, one of which is then deleted. Nothing here needs root, only `sfdisk`, `mkfs.ext4` and `debugfs`:

```text
#!/bin/sh
set -eu
out=${1:?usage: make-disk1.sh OUTPUT.img}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/root/docs"
printf 'Meeting notes: move the server room key to Amina.\n' > "$tmp/root/docs/notes.txt"
printf 'Draft: do not forward this to anyone.\n' > "$tmp/root/docs/draft.txt"
truncate -s 32M "$out"
printf 'label: gpt\nunit: sectors\n\nstart=2048, size=40960, type=linux\nstart=43008, size=20480, type=linux\n' | sfdisk -q "$out"
mkfs.ext4 -q -F -L PART1 -E offset=$((2048 * 512)) -d "$tmp/root" "$out" 20480k
debugfs -w -R 'rm docs/draft.txt' "$out?offset=$((2048 * 512))" > /dev/null 2>&1 || true
```

Run it, then look at what it made:

```text
$ mkdir -p ~/lab/originals && cd ~/lab/originals
$ sh ~/lab/scripts/make-disk1.sh suspect.img
$ sfdisk -l suspect.img
$ mmls suspect.img
$ fls -o 2048 -r suspect.img
```

On the test machine, `sfdisk -l` listed two partitions of 20 MiB and 10 MiB starting at sectors 2048 and 43008, `mmls` showed the GPT header and a gap of unallocated sectors from 0 to 2047, and `fls` listed `docs`, `notes.txt` and `draft.txt` with a `*` in front of the deleted `draft.txt`. Keep this image: it is the "suspect disk" of this chapter. Imagine it is a real USB stick and the file `suspect.img` is the device.

## Software write blocking

Plugging a drive into a computer is not neutral. Many systems mount it automatically, and mounting can write: a journal replay, a "last mounted" field, access times. A **write blocker** sits between the disk and the computer and refuses every command that would write. Hardware write blockers are small boxes that do this at the cable. The NIST Computer Forensics Tool Testing programme tests both hardware and software write blockers, among other tool categories such as disk imaging and deleted file recovery, and publishes the results. No box was available for this course, so what follows is the software version.

Attach the image as a loop device, read-only, then also mark the device read-only:

```text
$ L=$(losetup --read-only --find --show suspect.img)
$ echo "$L"
$ blockdev --setro "$L"
$ blockdev --getro "$L"
$ blockdev --getsize64 "$L"; blockdev --getss "$L"; blockdev --getsz "$L"
```

On the test machine `blockdev --getro` printed `1`, `--getsize64` printed `33554432`, the sector size was `512`, and `--getsz` printed `65536` (the size in 512-byte sectors, so 65536 × 512 = 33554432). A write test with `dd if=/dev/zero of=$L count=1` failed with "Operation not permitted".

Be exact about what this protects. It stops writes **through the device node**. The file `suspect.img` is still an ordinary file on your disk, and anyone with write access can change it directly. That is why chapter 3's hash of the original comes first, and why `originals/` should hold a read-only copy: `chmod a-w suspect.img` is a cheap extra. Software blocking is a good habit for practice and for images that are already files; for a real, unknown device, a tested hardware blocker is the standard choice.

When you have finished, detach the device with `losetup -d "$L"`.

## Imaging with dd

`dd` copies bytes from an input to an output. For a whole disk, tell it a block size to run faster:

```text
$ dd if="$L" of=dd.img bs=4M status=none
$ sha256sum suspect.img dd.img
```

Both files had the SHA-256 `59b3a6b1b5c5db91245917ef51af3223a51e795d32a12f1ad65f002ba3b0e5ca` (and MD5 `043e1abe53876d34c6a6644fbcac5325`). That is the test of a good image: **its hash equals the hash of the source**. Two cautions that apply to every command in this chapter:

- Check the arguments twice. `of=` on a real device overwrites it, and `dd` will not ask.
- `dd` itself does not hash, log or notice problems. You hash afterwards and write the log yourself.

## Imaging with dc3dd

`dc3dd` is a patched `dd` made for forensic work. It hashes while it copies, logs what it did, and counts bad sectors:

```text
$ dc3dd if="$L" of=dc3.img hash=sha256 hash=md5 log=dc3.log
```

The output ended with `65536 sectors in`, `0 bad sectors replaced by zeros`, and one line for each hash that matched the values above. The log file records the exact command line, the device size (65536 sectors, sector size 512), the speed, and the start and end time. As chapter 3 warned, **the times in the log are local time** (they carried `+0100` on the test machine), so convert them before you copy them to your UTC notes.

`dc3dd` can also verify a copy. With `hof=` ("hash output file") it hashes the input while copying, then reads the output back and hashes that:

```text
$ dc3dd if="$L" hof=dc3b.img hash=sha256 log=dc3b.log
```

It printed an "output results" line with `[ok]` after the output hash, meaning the two matched. One note from the test: this version of `dc3dd` did not accept `vf=` for verification, so use `hof=`.

## Imaging a failing disk with ddrescue

A disk with bad sectors is a different problem. A plain `dd` either stops at the first error or, with `conv=noerror`, pads silently, and neither gives you a clear picture of what was lost. GNU `ddrescue` copies the easy areas first, comes back for the hard ones, and keeps a **mapfile** of what it has read:

```text
$ ddrescue -q "$L" rescue.img rescue.map
$ sha256sum rescue.img
$ cat rescue.map
```

On this healthy image `rescue.img` had the same hash as the source. The mapfile began with comment lines (`Mapfile. Created by GNU ddrescue version 1.27` and a "Finished" status) and held one block line, `0x00000000 0x02000000 +`: from position 0, a length of 0x2000000 (33554432 bytes), status `+`. The manual lists the status characters: `?` not tried, `*` failed and not trimmed, `/` failed and not scraped, `-` bad sector(s) found, `+` finished.

Three points from the ddrescue manual, which matter more than the example:

- Use a mapfile every time. The manual says "Always use a mapfile unless you know you won't need it". With it you can stop and resume, and you know which byte ranges are missing.
- If you give a device or partition as the destination, any data on it is overwritten. Never rescue onto the disk you are rescuing from.
- Never try to rescue a partition that is mounted read-write.

No real read errors could be made in this environment, so what ddrescue does on a failing disk comes from its manual, not from a test here. What you must still do on a real failing disk is hash the **resulting image** (a rescued image with gaps is not equal to the source, and your report must say so) and keep the mapfile with the evidence.

## Making an E01 image

`ewfacquire` is part of the libewf tools. Run non-interactively (`-u`) on the same device:

```text
$ ewfacquire -u -t ewf1 -c fast -f encase6 -S 1.4GiB \
    -C CASE-001 -D "practice disk" -e examiner -E ev1 -N lab \
    -m fixed -M logical -d sha256 "$L"
```

It wrote `ewf1.E01` (66,282 bytes on the test machine, because the image is almost all zeros) and reported the same MD5 (`043e1abe…`) and SHA-256 (`59b3a6b1…`) as the raw copy. The options say what they do: `-t` is the target name, `-c fast` the compression, `-f encase6` the format, `-S` the segment size limit, `-C -D -e -E -N` the case number, description, examiner, evidence number and notes, and `-d sha256` an additional digest to compute.

Verify the file and read back the stored case information:

```text
$ ewfverify ewf1.E01
$ ewfinfo ewf1.E01
```

`ewfverify` ended with a success message comparing the MD5 stored in the file with the one it recalculated. Only the MD5 is stored in the file, which is one more reason to keep your own SHA-256 in the evidence log. `ewfinfo` showed the case number, description, examiner, evidence number and notes, the acquisition date, the EnCase 6 format, 64 sectors per chunk and "good (fast)" compression.

A failure to report: `ewfexport -d sha256` ended with `digest_hash_copy_to_string: string too small` and `ewfexport: FAILURE` in this old libewf release, although the raw file it exported had the right SHA-256. If a tool fails in the middle of a step, do not guess: hash the output yourself with `sha256sum` and write down both the failure and the result.

## Compression and storage

A raw image of a 2 TB disk is 2 TB even if the disk is mostly empty. E01 compresses it. You can also compress a raw image with `xz` for storage; on the practice image it shrank to about 6 KB, because nearly everything in it is zeros. Real disks with data compress much less. Whatever you store, hash the **uncompressed** image and record it, and test that you can decompress and get the same hash back.

## Record the acquisition

Use the script from chapter 3 for every file you create here, and add the details the script cannot know:

```text
$ sh ~/lab/scripts/record-evidence.sh originals/suspect.img "source image for chapter 4"
$ sh ~/lab/scripts/record-evidence.sh originals/dc3.img "raw image made with dc3dd, log dc3.log"
$ sh ~/lab/scripts/record-evidence.sh originals/ewf1.E01 "E01 made with ewfacquire, case CASE-001"
```

For each acquisition, your notes should say: what the source was (make, model, serial number, size), how it was connected and with which write blocker, the exact command and tool version, the hash of the source if it could be read twice, the hash of each image, and the time in UTC. A reader should be able to repeat the acquisition from your notes.

## Practice: three images of one disk

1. Run `make-disk1.sh`, attach the image read-only and mark it read-only. Try a write to the device and write down the error.
2. Image the device with `dd`, then with `dc3dd`, then with `ddrescue`. Compare the three SHA-256 values with the hash of `suspect.img`.
3. Open `dc3.log` and find the start time. Convert it to UTC and write both.
4. Run `dc3dd` with `hof=` and find the line that shows the output was checked.
5. Make an E01 image, run `ewfverify` and `ewfinfo`, and compare the stored MD5 with your own.
6. Edit one byte in a **copy** of the raw image with `dd conv=notrunc`, then run `ewfacquire` on the changed copy and compare its hashes with the original. What differs?
7. Record all three images in the evidence log and verify the log with the `awk | sha256sum -c` line from chapter 3.
8. Detach the loop device with `losetup -d`.

## In the field: the disk that clicks

A laptop is brought in with a drive that "sometimes works". Do not run a file manager, a disk checker or a repair tool on it. Every read of a failing drive can make it worse, so the first pass should read as much as possible with the least stress. Use a write blocker, image with `ddrescue` onto a disk that is larger than the source and holds nothing you need, and **keep the mapfile**. Hash the image once it is finished. If sectors are missing, the report says which byte ranges and why they matter, or do not. The next chapter shows how to turn those ranges into partitions and files, which is how you decide whether the missing part is important.

## Key takeaways: acquisition

- Work on images, never on the original. Image the whole device, not a partition, so the partition table and gaps are kept.
- Raw images are universal and equal the disk byte for byte. E01 adds case notes, per-chunk checksums and compression, and stores an MD5.
- A write blocker stops writes. A software block through `losetup --read-only` and `blockdev --setro` protects the device node only, not the backing file. For real devices, use a tested hardware blocker.
- A correct image has the same hash as the source. `dd` does not hash for you, `dc3dd` does, and `hof=` re-reads the output to confirm.
- On failing disks use `ddrescue`, always with a mapfile, never with a destination you care about, and never on a mounted partition. A rescued image with gaps is not equal to the source and must be reported that way.
- Record the command, tool version, hashes and UTC time of every acquisition. Tool logs may use local time.

```quiz
Why do you image the whole device rather than one partition?
- [ ] Partition images cannot be hashed
- [ ] Whole-device images compress better than partition images
- [x] The partition table and the gaps between partitions would be lost
> A partition image contains only that partition. The partition table, the space before the first partition and any unpartitioned space are outside it, and later chapters use all of them.
```

```quiz
What does blockdev --setro on a loop device protect, and what does it leave unprotected?
- [ ] It protects the backing image file as well as the device node
- [ ] It protects nothing, because loop devices are always read-only
- [x] It blocks writes through the device node, but the backing file can still be changed directly
> The test showed dd to the device failing with Operation not permitted, while the image file remains an ordinary writable file unless you remove its write permission.
```

```quiz
You run ddrescue on a failing disk. Which habit does its manual insist on?
- [ ] Mount the partition read-write first so the filesystem can repair itself
- [ ] Use the source disk itself as the destination to save space
- [x] Always keep a mapfile, so the run can be resumed and the missing ranges are known
> The manual says to always use a mapfile unless you know you will not need it, warns that a device given as destination is overwritten, and warns against rescuing a partition that is mounted read-write.
```

```quiz
ewfverify reports success on an E01 file. What exactly did it compare?
- [ ] The SHA-256 of the file against the SHA-256 of the original disk
- [ ] The file name against the case number
- [x] The MD5 stored in the file against the MD5 it recalculated from the data
> In the test only an MD5 was stored in the E01 file, so your own SHA-256 in the evidence log is the stronger record.
```

```flashcard
Name two ways to confirm that an image equals its source.
---
Hash the source and the image and compare them, or use a tool that does both in one pass: dc3dd hashes while copying and, with hof=, re-reads the output and reports [ok] when the hashes match.
```

```flashcard
What does a ddrescue mapfile record?
---
For each byte range of the source, whether it was tried and read (+), not tried (?), or failed in some way (*, / or -). It lets you stop and resume, and it tells you exactly which parts of the image are missing.
```

```explain
Explain why you should not simply mount a suspect USB stick on your laptop and copy the files you need, and describe in order what you would do instead.
---
Mounting can write to the device (a journal replay, a last-mounted field, access times), and copying files changes access times and misses deleted files, slack space and the partition table. I would put a write blocker between the stick and my machine, record the device's make, model and serial, hash it if it can be read twice, then image the whole device with dc3dd or ddrescue, hash the image and compare it to the source, record the command, hashes and UTC time in the evidence log, make the original image read-only, and do all the analysis on a copy.
```

```resources
- title: GNU ddrescue manual
  url: https://www.gnu.org/software/ddrescue/manual/ddrescue_manual
  source: other
  kind: reference
  why: The authoritative description of mapfiles, status characters and the order in which ddrescue works. Read the sections on the mapfile and on safe use before you use it on a real disk.
  checked: 2026-12-27
- title: Computer Forensics Tool Testing Program (CFTT), NIST
  url: https://www.nist.gov/itl/csd/secure-systems-and-applications/computer-forensics-tool-testing-program-cftt/cftt-6
  source: other
  kind: reference
  why: Shows how disk imaging tools and write blockers are tested, and where to find the test results for a tool you plan to rely on.
  checked: 2026-12-27
- title: mount(8), Linux manual page
  url: https://man7.org/linux/man-pages/man8/mount.8.html
  source: manpage
  kind: reference
  why: The options that stop a file system from writing when you do mount a copy: ro, noload, nodev, noexec and nosuid. Used in chapter 2 and again whenever you open an image.
  checked: 2026-12-27
- title: Encase image file format, Forensics Wiki
  url: https://forensics.wiki/encase_image_file_format/
  source: other
  kind: detour
  why: Optional. How the E01 container is laid out: header, chunks with Adler-32 checksums, stored MD5, deflate compression and segments. Good background if you ever need to repair or parse one.
  checked: 2026-12-27
```
