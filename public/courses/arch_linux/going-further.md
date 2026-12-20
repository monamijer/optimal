# Going further: installers, snapshots, containers and the road ahead

> Objectives: explain what archinstall automates and what it still leaves to you; use copy-on-write snapshots on Btrfs and say why a snapshot is not a backup; describe a container as a set of kernel namespaces and compare Docker with rootless Podman; choose where to contribute and keep your knowledge current
>
> Snapshot: written against the ArchWiki pages Archinstall (last edited 26 September 2026), Btrfs (11 October 2026), Snapper (29 March 2026), Podman (7 September 2026) and Docker (15 October 2026), read from a saved copy of the wiki on 19 December 2026. The Btrfs and namespace parts were run on a Debian-based machine, in a 256 MB file and in throwaway namespaces. Archinstall, Snapper, Podman and the Docker daemon were not available there, so those sections were read, not run. The contribution list comes from an older copy of the ArchWiki "Getting involved" page, because the live page could not be opened from the test machine.

Eighteen chapters ago you installed Arch by hand. The reason was never that the hand method is better. It was that anything you automate later, you now understand well enough to debug. This last chapter is a map of what lies beyond the manual install: the installer that automates it, the file system feature that makes experimenting safe, the container tools you will meet on every job, and the ways to keep learning and give back. It also closes the loop on the goals of the course: administration, security, forensics and the discipline to practise only on systems that are yours.

## archinstall: the manual install, scripted

`archinstall` is a guided installer included on the Arch live medium. You boot the ISO, run `archinstall`, and answer prompts for the steps you did by hand in chapters 3 to 6: disks, boot loader, user accounts, network and packages. The wiki says a newer release may exist than the one on the monthly medium, and that updating it first with `pacman -Sy archinstall` is usually fine on a live ISO even though it is a partial upgrade.

Four points from the wiki matter more than the screens.

1. **Different defaults.** The installer does not do exactly what the installation guide does. If you ask for help with a system it installed, say so, and attach `/var/log/archinstall/install.log`.
2. **Profiles are not supported by package maintainers.** archinstall can add a desktop or server profile, which is a set of packages and options. The wiki's warning is that those profiles are specific to the installer, so read what one contains before using it.
3. **Manual partitioning has no safety net.** The wiki says it does not protect against overlapping partitions, misaligned partitions or a last partition that overlaps the backup GPT header. Chapter 4 (disks) is the part that protects you here.
4. **A blank root password disables root.** That is the same lockout trap as chapter 18: sudo becomes the only way to administer the machine, and a mistake in it leaves you outside. The wiki points to the sudo page for the details.

archinstall was not run for this chapter. It needs the live medium and a disk, and the safe way to try it is a virtual machine. After you finish, compare what it produced with your hand-built system: partition table, boot loader entries, enabled units, installed packages. Every difference is a decision the installer made for you, and finding them is the best exam for the first half of this course.

## Snapshots: making mistakes cheap

Chapters 17 and 18 added protections. A different kind of safety is the ability to undo. **Btrfs** is a copy-on-write file system: when a file changes, the new data goes to new blocks and the old blocks stay until nothing refers to them. A **subvolume** is a part of the file system that behaves like a directory but can be snapshotted and mounted separately. A **snapshot** is a subvolume that starts out sharing every block with its source.

### What the loop-mounted test showed

The test used a 256 MB file formatted with `mkfs.btrfs`, attached to a loop device and mounted in a throwaway directory. No real disk was touched.

- `btrfs subvolume create` made `@home`, and a note and a 20 MiB random file were written into it.
- `btrfs subvolume snapshot -r` made a **read-only** snapshot called `home-1`. The note was then changed and the big file deleted in `@home`. The live note read `v2 notes` while the snapshot still read `v1 notes` and still listed `big.bin`.
- Writing into the snapshot failed with `Read-only file system`, and `btrfs property get` printed `ro=true`.
- `btrfs filesystem du -s` right after taking a snapshot of a second subvolume showed 20.00 MiB in each, with `Exclusive` at 0 and `Set shared` at 20.00 MiB. Nothing had been copied. After the original data was deleted from `@home`, the snapshot showed the 20 MiB as its own `Exclusive` data: the space comes back only when the last snapshot that holds it is deleted.
- To **restore**, a writable snapshot was made from the read-only one. The new subvolume had the old note and the old file list, and a file could be created in it.
- `cp --reflink=always` made a copy of a 20 MiB file at once, and `filesystem du` then showed 40 MiB total and 20 MiB shared: two names for the same blocks until one changes.
- `btrfs filesystem show` reported `Total devices 1`.

