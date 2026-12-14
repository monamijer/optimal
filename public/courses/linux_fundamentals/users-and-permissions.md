# Who may do what: users, groups and permissions

> Objectives: read and change the permissions of a file, explain how the kernel decides whether a process may touch it, and say what setuid, setgid and the sticky bit do.

## Users, groups and numbers

Every account has a **user ID** (UID) and belongs to one or more **groups**, each with a **group ID** (GID). The kernel works with the numbers; names are for humans. The account databases are plain text files in `/etc` (`/etc/passwd` and `/etc/group`; the manual pages passwd(5) and group(5) describe them). Hashed passwords are not kept in `/etc/passwd`: they live in `/etc/shadow`, which only the administrator and a privileged group can read.

`id` prints your numbers and groups, and `whoami` your user name. The administrator account, **root**, has UID 0.

A running process carries these identities too. The credentials(7) manual page explains that a process has a **real** user and group ID, which say who owns it, an **effective** ID that the kernel uses for permission decisions, and a list of **supplementary groups**. The same IDs decide who may send a signal to a process, which the next chapter uses.

## Reading `ls -l`

```text
$ ls -l report.txt
-rw-r----- 1 ana staff 1204 Dec 14 10:05 report.txt
```

The first character is the file type (`-` for a regular file, `d` for a directory, `l` for a symbolic link). The next nine are three triplets: permissions for the **owner** (`u`), the **group** (`g`) and **others** (`o`). Each triplet is `r` (read), `w` (write) and `x` (execute). Then come the link count, the owner, the group, the size, the date and the name.

On a directory the bits mean something different: `r` lets you list the names, `w` lets you create and remove entries, and `x` lets you enter the directory and reach what is inside it (the manual says "execute (or search for directories)"). A directory with `r` but no `x` shows names you cannot use.

## Changing permissions with `chmod`

`chmod` takes a **symbolic** mode or an **octal** one. Symbolic: who (`u`, `g`, `o`, `a`), an operator (`+` adds, `-` removes, `=` sets exactly) and the permissions (`r`, `w`, `x`):

```text
$ chmod u+x script.sh        # let the owner run it
$ chmod g-r,o= report.txt    # group loses read, others lose everything
```

Octal: read is 4, write is 2 and execute is 1, added up per triplet. So `640` means owner `rw-` (4+2), group `r--` (4) and others nothing, and `755` means `rwxr-xr-x`. A capital `X` grants execute only on directories, or on files that already have it for someone, which makes `chmod -R u+rwX,go-w dir` safe to run on a mixed tree. `-R` recurses.

Common mistake: `chmod -R 777` to "make it work". It gives everyone write access to everything. Find the real cause (a wrong owner, a missing `x` on a directory) instead.

## What new files get: `umask`

New files are created with permissions that the **umask** trims. A set bit in the mask means that permission is removed from new files. With the usual `022`, new files come out as `rw-r--r--` and new directories as `rwxr-xr-x`; with `077`, only the owner keeps access (`rw-------` and `rwx------`). Plain `umask` prints the current mask. It affects the current shell, not other programs already running.

## Special bits

Besides `rwx`, three bits matter:

- **setuid** on an executable makes it run with the effective user ID of the file's *owner*. `/usr/bin/passwd` is the classic example: it shows `-rwsr-xr-x`, the `s` where the owner's `x` would be, because it must update files that you cannot write.
- **setgid** does the same for the group; on a directory it is also used to make new files inherit the directory's group.
- The **sticky bit** on a directory prevents unprivileged users from removing or renaming files they do not own, even when the directory is writable by everyone. `/tmp` has it: `drwxrwxrwt`, the final `t`.

In octal, these are a fourth leading digit: 4 for setuid, 2 for setgid and 1 for sticky.

## Acting as another user: `sudo`

`sudo` allows a permitted user to run a command as the superuser or as another user, as a **security policy** decides; by default that policy is read from `/etc/sudoers`. `sudo -l` lists what you are allowed to run, and `sudo -u name command` runs a command as another user. Depending on the policy, you may have to type your password, and attempts, successful or not, may be logged. A fresh minimal system may not have `sudo` installed at all; the Arch Linux course installs and configures it by hand.

The idea behind it is **least privilege**: work as an ordinary user and take administrator rights only for the one command that needs them.

## Practice: read, change, test

```text
$ cd ~/lab
$ touch note.txt
$ ls -l note.txt
-rw-r--r-- 1 you you 0 Dec 14 10:30 note.txt
$ chmod 640 note.txt
$ chmod u+x,g-r note.txt
$ stat -c '%a %A' note.txt
700 -rwx------
$ (umask 077; touch private.txt; ls -l private.txt)
-rw------- 1 you you 0 Dec 14 10:31 private.txt
$ ls -l /usr/bin/passwd
-rwsr-xr-x 1 root root ... /usr/bin/passwd
$ ls -ld /tmp
drwxrwxrwt ... /tmp
```

