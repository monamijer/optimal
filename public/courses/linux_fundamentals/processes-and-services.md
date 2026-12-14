# What is running: processes, signals and services

> Objectives: list and inspect processes, control foreground and background jobs, send the right signal, and explain what a service and a systemd unit are.

## A process is a running program

A **process** is a program that is running. The kernel gives each one a **process ID** (PID), and records its **parent** (PPID), the process that started it. Your shell is a process, and every command you type becomes its child. Process 1 is the first one started at boot, the ancestor of the rest. Information about each process is exposed under `/proc/PID`, which you met in the file-tree chapter.

`ps` reports **a snapshot of the current processes**; for live updates the manual page itself says to use `top`. It has two option styles: UNIX style with dashes (`ps -ef`) and BSD style without (`ps aux`). The page recommends not mixing them, so avoid `ps -aux`.

```text
$ ps -ef | head -n 1
UID        PID  PPID  C STIME TTY          TIME CMD
$ ps -o pid,ppid,stat,args -p 468
  PID  PPID STAT COMMAND
  468   466 S    sleep 300
```

The **STAT** column gives the state: `R` running or runnable, `S` sleeping while it waits for an event, `D` uninterruptible sleep (usually waiting for input or output), `T` stopped by a job control signal, and `Z` a **zombie**: a process that has finished but has not yet been reaped by its parent. Extra letters can follow the first one.

## Foreground, background and jobs

A command normally runs in the **foreground** and holds the terminal. Add `&` to start it in the **background** and get the prompt back. `jobs` lists the jobs of your shell, `fg` brings one to the foreground and `bg` lets a stopped one continue in the background. Pressing **Ctrl+Z** stops the foreground job, and **Ctrl+C** interrupts it.

```text
$ sleep 300 &
[1] 468
$ jobs
[1]+  Running                 sleep 300 &
```

## Signals

A **signal** is a short message the kernel or another process sends to a process. A program may install a **handler**, a function that runs when the signal arrives; if it does not, the default action applies. The signal(7) page lists them. These are the ones to know (numbers as on x86):

| Signal | Number | Default action | Meaning |
|---|---|---|---|
| SIGHUP | 1 | terminate | hangup detected on the controlling terminal |
| SIGINT | 2 | terminate | interrupt from the keyboard (Ctrl+C) |
| SIGQUIT | 3 | terminate and dump core | quit from the keyboard |
| SIGKILL | 9 | terminate | kill signal |
| SIGTERM | 15 | terminate | termination signal |
| SIGCONT | 18 | continue | continue if stopped |
| SIGSTOP | 19 | stop | stop the process |
| SIGTSTP | 20 | stop | stop typed at the terminal (Ctrl+Z) |

**SIGKILL and SIGSTOP cannot be caught, blocked or ignored.** That is the difference that matters: `kill PID` sends SIGTERM, which a program can catch to save its work and exit cleanly; `kill -9 PID` sends SIGKILL, which the kernel enforces without giving the program a chance to clean up. So try plain `kill` first and keep `-9` for a process that does not respond. In the shell, a process ended by signal *n* reports the exit status 128+*n*: 143 for SIGTERM, 137 for SIGKILL.

You can send signals only to your own processes unless you are the administrator, because user IDs govern signal permissions.

A **zombie** cannot be killed: it is already dead. It only keeps a table entry until its parent collects its exit status. The fix is to make the parent reap it, or to end the parent so that the init process adopts and reaps the zombie.

## Services and systemd

A **service**, or **daemon**, is a process that runs in the background to provide something: a login server, a scheduler, a network manager. On most distributions today, including Arch Linux, **systemd** starts and supervises them. The systemd(1) page calls it "a system and service manager" and, when it runs as process 1, it is the init system that starts userspace services.

systemd organizes its work in **units**. A service is one type; the page lists eleven types, among them service, socket, target, timer, mount, device and swap. Most units are defined in **unit files**, and units are named after their files, for example `systemd-journald.service`. A **target** groups units or marks a synchronization point during boot; at boot systemd activates `default.target`, usually an alias for `multi-user.target` or `graphical.target`.

You look at them with `systemctl` and read their logs with `journalctl`:

```text
$ systemctl status systemd-journald.service
$ systemctl list-units --type=service
$ journalctl -u systemd-journald.service
```

These need a machine that runs systemd, such as a virtual machine, and their output depends on your system, so it is not shown here. The Arch Linux course returns to units, timers and the journal in detail.

## In the field: process triage