Everything the snapshot protects is on the same device as the original. Lose that disk and the snapshots go with it. A snapshot protects you from your own mistakes and bad updates. It is not a backup, and the sentence belongs in every guide that mentions snapshots. A backup is a copy on a different device, ideally in a different place.

### Snapper, and a warning about the wiki

Snapper is a tool for managing snapshots of Btrfs subvolumes. Per the wiki, you create a configuration for a subvolume with `snapper -c config create-config /path`, which writes a file under `/etc/snapper/configs/`, creates a `.snapshots` subvolume and registers the configuration. A timeline can take a snapshot every hour and clean old ones once a day, controlled by `TIMELINE_*` variables. `snapper -c config create --description desc` takes a manual snapshot that is kept until you delete it. The `snap-pac` package uses pacman hooks to take a pair of snapshots around every package transaction, and `grub-btrfs` adds the snapshots to the GRUB menu.

The wiki's restore section is marked as having disputed factual accuracy in several places, and one layout note says the suggested layout is not meant to be used with `snapper rollback`. So do not copy a restore procedure from it without understanding it. The test above shows the principle: a restore is a writable snapshot of an old state, and the broken subvolume is moved aside, not deleted. The suggested layout in the wiki gives each thing its own subvolume: `@` for `/`, `@home` for `/home`, `@snapshots` for `/.snapshots` and `@var_log` for `/var/log`. Keeping logs and user data in separate subvolumes means that rolling back the system does not erase your files or the evidence of what went wrong.

One more caution from the Btrfs page: disabling copy-on-write for files with `nodatacow` also disables checksums, so Btrfs can no longer detect corruption in those files. Do not use it as a general performance tweak.

None of Snapper was run, since it is not installed on the test machine. Practise it in a virtual machine.

## Containers: a few kernel features in a trench coat

A container is not a small virtual machine. It is a normal process that the kernel has been told to show a limited view of the system. Two kernel features do the work: **namespaces**, which give a process its own view of process IDs, hostnames, network interfaces, mounts or users, and **cgroups**, which limit how much CPU and memory it may use. The Wikipedia article lists eight kinds of namespace (cgroup, IPC, mount, network, PID, time, user and UTS) and calls namespaces together with cgroups the foundation of Docker, Kubernetes, LXC and Podman.

### Namespaces by hand

Docker's command-line client was installed on the test machine, but no daemon answered, so no container was started. The kernel features were exercised directly with `unshare`:

- `unshare --pid --fork --mount-proc ps -e` listed one process, `ps` itself, with PID 1. Inside a new PID namespace the processes of the host are invisible.
- `unshare --uts` let a process change the hostname to `lab-container` while the host's own name stayed `vm`.
- As the unprivileged user `nobody` (UID 65534), `unshare --user --map-root-user` made `id -u` print `0`, and `/proc/self/uid_map` read `0 65534 1`. That line means: UID 0 inside the namespace is UID 65534 outside, one UID long. The process feels like root, and the kernel still treats it as `nobody`.
- The sysctl `user.max_user_namespaces` was 32004 on that machine, so unprivileged users may create many.

That last result is the idea behind **rootless** containers. It also shows why the Podman page carries a note that unprivileged user namespaces increase the kernel's attack surface: a feature that lets ordinary users create new views of the system is a feature the kernel must get right.

### Docker and Podman, from the wiki

Docker runs a daemon, `docker.service` or `docker.socket`, and the `docker` command talks to it. The wiki gives two warnings that every administrator should know. Anyone in the `docker` group is **root equivalent**, since they can start a privileged container. And the Docker API is unencrypted and unauthenticated by default, so opening it on TCP is equivalent to unsecured remote root access unless protected with SSH or TLS.

Podman gives a similar command line with no required daemon, and it supports **rootless** containers. For a user to run them, the wiki says an entry for that user must exist in `/etc/subuid` and `/etc/subgid`, which assign a range of subordinate IDs. The wiki's argument for rootless mode is the same as chapter 18's: an attacker who escapes a rootless container does not have root over the system. The `podman-docker` package provides a `docker` command that calls Podman, so scripts written for Docker keep working.

Neither tool was run. If you try them, do it in a virtual machine and, for Docker, think about who is in the `docker` group before you add yourself.

## Arch for security and forensics

The goals you set at the start can now be connected to what you built.

- **Administration.** Rolling releases and a short package list make a system you can describe completely. Your dotfiles repository, your package list and your configuration drop-ins are a recipe for rebuilding it.
- **Security engineering.** A minimal install exposes little. The Arch Security Team publishes advisories and a tracker for vulnerabilities in packages, and the wiki's "Getting involved" page lists helping with that tracking as a way to contribute. Chapters 17 and 18 are the skeleton of a hardening baseline.
- **Penetration testing.** What decides your usefulness is the habit chapters 14 and 18 built: knowing what runs, where it listens and how it authenticates. Test only systems you own or have written permission to test.
- **Forensics.** You have already met the building blocks: reading a journal from a mounted disk (chapter 18), the LUKS header and what a TPM binds to (chapter 17), and now read-only snapshots, which preserve a state of a subvolume that cannot be changed through that snapshot. In the test, the read-only snapshot kept its old contents while the live data changed. For evidence work, though, the correct tool is an image of the disk taken with a write blocker, not a snapshot on the suspect system. Always record what you changed.

