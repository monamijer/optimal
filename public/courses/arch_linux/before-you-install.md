# Before you install: a virtual machine, an image you can trust

> Objectives: set up a safe place to practise, say what an Arch installation needs, check an installation image against its signature, and tell UEFI from BIOS and why it matters.
>
> Snapshot: written against the ArchWiki Installation guide, revision 886382 (last edited 28 September 2026). The live guide always wins: if it differs from this chapter, follow it.

The next chapters partition and format a disk. Those commands destroy data on the device you point them at. This chapter prepares a place where a mistake costs nothing, and makes sure the image you boot is the one the project published.

## Practise in a virtual machine

A **virtual machine** (VM) is a computer simulated by a program on your computer, with its own virtual disk. Install Arch in one first. Formatting the wrong disk then erases an empty virtual file, not your documents. Installing next to another operating system (dual boot) is left out of this course on purpose: the risk of data loss is high, and the ArchWiki has pages for it that you can read once you know what each step does. If you ever install on a real machine, make a backup first and check that you can restore from it.

What the machine needs, according to the installation guide at the time of writing:

- an x86_64-compatible processor, at least 512 MiB of RAM for the installed system (more is needed to boot the live installation image), and under 2 GiB of disk for a basic installation;
- a working internet connection, since packages are downloaded from remote servers while installing.

The guide's example layout, at the time of writing, sets the sizes for the disk: a 1 GiB EFI system partition, at least 4 GiB of swap and at least 23 to 32 GiB for the root partition. Add them up and a **40 GiB virtual disk** is comfortable. Most VM tools allocate that space lazily, so the file on your computer starts small. For memory, give the VM **at least 2 GiB** (our suggestion; the guide only states the 512 MiB minimum for the installed system). Any VM program works: VirtualBox, QEMU, VMware or the one your computer already has.

## UEFI or BIOS

The **firmware** is the first program that runs when a machine starts (chapter 9 of the Linux course followed the chain). On current machines it is **UEFI**; older ones use **BIOS** (also called CSM mode). The guide gives an example layout for each:

| Mode | Partition table | Required partitions |
| --- | --- | --- |
| UEFI | GPT | an EFI system partition and one for the root `/` |
| BIOS | MBR | one for the root `/` (and swap, as an example) |

This course follows **UEFI with GPT**, so create the VM with UEFI firmware enabled (most tools have a checkbox). One more setting: the Arch installation images do not support **Secure Boot**, so it has to be disabled for the machine to boot the installation medium. The guide adds that Secure Boot can be set up after the installation is done.

## Get the image and verify it

Official images are on the project's download page, `archlinux.org/download`. You choose between an **ISO** file and a **netboot** image, and you download the matching PGP signature with it. The ISO can be put on a USB flash drive, an optical disc, or served over the network with PXE; for a VM you attach the file as a virtual drive.

**Why verify.** The guide recommends verifying the signature before use, especially when you download from an HTTP mirror, because such downloads can be intercepted to serve you a malicious image. A **signature** is made with a private key; anyone with the matching public key can check that the file has not changed since it was signed. A **checksum** such as SHA-256 only tells you whether two copies are identical; it protects against a damaged download, not against someone who replaces the file and its checksum together.

The guide's command, from an existing Arch Linux system, is `pacman-key -v archlinux-version-x86_64.iso.sig` run next to the ISO. It also warns that a signature downloaded from a mirror could itself be manipulated: take it from `archlinux.org`, and make sure the public key used to check it is signed by another trustworthy key, or that its fingerprint matches the one of the Arch Linux developer who signed the file. On another system, the download page explains how to verify; follow it.

## Practice: see a signature fail

Rehearse the idea with a made-up file and a throw-away key, on your own machine. Nothing here touches a real image:

```text
$ export GNUPGHOME=$(mktemp -d)               # a scratch key ring, deleted with the directory
$ echo "pretend iso" > toy.iso
$ gpg --batch --passphrase "" --quick-generate-key "Lab Signer <lab@example.invalid>" ed25519 sign never
$ gpg --batch --detach-sign -o toy.iso.sig toy.iso
$ gpg --verify toy.iso.sig toy.iso            # Good signature
$ echo x >> toy.iso                           # change one byte
$ gpg --verify toy.iso.sig toy.iso            # BAD signature
$ echo $?                                     # 1
$ sha256sum toy.iso > sums.txt
$ sha256sum -c sums.txt                       # toy.iso: OK
$ echo y >> toy.iso
$ sha256sum -c sums.txt                       # toy.iso: FAILED
```

