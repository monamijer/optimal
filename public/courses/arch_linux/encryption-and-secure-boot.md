# Locking the disk and the boot chain: LUKS, Secure Boot and the TPM

> Objectives: say what disk encryption protects and what it leaves open; explain LUKS, keyslots and the header, and use them on a file container; wire an encrypted root into the initramfs and the kernel command line; describe what Secure Boot and a TPM add and how each can lock you out
>
> Snapshot: written against the ArchWiki dm-crypt page (last edited 30 September 2026), dm-crypt/Encrypting an entire system (4 October 2026), Unified Extensible Firmware Interface/Secure Boot (25 October 2026) and Trusted Platform Module (6 October 2026), read from a saved copy of the wiki on 19 December 2026. The LUKS commands were run on a Debian-based machine with cryptsetup 2.7.0, inside a 32 MB file, as root. That machine has no device-mapper support, no EFI firmware and no TPM, so unlocking a real volume, Secure Boot and TPM enrolment were not run. Each section says which parts were.

Chapter 16 ended on a warning: a boot loader password does nothing for a disk that anyone can read from another system. This chapter is the answer. It covers how to make the disk unreadable without a key, how the initramfs asks for that key at boot, and what Secure Boot and a TPM add on top. It is also the chapter where a small mistake can cost you all your data, so the practice section works on a file, not on a disk.

## What encryption protects and what it does not

Start from the threat, not the tool. Disk encryption protects data **at rest**: a laptop that is stolen, a disk that is thrown away, a drive that someone images while the machine is off. The wiki puts the benefit of encrypting the root file system in plain terms: it can hide which programs are installed, the user names, and the usual leaks such as the `locate` database and `/var/log/`, and it makes tampering with the system much harder.

It does not protect a machine that is running and unlocked, because the key is in memory and the files are readable. It does not protect one user's files from another user who holds the key, since anyone with the key opens the whole drive. And it does not, by itself, protect the part that must stay readable so that the machine can start. With the usual layouts that part is the boot loader and the kernel image, in `/boot`. Someone who can replace those files can add something that captures your passphrase the next time you type it. That is the "evil maid" attack, and it is why the second half of this chapter exists.

## dm-crypt, LUKS and the header

**dm-crypt** is the part inside the Linux kernel. It is a target of the device mapper, the layer that presents one block device made out of another. Give it a partition and a key, and it presents a second device that shows the decrypted contents. You format and mount that second device, and everything written to it lands encrypted on the first.

**LUKS**, the Linux Unified Key Setup, is the format that stores the key material, and `cryptsetup` is the tool that manages it. A LUKS volume begins with a **header** that holds the encryption settings and a set of **keyslots**. Each keyslot contains the real encryption key, the master key, encrypted under one passphrase or key file. This indirection is the whole point: you can add, change or remove a passphrase by rewriting a keyslot, and the data never needs to be re-encrypted. Wikipedia gives the limits: up to 8 keyslots in LUKS1 and 32 in LUKS2, and a container made here with default options was version 2.

### What the file container showed

Everything here was run on a 32 MB file made with `truncate`, as root, using key files so the commands needed no typing. The `--pbkdf pbkdf2 --pbkdf-force-iterations 1000` options made the formatting instant. They are for the lab only and must never be used on real data, as they make passphrases cheap to guess.

- The file began with the bytes `LUKS` followed by `0xBA 0xBE`, and `cryptsetup isLuks` answered yes. `luksDump` reported version 2, the cipher `aes-xts-plain64` and one keyslot.
- `luksAddKey` with the first key file added a second passphrase, and `luksDump` then listed slots 0 and 1.
- `luksKillSlot` removed slot 0 using the second passphrase. The old passphrase was then refused with "No key available with this passphrase", and the new one was accepted. Changing a password is therefore "add the new one, then kill the old slot".
- `luksHeaderBackup` produced a file of exactly 16,777,216 bytes, which shows that a LUKS2 header takes 16 MiB by default.
- Overwriting the first 16 MiB of the container with zeros made `isLuks` fail and every passphrase useless. `luksHeaderRestore` from the backup made the second passphrase work again.