## Keeping the knowledge alive, and giving back

Arch changes, and so does everything in this course. The method that outlasts any chapter is the one you have been using: read the live page, check its last-edited date, test in a throwaway place, write down what you did, and trust the observed behaviour over the remembered one. Several chapters here carry dated snapshots because the wiki moves faster than a course can.

An older copy of the wiki's "Getting involved" page lists the official ways to contribute, and the list is not exhaustive: help on the forums, edit the ArchWiki, join the IRC channel, send anonymous package statistics with `pkgstats`, report and fix bugs with the bug tracker, help the Security Team track vulnerabilities, test packages before they reach the main repositories, create and adopt packages in the AUR, and contribute to Arch's own software. It adds that becoming a developer or trusted user usually follows a track record of helpful contributions. Because this list comes from an older copy, read the current page before acting on any item.

The easiest first contribution is the one this course relies on: fix an error in a wiki page you tested yourself. If a command in a chapter here does not behave as written on your hardware, that is a finding. Report it on the Optimal repository, and where the wiki is wrong, edit the wiki.

## Practice: three small experiments and one plan

1. **Snapshot on a file.** On any Linux machine with `btrfs-progs` and root, create a 256 MB file, format it with `mkfs.btrfs`, attach it with `losetup --find --show`, mount it in a new directory, and repeat the experiment: a subvolume, a read-only snapshot, a change to the original, and a check that the snapshot did not move. Finish with `umount` and `losetup -d`. Compare `btrfs filesystem du` before and after you delete the original data.
2. **Restore by snapshot.** From the read-only snapshot make a writable one, check its contents, and write down in two sentences why this is safer than copying files back by hand.
3. **A container by hand.** Run `unshare --pid --fork --mount-proc ps -e`, then change the hostname inside `unshare --uts`, then as an ordinary user run `unshare --user --map-root-user id -u` and read `/proc/self/uid_map`. Explain each result in one line.
4. **Plan a rebuild.** In a virtual machine, run `archinstall` once, with sensible choices, and diff its result against your hand install: partitions, boot entries, enabled services and packages. Keep the differences in a list.
5. **Choose your next project.** Write one sentence for each goal you care about (administration, security engineering, penetration testing, forensics) naming the next thing you will build or study, and the machine you will do it on.

## In the field: the same few habits in every job

Whatever role you move toward, the work comes down to a handful of habits that this course repeated on purpose. Know what is on the machine and why. Reduce what can reach it. Make changes you can undo, and test the undo. Keep evidence of what happened, in logs and in states you can inspect later. And write down what you did, so that the next person, who may be you in six months, can follow it. Containers, snapshots and installers change how quickly you can do these things. They do not replace understanding, and a system you cannot explain is a system you cannot defend. Every exercise here assumed your own machines. Respect that boundary, since the same skills used without permission are an offence, and the people who build careers in this field are the ones whose clients and employers can trust them.

## Key takeaways: automation, undo and isolation

- archinstall automates the install with different defaults from the guide, ships profiles that package maintainers do not support, and has no safety net in manual partitioning. A blank root password disables root.
- Btrfs is copy-on-write. A snapshot shares all its blocks with its source at first, and the space returns only when the last snapshot holding the old data is deleted.
- A snapshot lives on the same device as the original, so it protects against mistakes and not against disk loss. It is not a backup.
- Restore by making a writable snapshot from an old one and moving the broken subvolume aside. The wiki's Snapper restore section has disputed passages, so understand it before using it.
- Disabling copy-on-write with `nodatacow` also disables checksums.
- A container is a process with limited namespaces and cgroups. A user namespace can map UID 0 inside to an unprivileged UID outside, which is the basis of rootless containers.
- The `docker` group is root equivalent, and the Docker API is unauthenticated by default. Rootless Podman needs `subuid` and `subgid` entries and avoids handing out root.
- Read the live page, check its date, test somewhere safe and write down what you did. Practise only on systems you own or are authorised to examine.

```quiz
In the Btrfs test you deleted the 20 MiB file from the live subvolume after taking a read-only snapshot. What happened to the space?
- [ ] It was freed at once, because the file no longer existed in the live subvolume
- [x] It stayed in use, because the snapshot still referred to those blocks and showed them as its own exclusive data
- [ ] It was copied into a second area, so the file system now held two full copies
> The snapshot shared the blocks with the original. Once the original dropped them, only the snapshot referred to them, and they stay until it is deleted.
```