Your names, sizes and dates will differ, and the exact mode of `passwd` depends on the distribution. Check yourself: why is `700` the result of the two `chmod` commands?

## In the field: which programs run with someone else's privileges?

A program with the setuid bit runs with its owner's privileges, so a flaw in it can be worth more than a flaw in an ordinary program. That is why people who review a system's security look at the list of setuid files first and ask of each: why is this one privileged, and is it needed? Make your own list:

```text
$ find /usr/bin -maxdepth 1 -perm -4000 -type f 2>/dev/null
```

`find DIR` walks a directory tree; `-type f` keeps regular files; `-perm -4000` keeps files that have the setuid bit set; `-maxdepth 1` stays in that directory; and `2>/dev/null` discards the error messages (standard error, from the last chapter). Add the output, and the output of `id`, to your `machine-card.txt`. Run it on your own virtual machine or computer only.

## Key takeaways: permissions

- The kernel works with UIDs and GIDs; a process has real and effective IDs plus supplementary groups.
- `ls -l` shows type and three `rwx` triplets for owner, group and others; on a directory, `x` means "may enter".
- `chmod` takes symbolic or octal modes (r=4, w=2, x=1); never use `-R 777` as a fix.
- The umask removes bits from new files: `022` gives `644` files and `755` directories.
- setuid and setgid run a program with its owner's or group's identity; the sticky bit protects files in shared directories like `/tmp`.
- `sudo` runs commands as another user under a policy; least privilege means using it only when needed.
- Reviewing setuid programs is a basic security check.

```quiz
What does mode 750 mean for a regular file?
- [ ] Everyone can read and execute it; only the owner can write
- [x] The owner has rwx, the group r-x, and others have no access
- [ ] The owner has rwx, the group rwx, and others r-x
> 7 = 4+2+1 (rwx) for the owner, 5 = 4+1 (r-x) for the group, and 0 means no permissions for others.
```

```quiz
A directory has permissions r-- for you and no x bit. What can you do?
- [ ] Enter it and read the files in it
- [x] See the names it contains, but not use them or enter it
- [ ] Nothing at all, the directory is hidden
> Read on a directory lists names. Execute (search) is needed to enter it and to reach what it contains.
```

```quiz
With umask 022, which permissions does a newly created file normally get?
- [ ] rwxr-xr-x
- [x] rw-r--r--
- [ ] rw-------
> The mask clears the write bit for group and others. New files do not start with execute, so they come out as 644; new directories come out as 755.
```

```quiz
Why does /tmp show `drwxrwxrwt`?
- [ ] The t marks a temporary mount
- [x] The sticky bit stops users from removing or renaming files they do not own, although everyone may write there
- [ ] The t means the directory is a link
> The sticky bit on a world-writable directory limits removal and renaming to the file's owner or the directory's owner (and the administrator).
```

```flashcard
What does the setuid bit do on an executable?
---
It makes the program run with the effective user ID of the file's owner instead of the user who started it, for example `/usr/bin/passwd`, which is owned by root.
```

```flashcard
How do you read the octal mode 640?
---
Owner 6 = rw-, group 4 = r--, others 0 = no access.
```

```explain
In your own words: why is `chmod -R 777` usually the wrong fix, and what would you check instead when a program says "permission denied"?
---
777 gives every user on the system write access to everything in the tree, which removes the protection the permissions exist for and can also expose secrets. Instead I would look at who owns the file and which user the program runs as (with `ls -l` and `id`), check that every directory on the path has the x bit for that user, and fix the owner, the group or the one missing bit.
```

```resources
- title: chmod(1), change file mode bits
  url: https://www.man7.org/linux/man-pages/man1/chmod.1.html
  source: manpage
  kind: reference
  why: The exact rules for symbolic and octal modes, the capital X, and the three special bits, including how the sticky bit works on directories.
  checked: 2026-12-14
- title: credentials(7), process identifiers
  url: https://man7.org/linux/man-pages/man7/credentials.7.html
  source: manpage
  kind: reference
  why: Explains real, effective and saved IDs and supplementary groups; read it to see what the kernel actually compares when it checks a permission.
  checked: 2026-12-14
- title: umask, the POSIX page
  url: https://man7.org/linux/man-pages/man1/umask.1p.html
  source: manpage
  kind: reference
  why: Defines the creation mask and how its bits remove permissions from new files; the page warns that Linux can differ from the POSIX text.
  checked: 2026-12-14
- title: sudo(8)
  url: https://man7.org/linux/man-pages/man8/sudo.8.html
  source: manpage
  kind: reference
  why: What sudo does, how the policy decides who may run what, and what -l and -u do.
  checked: 2026-12-14
- title: setuid
  url: https://en.wikipedia.org/wiki/Setuid
  source: wikipedia
  kind: detour
  why: The bit was invented by Dennis Ritchie and is in the first version of Unix; Bell Labs patented it in 1972 and put the patent in the public domain. Also why a flawed setuid program is dangerous.
  checked: 2026-12-14
```