Then create the VM described above: UEFI on, Secure Boot off, 2 GiB or more of memory, a 40 GiB disk, the Arch ISO attached as a virtual drive. Do not start it yet; the next chapter does. Before you download an image, read the guide's *Pre-installation* section once and compare it with this chapter: sizes and steps are the kind of detail that changes.

## In the field: trust the supply chain, not the download

Installing software from an image or a package is trusting everyone between its author and you. Signature checks cut that chain down to the people who hold the key. This is the habit behind installing packages with signature checking (chapter 7 of the Linux course), and it is why defenders pin keys and fingerprints rather than trusting a mirror. Hashes are used the same way when someone has to show that a copy is identical to an original.

Do this on your own machine: sign one of your own files and verify it, change a byte, and write down what the two verify commands printed. If you already use an Arch or Debian system, find where the package signing keys are stored and list them.

## Key takeaways: before you install

- Practise in a VM: partitioning commands destroy data, and the VM makes the mistake free.
- A basic installation needs an x86_64 machine, more than 512 MiB of RAM to boot the live image, under 2 GiB of disk and an internet connection; a 40 GiB virtual disk fits the example layout.
- This course uses UEFI with GPT: an EFI system partition plus a root partition. BIOS uses MBR.
- Arch images do not support Secure Boot; disable it to boot the installer.
- Verify the image's signature, especially from an HTTP mirror; take the signature from `archlinux.org`.
- A signature proves the file is what the key's owner signed. A checksum only compares copies.

```quiz
Why does the installation guide recommend verifying the signature of the ISO?
- [ ] Because the ISO is too large to trust a download
- [x] Because downloads from an HTTP mirror can be intercepted to serve a malicious image
- [ ] Because the installer refuses unsigned images
> The guide warns that HTTP downloads are generally prone to interception, so a signature check protects you from a tampered image.
```

```quiz
In the toy lab, what does `gpg --verify` report after you add a byte to `toy.iso`?
- [ ] Good signature, because the key is the same
- [x] BAD signature, and the command exits with a non-zero status
- [ ] Nothing, because only the checksum changes
> A signature covers the exact content of the file. Any change makes verification fail.
```

```quiz
Which setting must be off for the Arch installation medium to boot?
- [ ] UEFI
- [ ] GPT
- [x] Secure Boot
> The installation images do not support Secure Boot. It can be set up after the installation.
```

```quiz
Why is it safer to practise the installation in a virtual machine?
- [ ] Virtual machines install faster
- [x] A wrong partitioning or formatting command only damages the virtual disk
- [ ] Virtual machines cannot be affected by mistakes
> Partitioning and formatting destroy data on the device you target. In a VM that device is an empty virtual disk.
```

```flashcard
What does this course use: UEFI with GPT or BIOS with MBR, and what does each need?
---
UEFI with GPT, which needs an EFI system partition and a root partition. BIOS with MBR needs only a root partition (plus swap, in the example layout).
```

```flashcard
How is a signature check different from a checksum?
---
A signature, made with a private key, proves the file is what the key's owner signed. A checksum only shows whether two copies are identical, so someone who replaces both file and checksum is not detected.
```

```explain
In your own words: why do you verify an image's signature, and what can it not tell you?
---
Verifying checks that the file is exactly what the holder of the signing key published, so a tampered or damaged download is caught. It cannot tell me that the key itself is the right one: if the signature came from a hijacked mirror along with a bad key, a check against that key would pass. That is why the guide says to get the signature from archlinux.org and to confirm the key's fingerprint or that it is signed by a trusted key.
```

```resources
- title: Installation guide, ArchWiki
  url: https://wiki.archlinux.org/title/Installation_guide
  source: archwiki
  kind: reference
  why: The official procedure this course explains: requirements, acquiring and verifying the image, example partition layouts and the Secure Boot note. Read the "Pre-installation" section with this chapter.
  checked: 2026-12-14
- title: UEFI
  url: https://en.wikipedia.org/wiki/Extensible_Firmware_Interface
  source: wikipedia
  kind: reference
  why: What UEFI is and how it differs from the BIOS it replaces.
  checked: 2026-12-14
- title: Reproducible builds
  url: https://en.wikipedia.org/wiki/Reproducible_builds
  source: wikipedia
  kind: detour
  why: A different answer to "is this binary really made from this source": build the same source twice and compare. The Arch and Debian projects both worked on it.
  checked: 2026-12-14
```