That last pair is the most important fact in the chapter. The passphrases are not the single point of failure; the **header** is. If it is damaged, a disk full of intact data is unreadable for good, and if you have a backup of it, an attacker who obtains the backup and an old passphrase may also have what they need. Keep a header backup, on a different medium and protected like a key.

### A cost you can read in the header

A new LUKS2 container on that machine used the key derivation function `argon2id` with a memory cost of 1,048,576 KiB, which is 1 GiB, and a time cost of 4 with 2 threads. The time cost is chosen by a benchmark and varies per machine. The memory figure matches a warning in the wiki: Argon2 is deliberately memory-hungry, defaulting to 1 GiB per encrypted mapper, so a machine with little RAM or several LUKS2 volumes unlocking in parallel may fail at boot. The `--pbkdf-memory` option sets a lower value, and formatting a test container with `--pbkdf-memory 65536` stored `Memory: 65536`. The memory cost is also what makes guessing slow for an attacker, so lower it only if you must.

The same warning list says never to run `fsck` directly on an encrypted volume, since that can destroy the means of recovering the key. Run it on the opened device under `/dev/mapper`.

Opening the container (`cryptsetup open`) failed on that machine with "Cannot initialize device-mapper. Is dm_mod kernel module loaded?". The kernel side of the picture needs a real kernel, and the file-only commands above do not.

## Layouts: where the encrypted layer sits

The wiki's long page on encrypting an entire system is a menu of layouts. The idea is the same in each, and the differences are where LUKS is stacked relative to partitions and volumes.

- **LUKS on a partition.** The simplest case: an unencrypted `/boot` (or EFI system partition) and one LUKS partition holding the root file system. The wiki shows `cryptsetup -v luksFormat` on the root partition, `cryptsetup open` to unlock it as `/dev/mapper/root`, a file system created on that mapped device, and a test where you close it and open it again before installing anything.
- **LVM on LUKS.** One LUKS partition holds a volume group, and the logical volumes for root, swap and home live inside it, so one passphrase unlocks all of them.
- **LUKS on LVM.** The reverse: the logical volumes exist first and are encrypted separately, so a mix of encrypted and plain volumes is possible and volumes can span several disks. The wiki's example uses a key file for `/home` and a temporary encrypted volume for swap that starts fresh at every boot.
- **LUKS on software RAID** and **plain dm-crypt**. The first encrypts above a RAID array. Plain mode uses no header, so the disk looks like random data, which the wiki connects to deniable encryption. It has no keyslots, no multiple passphrases and no header backup, needs more manual settings to reach the same strength, and the wiki says LUKS is the better choice unless you need that headerless property.
- **Encrypted `/boot` with GRUB.** GRUB can boot from a LUKS-encrypted `/boot`, so only the EFI system partition (and a BIOS boot partition, if used) stays in clear. This is one answer to the "readable `/boot`" problem from chapter 16.

If you want to keep the disk reasonably simple, LUKS on a partition or LVM on LUKS covers most needs. Whichever you choose, the wiki asks you to think about swap, since anything swapped out is plaintext otherwise, and about SSD TRIM, which has security implications that it describes.

## Wiring it into the boot

The kernel cannot unlock the root file system by itself. Something has to ask you for the passphrase before root is mounted, and that something is the initramfs from chapter 6. The wiki's rule has two forms, depending on which kind of initramfs you built:

- With the default **systemd-based** initramfs, add `keyboard` and `sd-encrypt` to the `HOOKS` array, plus `sd-vconsole` for a non-US keymap. The example line is `HOOKS=(base systemd autodetect microcode modconf kms keyboard sd-vconsole block sd-encrypt filesystems fsck)`.
- With the older **busybox-based** initramfs, add `keyboard` and `encrypt`, and `keymap` and `consolefont` if needed. The example uses `udev` where the other has `systemd`.

