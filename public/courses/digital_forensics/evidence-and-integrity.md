# Evidence and integrity: hashes, chain of custody and clocks

> Objectives: explain what a cryptographic hash proves and what it does not, compute and verify hashes with a manifest, choose between MD5, SHA-1 and SHA-256, keep an evidence log that answers the chain of custody questions, and handle clocks and time zones so that every timestamp you write down means one thing
>
> Snapshot: written from RFC 3227 (February 2002, sections 2, 3.2 and 4) and RFC 6151 (March 2011), both read on 27 December 2026, and from the Wikipedia article on chain of custody. The commands were run on Ubuntu 24.04 (coreutils 9.4) in a virtual machine, as root, on throwaway files and on images built by the scripts of chapters 2 and 4. Signing with GnuPG is described but was not run.

Chapter 2 made you record a hash and told you to trust it. This chapter explains why that works, and where it stops working. A hash is the cheapest strong tool in the field, and it is also the one most often described as proof of more than it proves.

## What a hash proves

A cryptographic hash function reads any amount of data and produces a short fixed-size fingerprint. Two properties matter for evidence:

- The same input always gives the same fingerprint, on any machine.
- Change anything in the input, even one bit, and the fingerprint changes completely.

The second is easy to see. Take a one-line file, copy it, and change a single character in the copy (the fifth byte, with `dd`):

```text
$ printf 'The quick brown fox jumps over the lazy dog\n' > a.txt
$ cp a.txt b.txt
$ printf 'x' | dd of=b.txt bs=1 seek=4 conv=notrunc
$ sha256sum a.txt b.txt
$ cmp a.txt b.txt
```

On the test machine `a.txt` started with `c03905fc` and `b.txt` with `7cc35cac`, and `cmp` reported `a.txt b.txt differ: char 5, line 1`. One character changed, and the hash shares nothing visible with the old one. Nobody can tell from the new hash where the change was, or how big it was.

So a hash proves one thing: **these bytes are, or are not, identical to the bytes that were hashed earlier.** If today's hash of `case1.img` matches the one you recorded at acquisition, the image has not changed in the meantime. A hash does not prove:

- that the data is true or complete (an image of the wrong disk hashes just as well),
- who made it or when,
- that the hash you are comparing against is itself genuine.

The last point matters most. A hash written in a file that anyone can edit proves nothing to a person who does not trust you. The rest of this chapter is about making that comparison hard to fake.

## Which algorithm

`sha256sum`, `sha1sum` and `md5sum` all exist on a standard system. On the same small file they printed 64, 40 and 32 hexadecimal characters:

```text
$ md5sum a.txt
$ sha1sum a.txt
$ sha256sum a.txt
```

For a long time forensic tools reported MD5 and SHA-1. Both have known weaknesses, and RFC 6151 (2011) states that "the published attacks against MD5 show that it is not prudent to use MD5 when collision resistance is required". A **collision** is two different inputs with the same hash. For evidence this matters: with a collision, someone could in principle prepare two files that share a hash and swap one for the other. The same RFC says it is "not urgent" to stop using MD5 in other ways. A bit-for-bit copy check is one of those other ways, but there is no reason to take the risk.

The working rule for this course:

- **Use SHA-256 as your own hash.** It is available everywhere and has no practical attack.
- **Record MD5 as well when you work with others.** Many tools and reports still use it, and the E01 format of chapter 4 stores an MD5 in the file. Recording both costs nothing.
- Never use a weaker hash because it is shorter or faster to type.

## Verifying many files with a manifest

For a folder of evidence, write one hash per file into a **manifest** and let the tool check it:

```text
$ mkdir ev; echo one > ev/1.bin; echo two > ev/2.bin
$ (cd ev && sha256sum *.bin > ../manifest.sha256)
$ (cd ev && sha256sum -c ../manifest.sha256)
```

The check printed `1.bin: OK` and `2.bin: OK`. Then the same check after two kinds of damage:

```text
$ echo changed > ev/2.bin
$ (cd ev && sha256sum -c ../manifest.sha256; echo rc=$?)
$ rm ev/1.bin
$ (cd ev && sha256sum -c ../manifest.sha256)
```

A changed file printed `2.bin: FAILED` and `sha256sum: WARNING: 1 computed checksum did NOT match`, and the exit status was `1`, so a script can test it. A missing file printed `1.bin: FAILED open or read` and `WARNING: 1 listed file could not be read`. Two points about the manifest itself:

- Paths in the manifest are relative. Run the check from the wrong folder and every file reports `No such file or directory`: that is a path mistake, not tampering. On the test machine, the first run from the parent folder gave exactly that.
- `-c` checks only the files the manifest lists. A file added later is not mentioned. If completeness matters, compare the list of names too.

## When to hash

Hash at every point where the data could change hands or form:

1. **At the source**, before and after acquisition, if the source can be read twice (chapter 4 does both in one command).
2. **On the original image** the moment it exists, and again when you open the case each day.
3. **On every copy**, right after copying, against the original.
4. **At every transfer**: when you hand the evidence over, and when you receive it.

