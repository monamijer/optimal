# Booting: initramfs, a boot loader and the first reboot

> Objectives: say what an initramfs is and when to rebuild it, set the root password, explain what a boot loader must do on a UEFI machine, install GRUB and generate its configuration from inside the chroot, and recognise the two GRUB prompts you see when something is wrong.
>
> Snapshot: written against the ArchWiki Installation guide, revision 886382 (last edited 28 September 2026), the ArchWiki GRUB page (last edited 20 November 2026) and the manual pages of mkinitcpio and grub-install as read on the dates listed in the resources. The live pages always win: they give the exact commands, which are not copied here because they change.

Chapter 5 left you inside the chroot with a configured but unbootable system. Three things remain before the first reboot: the early-boot image (the initramfs), a way to log in, and a program the firmware can start that will find the kernel. The Linux course explained the chain in chapter 9: firmware, boot loader, kernel with initramfs, init. Now you build the middle of it.

## The initramfs: a small system that gets the big one started

The kernel needs to reach your root filesystem, and reaching it can require drivers or tools that live on that very filesystem: a filesystem module, RAID, LVM or decryption. The **initramfs** (initial RAM filesystem) solves this. The `mkinitcpio` manual describes it as creating an initial ramdisk environment for booting the Linux kernel: in essence a very small early-userspace environment that loads kernel modules and sets things up before handing control to init. The manual names features this makes possible, such as encrypted root filesystems and root on software RAID.

On Arch you rarely build it by hand at install time. The guide says creating a new initramfs is usually not required, because `mkinitcpio` already ran when the kernel package was installed by `pacstrap`. You rebuild it when its configuration changes:

- for **LVM, system encryption or RAID**, you modify `mkinitcpio.conf(5)` and recreate the image;
- if you **changed the default console keymap** (chapter 5's `/etc/vconsole.conf`), only recreating the image is required.

Recreating it is one command, `mkinitcpio -P`: the manual says `-P` (`--allpresets`) processes all presets in `/etc/mkinitcpio.d`. A **preset** says which kernel and which image to build. It is a build step whose output is a file the boot loader will load.

## The root password

The guide's next step is to set a password for `root` so you can perform administrative actions after the reboot. It asks for a secure one. Chapter 7 creates an ordinary user and uses `sudo` so that you do not work as root all day; until then, this is the only account.

## What a boot loader must do on a UEFI machine

Chapter 4 gave you an EFI system partition, and chapter 3 checked the boot mode. The boot loader is the program stored on that partition that the firmware starts. Its job, in one sentence: find the kernel and the initramfs, load them, pass the kernel its command line, and start the kernel.

The guide says to choose a boot loader that fits your partitioning scheme and to compare the options in the *Arch boot process* page. This course uses **GRUB**, which has a detailed ArchWiki page of its own. Other boot loaders exist, and the choice is not permanent: the GRUB page even has a removal section for replacing it.

Two facts from the GRUB page shape the installation:

1. **Boot the installation medium in UEFI mode**, as chapter 3 checked. Otherwise `efibootmgr`, the tool that writes the boot entry into the firmware's variable storage (**NVRAM**), cannot add the GRUB entry. Installing to the fallback boot path still works in BIOS mode, because that does not touch NVRAM.
2. **Run the installation from the system that will contain GRUB.** If you are booted from the live environment, that means being inside the chroot. The page also says that if `grub-mkconfig` fails inside a chroot with a `grub-probe` error about a canonical path, you should use `arch-chroot`.

## Installing GRUB: two different jobs

GRUB needs two packages: `grub` itself and `efibootmgr`. Then two separate jobs, and the page's warning is about confusing them:

**Job one: install the program.** With the ESP mounted (in this course at `/boot`, so wherever the page says `esp`, you write `/boot`), `grub-install` copies the EFI application `grubx64.efi` into a directory named after a **boot loader identifier** under `EFI/` on the ESP, and installs its modules to `/boot/grub/x86_64-efi/`. The identifier, `GRUB` in the page's example, is also the name that appears in the firmware's boot menu. The `grub-install` manual describes the options you will see in the live page: `--target` (the platform, `x86_64-efi` is its default), `--efi-directory` (the ESP root), `--bootloader-id`, and `--removable` (the installation device is removable). The page adds a practical rule: some motherboards cannot handle an identifier with spaces in it.

**Job two: generate the configuration.** `grub-mkconfig` writes `/boot/grub/grub.cfg`, the file GRUB reads on every boot. The page's warning is blunt: remember to generate the main configuration file after finalizing the configuration, **or your OS will not be in the GRUB menu.** It builds the file from `/etc/default/grub` and the scripts in `/etc/grub.d/`, and it detects the root filesystem of the system you are booted or chrooted into, which is the reason for the chroot rule above. By default it adds a menu entry for every installed Arch kernel.

Two habits follow:

- **Re-run `grub-mkconfig` whenever the kernels or the settings change**: after installing or removing a kernel, and after editing `/etc/default/grub`.
- **Know the fallback.** `grub-install` also tries to create an entry in the firmware boot manager. The page says this can fail if the boot entries are full, or if the firmware prevents the boot order from being changed (some ThinkPad firmware has a "Boot Order Lock" setting). Its `--removable` option installs GRUB to the firmware's default path (`EFI/BOOT/BOOTX64.EFI`), which some desktop boards require and which survives a firmware update that clears the entries.

## Reboot, and what you see when it fails

The guide's last steps: leave the chroot with `exit` or Ctrl+d, optionally unmount everything under `/mnt` with `umount -R /mnt` (a "busy" message tells you which partition is still in use), then `reboot`, remove the installation medium and log in as `root`.

If GRUB starts but cannot finish, it drops you into a shell instead of a menu, and **which prompt** you get tells you how bad it is:

- `grub>` is the normal shell. GRUB found the disk but had a problem reading the menu.
- `grub rescue>` is the rescue shell, a restricted subset with much less functionality. The page says to try loading the `normal` module and starting the normal shell, and gives a sequence of three commands for it. It also lists two usual causes of landing there with no error message: a missing or misplaced `grub.cfg`, or a boot partition that changed after GRUB was installed.

The page lists several causes for one confusing message, `unknown filesystem`. One of them is a filesystem feature GRUB does not support: the page's warning is that file systems can get new features GRUB does not yet support, which makes them unsuitable for `/boot` unless those features are disabled; a separate `/boot` partition with a universally supported file system such as FAT32 avoids it. Your layout from chapter 4 already does that, since the ESP is FAT32.

## Practice: finish the installation and read the boot

In the VM, with the live guide at *Initramfs*, *Root password*, *Boot loader* and *Reboot*, and the GRUB page at *UEFI systems*, plan first:

```text
Initramfs:   rebuild needed?  yes / no  (why)
Root:        password set    yes / no
Packages:    grub  efibootmgr
Identifier:  GRUB   (no spaces)
ESP mount:   /boot
After:       grub-install done  ->  grub-mkconfig done
```

Do it inside the chroot, then reboot and log in. Read the boot back instead of trusting it:

```text
# cat /proc/cmdline
# ls /sys/firmware/efi
# findmnt /boot
# efibootmgr
```

Expect the kernel command line that GRUB passed, a directory that exists only on a UEFI boot, your ESP mounted at `/boot`, and an entry named after your identifier. If instead you land in a GRUB shell, note which prompt it is and which of the causes above fits, then boot the live image again to repair: chapter 9 turns this into a routine.

Common mistakes: running `grub-install` outside the chroot; skipping `grub-mkconfig`; booting the live image in BIOS mode and wondering why no entry is written; leaving the installation medium attached; and forgetting the root password step.

## In the field: the first thing that runs is a choice you made

Everything after the boot loader trusts it, which is why the guide's Secure Boot sections come with warnings. The GRUB page says that incorrectly configuring Secure Boot can render a system unbootable, and that loading unnecessary modules in your boot loader has the potential to present a security risk. Leaving them out is a security habit and not only tidiness.

The same chain is what you inspect from the other side. When a machine will not start, or when its integrity is in doubt, you work from a separate system and read the ESP, `grub.cfg` and the initramfs, instead of trusting the machine's own boot.

On your own machine, read-only: add to `machine-card.txt` whether `/sys/firmware/efi` exists, the boot loader entries that `efibootmgr` lists (run it without options), and the file system of `/boot`. Change nothing.

## Key takeaways: booting the new system

- The initramfs is a small early-userspace image that lets the kernel reach the root filesystem; `mkinitcpio -P` rebuilds all presets.
- Rebuild it after changing `mkinitcpio.conf` (LVM, encryption, RAID) or the console keymap; otherwise the kernel installation already did.
- Set the root password before the reboot.
- On UEFI, boot the live medium in UEFI mode, install `grub` and `efibootmgr`, and run `grub-install` from inside the chroot.
- Installing GRUB and generating `grub.cfg` are separate jobs; without `grub-mkconfig` your OS is not in the menu. Re-run it after kernel or settings changes.
- `--removable` installs to the default firmware path, a fallback when entries do not stick.
- `grub>` and `grub rescue>` are different levels of trouble; repair from the live image.

```quiz
You ran grub-install successfully but skipped grub-mkconfig. What does the GRUB page warn will happen?
- [ ] The machine will not power on
- [x] Your operating system will not be in the GRUB menu
- [ ] The firmware will delete the ESP
> The page's warning: remember to generate the main configuration file after finalizing the configuration, or your OS will not be in the GRUB menu. Installing the program and generating the configuration are separate jobs.
```

```quiz
Why does the guide say to run grub-install and grub-mkconfig from inside the chroot?
- [ ] Because they only exist in the new system and not in the live one
- [x] Because they must run from the system where GRUB will be installed, and grub-mkconfig detects the root filesystem of the system it runs in
- [ ] Because the chroot has more disk space
> The GRUB page says to run the installation from the system in which GRUB will be the boot loader, and that the generated configuration relies on the system being booted or chrooted into.
```

```quiz
You booted the live medium in BIOS mode by mistake. What does the GRUB page say about installing for UEFI?
- [ ] Everything works the same
- [x] efibootmgr cannot add the GRUB entry to the firmware, but installing to the fallback boot path still works
- [ ] GRUB refuses to install at all
> The page says booting in UEFI mode matters because otherwise efibootmgr cannot add the entry. Installing to the fallback path still works in BIOS mode because it does not touch NVRAM.
```

```quiz
After the reboot you see "grub rescue>". What does that mean compared with "grub>"?
- [ ] The two are the same shell with different colours
- [ ] The kernel panicked
- [x] The rescue shell is a restricted subset of the normal shell, a sign of a more serious problem such as a missing grub.cfg
> The page describes grub> as the normal shell and grub rescue> as a restricted subset used when there is a more serious problem, for example GRUB cannot find required files.
```

```flashcard
What are the two separate jobs of a GRUB installation on UEFI, and which tool does each?
---
Installing the program onto the EFI system partition (grub-install, which also tries to add a firmware boot entry through efibootmgr), and generating its configuration, /boot/grub/grub.cfg (grub-mkconfig). Skip the second and your OS is not in the menu.
```

```flashcard
When do you rebuild the initramfs with mkinitcpio -P?
---
When mkinitcpio.conf changes (LVM, system encryption, RAID) or when the console keymap changes. Otherwise it was already built when the kernel package was installed.
```

```explain
In your own words: why are "install the boot loader" and "generate its configuration" two steps, and what do you check after the reboot to know both worked?
---
Installing puts the program where the firmware can start it and registers an entry; the configuration is what tells it which kernel and initramfs to load, so without it GRUB starts but has nothing in its menu. After the reboot I read /proc/cmdline to see what GRUB passed to the kernel, /sys/firmware/efi to confirm a UEFI boot, findmnt /boot to see the ESP, and efibootmgr to see the entry, so I can tell whether the firmware found it or only the fallback path did.
```

```resources
- title: Installation guide, ArchWiki
  url: https://wiki.archlinux.org/title/Installation_guide
  source: archwiki
  kind: reference
  why: The "Initramfs", "Root password", "Boot loader" and "Reboot" sections hold the exact steps and the notes summarised here. Keep it open in a second window; it wins over this chapter.
  checked: 2026-12-14
- title: GRUB, ArchWiki
  url: https://wiki.archlinux.org/title/GRUB
  source: archwiki
  kind: reference
  why: The UEFI installation steps, the warning about generating the configuration, the fallback boot path, the two GRUB shells, and the troubleshooting sections. Its Secure Boot and encrypted /boot sections are beyond this chapter.
  checked: 2026-12-17
- title: mkinitcpio(8), create an initial ramdisk environment
  url: https://man.archlinux.org/man/mkinitcpio.8.en
  source: manpage
  kind: reference
  why: What an initial ramdisk is in the manual's own words, and the options -P (all presets), -p (one preset), -k (another kernel) and -g (write an image to a file).
  checked: 2026-12-17
- title: grub-install(8), install GRUB on your drive
  url: https://man.archlinux.org/man/grub-install.8.en
  source: manpage
  kind: reference
  why: The platform targets, --efi-directory, --bootloader-id, --removable, --no-nvram and --boot-directory, each with its one-line meaning.
  checked: 2026-11-21
- title: GRUB history, GNU GRUB manual
  url: https://www.gnu.org/savannah-checkouts/gnu/grub/manual/grub/html_node/History.html
  source: other
  kind: detour
  why: Why GRUB exists: it began in 1995 as a way to boot the GNU Hurd, was designed around the Multiboot Specification, and was rewritten in the early 2000s as GRUB 2 when the original design could not keep up.
  checked: 2026-12-17
```