```quiz
Why is a Btrfs snapshot on the same disk not a backup?
- [ ] Because snapshots are always read-only, and a backup must be writable
- [ ] Because snapshots copy the data twice, which makes the disk fail sooner
- [x] Because the snapshot sits on the same device, so a disk failure destroys the original and the snapshot together
> The test showed Total devices 1. The snapshot protects against mistakes, while a backup needs a copy on a different device.
```

```quiz
As user nobody you ran unshare --user --map-root-user and id -u printed 0, with the uid_map line "0 65534 1". What does that line mean?
- [ ] The process became real root and may now change any file on the host
- [x] UID 0 inside the namespace is mapped to UID 65534 outside, for a range of one ID
- [ ] The kernel copied the password file into the namespace with 65534 users
> Inside, the process looks like root. The kernel still treats it as the unprivileged user, which is how rootless containers work.
```

```quiz
A colleague adds all developers to the docker group so that they need no sudo. What is the security problem?
- [ ] The group only allows reading container logs, so nothing is at risk
- [ ] Docker then refuses to start containers for members of that group
- [x] Members can start privileged containers, so the group is root equivalent
> The wiki warns that anyone in the docker group is root equivalent because they can use docker run with the privileged option. Rootless Podman is one alternative.
```

```flashcard
What are the two kernel features that a container is built from, and what does each do?
---
Namespaces give a process its own view of the system, for example its own process IDs, hostname, network interfaces, mounts or users. Cgroups limit the resources it may use, such as CPU and memory. A container is an ordinary process with those restrictions, not a small virtual machine.
```

```flashcard
How do you restore a subvolume from a read-only snapshot, and what do you do with the broken one?
---
Make a writable snapshot of the read-only one, which gives you the old state as a normal subvolume. Move the broken subvolume aside instead of deleting it, mount the restored one in its place and delete the old one only when you are sure.
```

```explain
Your team wants to "just use snapshots and containers" for safety in a new project. Explain what each protects against, what neither protects against, and what you would add.
---
Snapshots let you undo changes on the same disk: a bad update or an accidental deletion can be rolled back quickly, and old states can be inspected. They do not protect against losing the disk, so a backup on a different device is still needed. Containers isolate a process's view of the system and limit its resources, which reduces the damage of a bug or a compromised service. They are not a complete security boundary, because they share the kernel, and a user in the docker group is effectively root. Running rootless, limiting what the container can reach, keeping the firewall and key-only access from the hardening chapter, and restoring from backup on a regular schedule would complete the picture.
```

```resources
- title: Archinstall, ArchWiki
  url: https://wiki.archlinux.org/title/Archinstall
  source: archwiki
  kind: reference
  why: What the guided installer does, how to update it on the live medium, profiles and the warnings about different defaults and manual partitioning. Short, so read it before the official documentation it links to.
  checked: 2026-12-20
- title: Btrfs, ArchWiki
  url: https://wiki.archlinux.org/title/Btrfs
  source: archwiki
  kind: reference
  why: Creating the file system, configuring it (copy-on-write, nodatacow, compression), usage, known issues, tips and troubleshooting. Long, so start with the usage and known issues sections.
  checked: 2026-12-20
- title: Snapper, ArchWiki
  url: https://wiki.archlinux.org/title/Snapper
  source: archwiki
  kind: tutorial
  why: Configurations, timeline and manual snapshots, pre and post snapshots around pacman with snap-pac, grub-btrfs and a suggested layout. The restore section is flagged as disputed, so read it critically and test in a VM.
  checked: 2026-12-20
- title: Podman, ArchWiki
  url: https://wiki.archlinux.org/title/Podman
  source: archwiki
  kind: reference
  why: Installing Podman, running rootless with subuid and subgid, the docker compatibility package and networking. Read it next to the Docker page to see where the daemon and root differ.
  checked: 2026-12-20
- title: Getting involved, ArchWiki
  url: https://wiki.archlinux.org/title/Get_involved
  source: archwiki
  kind: reference
  why: The official list of ways to contribute: forums, wiki, bug tracker, security tracking, testing and the AUR. This chapter used an older copy because the live page was blocked from the test machine, so read the current version.
  checked: 2026-12-20
- title: Linux namespaces, Wikipedia
  url: https://en.wikipedia.org/wiki/Linux_namespaces
  source: wikipedia
  kind: detour
  why: Optional. The eight kinds of namespace, and how they combine with cgroups to make containers. It names the kernel features behind the unshare commands you ran in this chapter.
  checked: 2026-11-30
```