The hash of the **original** is the reference. A work copy that fails the check is discarded and recopied. An original that fails the check is a finding you have to explain, not fix.

## The evidence log

RFC 3227's section on chain of custody asks for these answers, and they fit a table:

- where, when and by whom the evidence was discovered and collected,
- who had custody of it, during what period,
- when custody changed, when and how the transfer happened.

A paper form is fine and many labs still use one. A text file is easier to keep consistent in a practice lab. Save this script as `scripts/record-evidence.sh`. It appends one line with the time in UTC, who ran it, the size, the SHA-256, the path and a description:

```text
#!/bin/sh
# Append one line to the evidence log: time (UTC), who, size, SHA-256, path, description.
set -eu
f=${1:?usage: record-evidence.sh FILE DESCRIPTION}
desc=${2:?usage: record-evidence.sh FILE DESCRIPTION}
log=${EVIDENCE_LOG:-$HOME/lab/notes/evidence.tsv}
printf '%s\t%s\t%s\t%s\t%s\t%s\n' \
  "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$(id -un)@$(hostname)" \
  "$(stat -c %s "$f")" "$(sha256sum "$f" | cut -d' ' -f1)" "$f" "$desc" >> "$log"
```

Use it whenever an image is created, copied or handed over:

```text
$ sh scripts/record-evidence.sh originals/disk1.img "acquired from loop device, see acquisition log"
$ sh scripts/record-evidence.sh work/disk1.img "working copy of originals/disk1.img"
```

On the test machine, two calls produced two lines such as `2026-12-27T23:43:48Z  root@vm  33554432  59b3a6b1b5c5...  suspect.img  acquired with dc3dd...`. The columns are tab-separated, so the file opens in any spreadsheet. What the script does not record is the **why** and the **person you handed it to**. Add those lines by hand, with the name of the other person and the time.

### The log can lie, so protect it

The log is a text file, and a text file can be edited. In the test, one word in one line was changed with `sed`, and the hash of the log changed from its earlier value to `03865967...`. That only helps if someone else holds the earlier value. Three habits make a log hard to alter without being noticed:

- Hash the log at the end of each session, and send that hash to someone else (an email to yourself or to the person who authorised the work counts: a third party holds a timestamped copy).
- Append, never edit. If a line is wrong, add a correction line below it.
- For real cases, sign the log or the manifest. RFC 3227 suggests "generating checksums and cryptographically signing the collected evidence". Signing was not run for this chapter; the point here is that a signature ties the hash to a person.

You can also check recorded hashes against the files in one line:

```text
$ awk -F'\t' '{print $4"  "$5}' notes/evidence.tsv | sha256sum -c
```

On the test machine this printed `OK` for both listed images.

## Clocks, time zones and drift

Timestamps are evidence, and a timestamp without its time zone is a guess. RFC 3227 gives three instructions that apply directly:

- "Note the difference between the system clock and UTC", and for each timestamp "indicate whether UTC or local time is used".
- "Record the extent of the system's clock drift."

Practical rules:

- **Write your own log in UTC**, using `date -u +%Y-%m-%dT%H:%M:%SZ`. The `Z` means UTC.
- **Convert what tools print.** On the test machine `stat` printed local time with `+0100`, while `TZ=UTC stat -c '%y' file` printed the same instant with `+0000`. The `dc3dd` log used in chapter 4 printed its start time in local time as well, so a log written in the evening can show a different date from your UTC notes.
- **When you collect from a running machine, compare its clock to a reliable reference** and write down both readings and the time you took them. If the clock is a few minutes slow, every timestamp the machine wrote is shifted by about that much. The difference may matter in a timeline, and you cannot measure it afterwards.
- A file system stores times in different ways. Some keep UTC and some keep local time, and the difference between them is the subject of chapters 7 and 9.

## Practice: from a hash to a log

1. Repeat the avalanche test with a different character in a different position. Write down the first eight characters of both hashes and the position `cmp` reports.
2. Compute the MD5, SHA-1 and SHA-256 of one file and count the characters of each.
3. Build the manifest test with three files, then break it in each way: change one, delete one, add one. Which of the three does `sha256sum -c` not notice?
4. Save `record-evidence.sh`, then record `originals/case1.img` from chapter 2 and its copy in `work/`.
5. Write a custody entry by hand for a pretend handover of the image to another examiner: who, when in UTC, and how.
6. Hash the log, change one word in a copy of it, hash again and compare. Where would you store the first hash so that the change would be noticed?
7. For one file on your machine, print its modification time in local time and in UTC and write the difference.

## In the field: the hash that does not match

Your colleague hands you an image and says the hash is `9f2c...`. You compute it and get something else. Before you suspect tampering, go through the dull causes: you hashed a different file (a work copy, not the original), a transfer was cut short (compare sizes first), the hash list was written for another algorithm (MD5 against SHA-256), or the path is wrong. If none of these explains it, stop, do not repair or re-save the image, and write down both hashes, the sizes, the times and who produced each. The mismatch is itself evidence about the handling, and the report must say so. The person who gave you the image should hear about it before anyone analyses it, because every conclusion drawn from a changed image carries a caveat.