Then regenerate the image with `mkinitcpio -P`. Order matters. In the wiki's example lines `keyboard` comes before the encrypt hook, so the keys work when the prompt appears, and chapter 16 gave the rule for `plymouth`: before the encrypt hook, so the prompt has a screen to appear on.

The boot loader then tells the initramfs which device to unlock. With `sd-encrypt` the kernel parameters are `rd.luks.name=device-UUID=root root=/dev/mapper/root`. With the `encrypt` hook they are `cryptdevice=UUID=device-UUID:root root=/dev/mapper/root`. The UUID is that of the LUKS superblock, which `cryptsetup luksUUID` prints and `luksDump` shows. In the test it was a standard 36-character UUID. The wiki also notes two shortcuts, a GPT partition type that lets systemd find the root by itself, and a `crypttab` entry with `x-initrd.attach` in the systemd case.

None of this was run, because it needs a real boot. It is the part of the chapter where a typo means a machine that stops at an unlock prompt it cannot satisfy, so test it in a virtual machine first, with a snapshot.

## Secure Boot: checking what runs before the kernel

Full-disk encryption leaves the boot chain exposed: the firmware loads a boot loader, the boot loader loads a kernel and an initramfs, and in the usual layout those files are not encrypted. **Secure Boot** is a UEFI feature that closes that gap from the other side. The firmware keeps lists of keys and hashes, and it only runs an EFI program whose signature is on the allowed list. Signed boot loader, signed kernel, and you have a chain you can trust, in the wiki's words "helps in improving the confidence" that the boot components were not tampered with.

### The four key sets

The wiki names the pieces you will meet:

- **PK**, the Platform Key, the top-level key. Only one is allowed.
- **KEK**, Key Exchange Keys, which sign updates to the two databases.
- **db**, the signature database: keys and hashes of programs allowed to run.
- **dbx**, the forbidden database: things that must not run.

You need at least PK, KEK and db. Once the firmware is in "User Mode", changes must be signed by a higher key. The state before that is **Setup Mode**, which means the Platform Key has been cleared, and it is the only state in which you can enrol your own keys.

### Looking at the state

On a machine booted with UEFI, `bootctl` prints a `Secure Boot:` line whose values the wiki lists: `enabled (user)` when enforced, `disabled (setup)` in Setup Mode, `disabled (disabled)` when switched off and `disabled (unsupported)` when the firmware has no support. A second way is to read the `SecureBoot` EFI variable with `od`; a final `1` means enabled. A third is `journalctl -kg 'secure boot'` for the kernel's own view, since a weak boot loader can leave the kernel unaware.

On the test machine, `/sys/firmware/efi` does not exist, so it was not booted through EFI and none of these checks could run. On a real computer, a missing `/sys/firmware/efi` is a quick sign that you booted in legacy BIOS mode, where Secure Boot does not apply.

### Setting it up