When someone asks "is something odd running on this machine?", they list the processes with their owners and parents and then ask three questions about each unfamiliar one: who runs it, who started it, and where is its program? Practise on a harmless process:

```text
$ sleep 300 &
$ ps -eo pid,ppid,user,stat,args --forest | head -n 4
$ ls -l /proc/$!/exe
lrwxrwxrwx ... /proc/468/exe -> /usr/bin/sleep
$ kill $!
$ wait $!; echo "status: $?"
status: 143
```

`--forest` draws the parent and child relationship as a tree, `/proc/PID/exe` is a link to the program file that the process runs, and `$!` is the PID of the last background job. The exit status 143 is 128 + 15: the proof that the process ended on SIGTERM. Run this only on your own machine. Add the output of `ps -eo pid,user,args --sort=user | head` to your `machine-card.txt`.

## Key takeaways: processes

- A process has a PID and a parent PPID; `ps` takes a snapshot and `top` is live.
- STAT letters: R running, S sleeping, D uninterruptible, T stopped, Z zombie.
- `&`, `jobs`, `fg`, `bg`, Ctrl+Z and Ctrl+C control jobs in the shell.
- `kill` sends SIGTERM (15) by default; SIGKILL (9) cannot be caught or ignored, so keep it as a last resort.
- A shell reports 128+signal as the exit status of a process ended by a signal.
- A service is a background process; systemd manages them as units (services, sockets, timers, targets) defined in unit files.

```quiz
Why try `kill PID` before `kill -9 PID`?
- [ ] Because `kill -9` only works for the administrator
- [x] Because SIGTERM can be caught, so the program can save its work and exit cleanly, while SIGKILL cannot be caught
- [ ] Because `kill PID` is the stronger signal
> SIGKILL is enforced by the kernel and cannot be caught, blocked or ignored, so the program gets no chance to clean up.
```

```quiz
What does the STAT letter Z mean in `ps` output?
- [ ] The process is sleeping
- [x] The process has finished but its parent has not collected its exit status yet
- [ ] The process is stopped by Ctrl+Z
> A zombie keeps only an entry in the process table. It cannot be killed; the parent has to reap it, or exit so that init does.
```

```quiz
Which key press sends SIGINT to the foreground job?
- [ ] Ctrl+Z
- [x] Ctrl+C
- [ ] Ctrl+D
> Ctrl+C sends SIGINT, the interrupt from the keyboard. Ctrl+Z sends SIGTSTP to stop the job, and Ctrl+D ends input.
```

```quiz
A background job ended with the shell exit status 137. What does that tell you?
- [ ] It ran out of memory by design
- [x] It was ended by signal 9, SIGKILL (128 + 9)
- [ ] It finished normally after 137 seconds
> Shells report 128 plus the signal number for a process that a signal terminated: 143 for SIGTERM, 137 for SIGKILL.
```

```flashcard
Which two signals can a program not catch, block or ignore?
---
SIGKILL (9) and SIGSTOP (19).
```

```flashcard
What is a systemd unit?
---
An object that systemd manages, such as a service, socket, timer, mount or target. Most units are defined in unit files and named after them, for example `systemd-journald.service`.
```

```explain
In your own words: what is the difference between a program, a process and a service?
---
A program is a file on disk. A process is a running instance of it, with a PID, a parent and an owner, and the same program can run as several processes. A service is a process, or a group of them, that runs in the background to provide something over time, and on most systems systemd starts it, supervises it and describes it as a unit.
```

```resources
- title: ps(1), report a snapshot of the current processes
  url: https://man7.org/linux/man-pages/man1/ps.1.html
  source: manpage
  kind: reference
  why: The state codes, the difference between UNIX and BSD option styles, and the output columns; keep it open while you practise.
  checked: 2026-12-14
- title: signal(7), overview of signals
  url: https://man7.org/linux/man-pages/man7/signal.7.html
  source: manpage
  kind: reference
  why: The full list of signals with numbers and default actions, and the sentence that SIGKILL and SIGSTOP cannot be caught, blocked or ignored.
  checked: 2026-12-14
- title: systemd(1)
  url: https://man7.org/linux/man-pages/man1/systemd.1.html
  source: manpage
  kind: reference
  why: What systemd is, the unit types and what a target is; read its first sections now and the rest when you meet your first unit file.
  checked: 2026-12-14
- title: Zombie process
  url: https://en.wikipedia.org/wiki/Zombie_process
  source: wikipedia
  kind: detour
  why: Why a finished process stays in the table, how it is removed, and why `kill` has no effect on it; a small tour of how parents and children work.
  checked: 2026-12-14
```