## Key takeaways: integrity

- A hash proves bytes are identical to bytes hashed earlier. It does not prove the data is true, who made it, or that the reference hash is genuine.
- One changed bit gives a completely different hash, so any change is detected, though not located.
- Use SHA-256 yourself, and record MD5 as well when you work with tools and people that still use it. RFC 6151 says MD5 should not be used where collision resistance is required.
- `sha256sum -c` on a manifest reports `OK`, `FAILED` and `FAILED open or read`, and returns exit status 1 on problems. It does not notice files that are not in the manifest, and it needs the right folder.
- Hash at the source, on the original, on every copy and at every transfer. The original's hash is the reference.
- The evidence log answers three questions: where, when and by whom it was collected; who had custody; and how each transfer happened. Append to it and hash it, and give the hash to someone else.
- Write everything in UTC, convert tool output, and record clock drift when you collect from a running machine.

```quiz
After you change one character of a file, how does its SHA-256 hash compare with the original?
- [ ] The two hashes differ only in the positions near the change
- [ ] The hash is unchanged, because hashes cover only the file name and size
- [x] The hash is completely different, and nothing in it shows where the change was
> In the test, a.txt began with c03905fc and the one-character change gave 7cc35cac. cmp located the difference at character 5, but the hash alone cannot.
```

```quiz
What can a matching hash prove about a disk image?
- [ ] That the image contains the full contents of the original disk and nothing else
- [ ] That the person who made it is the person named in the log
- [x] That the image is byte for byte identical to the one hashed earlier
> A hash says nothing about completeness, truth or authorship. It only compares bytes with the earlier bytes, and it relies on the earlier hash being genuine.
```

```quiz
sha256sum -c reports a file as FAILED open or read. What does that mean?
- [ ] The file's content differs from the manifest
- [ ] The manifest itself is corrupted and must be rebuilt
- [x] The file listed in the manifest is missing or cannot be read, which may be a wrong path
> A changed file gives plain FAILED, with a warning that a computed checksum did not match. A missing file gives FAILED open or read, with a warning that a listed file could not be read.
```

```quiz
You write a custody log in a text file. How do you make later edits detectable?
- [ ] Keep the file on a read-only USB stick and never mention it
- [ ] Delete the old lines and rewrite them so the file stays tidy
- [x] Only append, hash the log at the end of the session and give that hash to someone else
> A file anyone can edit proves nothing to a stranger. A hash held by a third party, with a timestamp, is what makes a later change visible.
```

```flashcard
Why record SHA-256 even when a tool reports MD5?
---
MD5 has practical collision attacks, and RFC 6151 says it is not prudent to use it where collision resistance is required. SHA-256 has none. Record both when a tool or colleague uses MD5, but rely on SHA-256.
```

```flashcard
Which three clock-related facts does RFC 3227 tell you to record?
---
The difference between the system clock and UTC, whether each timestamp is in UTC or local time, and the extent of the system's clock drift.
```

```explain
In your own words: a colleague says "the hash matched, so the evidence is genuine". What is wrong with that sentence, and what would you add to make the claim sound?
---
A matching hash only shows that the bytes are unchanged since the hash was computed. It does not show that the disk imaged was the right one, that the copy is complete, or that the hash I compared against was not rewritten. To make the claim sound I would say who computed the first hash, when, from which source, and where that hash has been kept since, ideally by a third party or signed. The sentence becomes "this image is identical to the one acquired on this date, and the reference hash was held by X".
```

```resources
- title: RFC 3227, Guidelines for Evidence Collection and Archiving
  url: https://datatracker.ietf.org/doc/html/rfc3227
  source: other
  kind: reference
  why: The chain of custody questions, the instruction to record clock drift and UTC, and the suggestion to checksum and sign collected evidence (section 3.2). Section 4.2 also says access to evidence should be restricted and documented.
  checked: 2026-12-27
- title: RFC 6151, Updated Security Considerations for the MD5 Message-Digest and the HMAC-MD5 Algorithms
  url: https://datatracker.ietf.org/doc/html/rfc6151
  source: other
  kind: reference
  why: Short and clear on why MD5 should not be used where collision resistance matters, and on which uses are less urgent to replace. Read the introduction and the sections on MD5 security.
  checked: 2026-12-27
- title: NIST SP 800-86, Guide to Integrating Forensic Techniques into Incident Response
  url: https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-86.pdf
  source: other
  kind: reference
  why: The collection phase in more detail, including why integrity and a strict chain of custody are part of the definition. The sections on data sources show what you will be hashing in the next chapters.
  checked: 2026-12-27
- title: Chain of custody, Wikipedia
  url: https://en.wikipedia.org/wiki/Chain_of_custody
  source: wikipedia
  kind: detour
  why: Optional. The idea outside computing: a chronological record of the custody, control, transfer, analysis and disposition of materials, physical or electronic. A useful comparison with your own evidence log.
  checked: 2026-12-27
```