Two routes appear on the wiki. The assisted one with `sbctl` is: put the firmware in Setup Mode, run `sbctl create-keys`, enrol with `sbctl enroll-keys -m -f` (the wiki's command also keeps Microsoft's and the vendor's keys, for reasons below), run `sbctl verify` to see what is unsigned, sign the kernel and the boot loader with `sbctl sign -s`, and reboot with Secure Boot on. A pacman hook then re-signs files when the kernel, systemd or the boot loader is updated. The other is a manual process using your own keys. The wiki's "ideal" setup goes further: your own keys only, and a signed unified kernel image that the firmware loads directly, so initramfs and kernel are inside one signed file and not loose on a partition.

Two warnings from that page deserve to be read twice:

- **Replacing the vendor keys can brick a device.** Some hardware runs firmware of its own at boot, such as graphics cards and disk controllers, and it is often signed with a Microsoft or vendor certificate. If you remove those keys, the firmware refuses to run them, and on some laptops you may not even reach the setup screen to undo it. The wiki shows how to check your devices for such ROMs first.
- **Back up the existing variables** before you change them, with `efi-readvar` from `efitools`, so that you have something to restore.

Last, the wiki says that the only way to stop someone with physical access from switching Secure Boot off is a password on the firmware settings. That puts the chapter 16 lesson in a new place: a control is only as strong as the weakest step that can disable it.

None of the Secure Boot steps were run, since the machine has no EFI and the actions change firmware variables.

## The TPM: a key that is only released when the machine looks right

A **Trusted Platform Module** is a small secure chip. It can store keys and release them only when certain measurements of the boot match. Those measurements are kept in registers called PCRs, and PCR 7 records the Secure Boot state and the certificates in use. The wiki notes that most modern computers have TPM 2.0 and that the page covers only that version; TPM 1.2 is a separate, older stack.

Combined with LUKS, the idea is to unlock the disk at boot without typing a passphrase, but only when the machine boots the way you set it up. The wiki's scenario for it keeps only the EFI system partition unencrypted, with a signed unified kernel image on it. After Secure Boot is working, `systemd-cryptenroll` creates a recovery key, wipes the empty passphrase and binds a new key slot to the TPM and PCR 7. A `--tpm2-with-pin=yes` option adds a PIN.

The warnings again carry the lesson:

- Bind to PCR 7 only when Secure Boot is active and in User Mode, or an unauthorised boot device could unlock the volume.
- The state of PCR 7 changes if the firmware certificates change, for example from a `fwupd` update or from rotating your own Secure Boot keys. That can lock you out. This is exactly why the recovery key comes first.

Check for a TPM with `journalctl -k --grep=tpm`, the files under `/sys/class/tpm/tpm0/`, or `systemd-analyze has-tpm2`. The test machine had no `/sys/class/tpm`, and `systemd-cryptenroll --tpm2-device=list` answered "TPM2 support is not installed", so enrolment could not be tried. The wiki itself marks its TPM page as needing expansion on PCR sealing with LUKS, so treat that part as an outline and read the linked systemd documentation for the details.

## Practice: a container, a lost header and a recovery

Do the first part anywhere you have root and `cryptsetup`, in a directory you can throw away. Do the second part in a virtual machine only.

1. **Make a container.** Create a 32 MB file with `truncate -s 32M disk.img` and two small text files with different passphrases. Run `cryptsetup luksFormat --batch-mode --type luks2 --pbkdf pbkdf2 --pbkdf-force-iterations 1000 --key-file pass1 disk.img`. Run `cryptsetup luksDump disk.img` and find the version, cipher and keyslot list.
2. **Test a passphrase without opening.** `cryptsetup open --test-passphrase --key-file pass1 disk.img` succeeds silently with the right key, and with a wrong one it reports that no key is available.
3. **Rotate a passphrase.** Add the second one with `luksAddKey`, kill slot 0 with `luksKillSlot`, and confirm that only the new passphrase works.
4. **Back up, destroy, restore.** Run `luksHeaderBackup`, overwrite the first 16 MiB of the file with zeros using `dd conv=notrunc`, watch `isLuks` fail, and bring it back with `luksHeaderRestore`. Note what a backup file is worth to someone who steals it.
5. **Read the cost.** Format a second container with the default settings, and read the `Memory:` line in the dump. Compare with a container made with `--pbkdf-memory 65536`.
6. **Virtual machine: encrypted root.** Follow the wiki's "LUKS on a partition" scenario in a VM: `luksFormat`, `open`, `mkfs`, mount, the hooks line for your initramfs type and the matching kernel parameters. Before you finish, close and re-open the volume, as the wiki suggests, and snapshot the machine.
7. **Virtual machine: Secure Boot status.** In a UEFI VM, run `bootctl` and read the `Secure Boot:` line. Do not enrol keys yet; read the Setup Mode section and decide which of the two routes fits your plan.
8. **Record it.** Add your hooks line, the kernel parameters and a note on where the header backup lives to the dotfiles repository from chapter 13, without the backup file itself.

## In the field: the locked disk from both sides

For a defender the order of the work is clear. Encrypt the disk, because the cost of a stolen laptop drops from "all our data" to "one laptop". Then close the boot chain, because a readable `/boot` is an open door for the evil maid. Then protect the firmware with a password, since otherwise Secure Boot can be turned off in a minute. Each layer assumes the one before it, and a review that stops after the first is incomplete. For recovery, the discipline is dull and decisive: a header backup, a recovery key, and a tested procedure, because the failure mode is not "someone broke in" but "we locked ourselves out". For an examiner the same facts change the plan. A powered-off encrypted disk is, without a key, a block of noise, so what matters is what was seized and in what state: a machine still running may hold the key in memory, a header backup may sit on another device, and a TPM-bound volume will not open on different hardware. Whether any of that is allowed depends on the law and the authority you act under. Practise on your own machines and on systems you are permitted to examine.

## Key takeaways: disk encryption, Secure Boot and the TPM

- Disk encryption protects data at rest. It does not protect a running, unlocked machine, and it does not protect an unencrypted `/boot` from being replaced.
- dm-crypt is the kernel part, LUKS is the format and `cryptsetup` is the tool. The header holds the keyslots, each one an encrypted copy of the master key.
- Changing a passphrase rewrites a keyslot. Destroying the header makes the data unrecoverable, and a header backup is worth guarding like a key.
- LUKS2 defaults to Argon2id with 1 GiB of memory per volume in the test, so small machines and many volumes can fail at boot. Never run `fsck` on the locked device.
- The initramfs unlocks root: `sd-encrypt` with `rd.luks.name=` for a systemd image, `encrypt` with `cryptdevice=` for a busybox one, with `keyboard` and `plymouth` before it.
- Secure Boot allows only signed boot programs. `bootctl` shows its state, Setup Mode lets you enrol keys, and replacing vendor keys can brick a device.
- A TPM can release a disk key only for an expected boot. Bind with care, keep a recovery key, and remember that changed firmware certificates can lock you out.

```quiz
In the file container test you killed keyslot 0 after adding a second passphrase. What happened to the first passphrase?
- [ ] It still worked, because the master key was unchanged
- [x] It was refused with "No key available with this passphrase", while the second one worked
- [ ] The data had to be re-encrypted before the change took effect
> Each keyslot holds the master key encrypted under one passphrase. Removing the slot removes that passphrase, and nothing else needs to be rewritten.
```

```quiz
You zeroed the first 16 MiB of a LUKS2 container with the data untouched after it. What is the situation if you have no header backup?
- [ ] The data is fine, because the file system is still intact after the header
- [ ] You can recover it by guessing the cipher, which is always aes-xts-plain64
- [x] The data is unrecoverable, because the keyslots with the encrypted master key were in the header
> isLuks failed and every passphrase became useless. Only luksHeaderRestore from the backup file brought the container back.
```

```quiz
You use the default systemd-based initramfs for an encrypted root. Which hooks and kernel parameters match?
- [ ] The encrypt hook and cryptdevice=UUID=device-UUID:root
- [x] The sd-encrypt hook, keyboard before it, and rd.luks.name=device-UUID=root
- [ ] The sd-encrypt hook with the cryptdevice= parameter
> The wiki pairs sd-encrypt with rd.luks.name and encrypt with cryptdevice. Mixing them leaves the initramfs without the information it needs.
```

```quiz
You bind a LUKS key to the TPM at PCR 7 and later rotate your Secure Boot keys. What is the risk?
- [ ] None, because the TPM stores the volume key independently of the firmware
- [ ] The key becomes weaker, as PCR 7 is only used for random numbers
- [x] PCR 7 changes with the certificates, so the TPM may refuse to unlock and you need the recovery key
> The wiki warns that PCR 7 can change when firmware certificates change, which is why a recovery key is created before wiping the passphrase.
```

```flashcard
Why is the LUKS header more important than any single passphrase?
---
The header holds the keyslots, each containing the master key encrypted under a passphrase. Passphrases can be added or removed at will, but if the header is destroyed, no passphrase can recover the data. Keep a header backup on separate media and protect it like a key.
```

```flashcard
Name the four Secure Boot key sets and what each does.
---
PK is the single top-level Platform Key. KEK keys sign updates to the databases. db lists the keys and hashes allowed to run. dbx lists the ones forbidden to run. Enrolling your own keys needs Setup Mode, which means the PK has been cleared.
```

```explain
Your friend encrypted the root partition with LUKS but left /boot unencrypted and Secure Boot off. They say the laptop is now safe against anyone who steals it and tampers with it. Explain what is and is not covered, and what you would add.
---
Encryption protects the data at rest: a thief who takes the laptop and reads the disk gets noise without the key. It does not protect the boot chain. The unencrypted /boot holds the kernel and the initramfs, so someone with brief physical access can replace them with a version that records the passphrase when the owner types it, the evil maid attack. Adding Secure Boot with your own keys and a signed kernel image makes the firmware refuse the replaced files, and a password on the firmware settings stops it being switched off. An encrypted /boot with GRUB is another route. A recovery key and a header backup should be added too, so the stronger setup cannot lock the owner out.
```

```resources
- title: dm-crypt, ArchWiki
  url: https://wiki.archlinux.org/title/Dm-crypt
  source: archwiki
  kind: reference
  why: The entry page to the dm-crypt family: drive preparation, device encryption with cryptsetup, system configuration, swap, specialties and example scenarios, each on its own page. Start here, then follow the link that matches your plan.
  checked: 2026-12-20
- title: dm-crypt/Encrypting an entire system, ArchWiki
  url: https://wiki.archlinux.org/title/Dm-crypt/Encrypting_an_entire_system
  source: archwiki
  kind: tutorial
  why: Full layouts for LUKS on a partition, with TPM2 and Secure Boot, LVM on LUKS, LUKS on LVM, RAID, plain dm-crypt and an encrypted GRUB boot partition, with the hooks and kernel parameters for each. Long, so pick one scenario and follow it in a VM.
  checked: 2026-12-20
- title: Unified Extensible Firmware Interface/Secure Boot, ArchWiki
  url: https://wiki.archlinux.org/title/Unified_Extensible_Firmware_Interface/Secure_Boot
  source: archwiki
  kind: reference
  why: Checking status, Setup Mode, the sbctl and systemd assisted setups, the manual process, signed boot loaders, dual booting and protecting the firmware. Read the bricking warning and back up your variables before you change anything.
  checked: 2026-12-20
- title: Trusted Platform Module, ArchWiki
  url: https://wiki.archlinux.org/title/Trusted_Platform_Module
  source: archwiki
  kind: reference
  why: Checking TPM 2.0 support, the tools to talk to it and the notes on LUKS unlocking. The page is marked as needing expansion on PCR sealing, so pair it with the systemd documentation for the details.
  checked: 2026-12-20
- title: cryptsetup(8), Arch manual pages
  url: https://man.archlinux.org/man/cryptsetup.8
  source: manpage
  kind: reference
  why: Every cryptsetup action and option: luksFormat, open, luksAddKey, luksKillSlot, luksHeaderBackup and the key derivation settings. It is the page to read before a command that can erase a header.
  checked: 2026-12-20
- title: Linux Unified Key Setup, Wikipedia
  url: https://en.wikipedia.org/wiki/Linux_Unified_Key_Setup
  source: wikipedia
  kind: detour
  why: Optional. Where LUKS came from, why a header with keyslots lets you change passphrases without re-encrypting, and how LUKS1 and LUKS2 differ. It gives the history behind the file format the chapter pokes at.
  checked: 2026-11-16
```
