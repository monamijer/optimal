# What digital forensics is, and the rules it runs on

> Objectives: define digital forensics and its four phases, say how it differs from penetration testing and incident response, state the three habits that every later chapter depends on, rank the places data lives by how fast it disappears, and see for yourself that merely reading a file can change it
>
> Snapshot: written from RFC 3227 (February 2002) and NIST Special Publication 800-86 (August 2006), both read on 26 and 27 December 2026, and from the mount(8) manual page. The commands were run on Ubuntu 24.04 (coreutils 9.4, util-linux mount) in a virtual machine, as root, on throwaway image files. The two standards are old, and this chapter says where a point has aged.

A disk, a phone or a laptop is not a diary: it records what a program did, not who sat at the keyboard or why. Digital forensics is the discipline of getting from those records to a statement you can defend. Most of this course is tools (partition tables, file systems, timelines). This chapter is the part that tools cannot supply: what you are allowed to do, what you must not do, and what you may claim. Skip it and every later skill produces results that fall apart the first time someone asks "how do you know?".

## What it is

NIST's guide defines digital forensics as "the application of science to the identification, collection, examination, and analysis of data", and adds that this must preserve the integrity of the information and keep a strict chain of custody. The same guide names four phases, which are a good map for the whole course:

1. **Collection.** Identify, label, record and acquire the data from its sources, while preserving its integrity.
2. **Examination.** Process the collected data with a mix of automated and manual methods, and pull out the parts that matter, still preserving integrity.
3. **Analysis.** Study the results of the examination with "legally justifiable methods and techniques" to answer the questions that started the work.
4. **Reporting.** Report the results, including the actions taken and what could be improved.

The next chapters follow this order. Chapters 2 to 4 set up the lab and cover collection, chapters 5 to 12 are examination and analysis, and chapters 13 and 14 pull everything together and end with reporting.

Notice what is missing from the list: a verdict. Forensics produces findings with a stated level of confidence. "The file was deleted at 14:03" is a finding. "The owner tried to hide it" is a story, and the evidence rarely carries it.

## How it differs from its neighbours

- **Penetration testing** asks "could someone get in?" and attacks a system, with permission, to find out. Forensics asks "what happened?" and begins after the fact, so it must not change the thing it studies.
- **Incident response** is the whole effort of handling a security event: detect, contain, remove the cause, recover. Forensics is one tool inside it, the one that answers questions about what the attacker did. The two pull in opposite directions at the start: responders want the compromised machine isolated or repaired quickly, and examiners want it left alone until the evidence is saved. A good plan decides that order before an incident, not during it.
- **System administration** keeps machines working. An administrator's instinct is to fix, and fixing overwrites. Learning to look first is the main change in habit.

The security course in Optimal (`securite_informatique`) has short chapters on forensics and incident response. This course is the depth behind them.

## Three habits

Every rule below comes from three ideas, and later chapters apply them over and over.

1. **Do not change the original.** Work on a copy, and make the copy in a way that cannot write back. RFC 3227, the IETF's guidelines for collecting and archiving evidence, lists what to avoid when you are on a live system: "Don't shutdown until you've completed evidence collection", "Don't trust the programs on the system", and "Don't run programs that modify the access time of all files on the system". Each warning has a reason. Shutting down destroys memory. The programs on the machine may be the attacker's. And a recursive search over the whole disk rewrites the very timestamps you needed.
2. **Write down what you do.** The RFC's chain of custody asks for where, when and by whom the evidence was found and collected, where, when and by whom it was handled or examined, who had custody and during what period, and how any transfer happened. In practice this is a notebook: every command, its output, the time in UTC, and why you ran it. Chapter 3 turns this into a routine.
3. **Claim only what the evidence supports.** A timestamp says what the file system recorded, not what a person did. When two explanations fit, the report says so. Chapter 14 is about writing this down, but the habit starts now: when you notice yourself saying "so he must have", stop and write "the evidence shows" instead.

## The law is part of the method

Forensics touches other people's data, and the rules differ by country, by employer and by whether the machine is a person's own. The RFC has a section on privacy that begins: "Respect the privacy rules and guidelines of your company and your legal jurisdiction." This course cannot tell you what is legal where you live, and nothing in it is legal advice. It can give you a working rule that is safe nearly everywhere:

- Examine only machines, accounts and images that you own, or for which you hold **written** permission from whoever has the authority to give it.
- The permission names the scope: which device, which accounts, for what purpose, until when.
- If you find something outside the scope, especially evidence of a serious crime, stop, write down what you saw and ask the person who authorised you or a lawyer. Do not keep exploring.

Every lab in this course uses images you build yourself, so the question never arises. The habit should exist before you meet a real case.

## The order of volatility

Data lives in layers that vanish at different speeds. RFC 3227 lists them, from the first to disappear to the last:

1. Registers and cache.
2. The routing table, the ARP cache, the process table, kernel statistics, memory.
3. Temporary file systems.
4. Disk.
5. Remote logging and monitoring data that is relevant to the system.
6. Physical configuration and network topology.
7. Archival media.

The rule is to collect the most volatile first. If you pull the power to "preserve" a disk, you have thrown away the memory, the open network connections and the list of running programs, which may be the only place a piece of malware exists. If you instead start by copying the disk of a running machine, the machine keeps writing while you read. There is no perfect order for every case. Write down which trade-off you chose and why.

The RFC is old (2002) and some of its details have aged: encrypted disks, solid-state drives and cloud services were not part of its picture. Chapter 12 returns to encryption, and the order of volatility still tells you what to ask first.

### Looking at the layers on your own machine

You can see most of these layers with ordinary commands. Run them on a Linux machine you own and look at the shape of each answer, not the exact values, which will differ from one machine to the next:

```text
$ date; date -u
$ uptime
$ ps -eo pid,lstart,cmd --sort=lstart | head -5
$ ss -tun
$ ip neigh
$ head -3 /proc/meminfo
$ findmnt -t tmpfs -o TARGET,FSTYPE
$ lsblk -o NAME,SIZE,TYPE,MOUNTPOINTS
```

On the machine used to test this chapter, `date` printed a local time one hour ahead of the line from `date -u`. Two clocks, one machine: that difference is why chapter 3 insists on recording time in UTC. `ps` listed every process with its start time (the first, PID 1, started at boot), `ss -tun` showed one established TCP connection to port 443, and `ip neigh` showed the gateway in the neighbour table with the state `REACHABLE`. `/proc/meminfo` reported about 8 GiB of memory, almost all of it free, and `findmnt -t tmpfs` listed file systems that live in memory and disappear at shutdown. `lsblk` showed the one disk. None of these answers can be recovered from the disk after a power-off, which is the whole point of the order.

Each command you run also changes the machine a little: it creates a process, opens files and touches memory. This is the **observer effect**, and examiners accept it on a live system as long as they know it exists and record what they ran. The next section shows a case where it matters.

## Reading can change evidence

The RFC warns against running programs that modify the access time of every file. The reason is the **atime** timestamp, the time a file was last read. Whether a read updates it depends on how the file system is mounted, and mount(8) lists the choices: `noatime` does not update inode access times, `relatime` updates them "relative to modify or change time", and `strictatime` "allows to explicitly request full atime updates".

The lab below shows all three on a small image file. It needs root, because mounting does, and it touches nothing outside the image.

```text
$ truncate -s 8M a.img
$ mkfs.ext4 -q -F a.img
$ mkdir m
$ L=$(losetup -f --show a.img)
$ mount -o noatime $L m
$ echo data > m/f.txt
$ stat -c 'create atime=%x' m/f.txt
$ sleep 1.2; cat m/f.txt > /dev/null
$ stat -c 'read   atime=%x' m/f.txt
$ umount m; losetup -d $L
```

With `noatime`, the two `stat` lines printed the same time to the nanosecond: reading changed nothing. Repeat the lab with `-o strictatime` instead and add a second `cat` and a third `stat`. On the test machine each read moved the access time forward (the second line was a few seconds after the first, and the third a little later still).

The default on most current Linux systems is `relatime`, and it sits between the two. On an ordinary file on the test machine's root file system, which was mounted with `relatime`, a file was created and then read twice with a pause between. The first read moved the atime and the second did not. A freshly created file has an atime that is not newer than its mtime, which is the case in which `relatime` updates it. The test did not try the other rules the kernel applies, so treat this as one observed case, not the full rule. In plain words: the first time anyone reads a recently written file, the record of the previous access can be overwritten. If you had then run `grep -r` over the whole disk of a suspect machine, you would have overwritten that record for every file you touched.

This is why chapter 2 mounts images read-only and with extra options, and why chapter 4 copies whole disks at the block level, below the file system, where there are no timestamps to update.

## Practice: ranking your own data

1. Run the eight commands from the section on layers. For each one, write the matching item of the RFC's list next to it and one sentence on what a power cut would do to that answer.
2. Add a ninth layer the RFC did not have in mind: a phone, a cloud account or a USB stick you own. Where would its volatile data be, and who could remove it remotely?
3. Repeat the atime lab with `noatime`, `relatime` and `strictatime`. For `relatime`, read the file twice with a pause and compare the second `stat` with the first. Write one line per case, in UTC (add `-u` to `date` for the times you note, and remember that `stat` prints local time unless you set `TZ=UTC` for the command).

## In the field: a request you should not answer yet

A friend says their ex-colleague deleted files from the team's shared laptop and asks you to "look into it tonight". Before you touch the machine, write three things: who owns the laptop and who has authorised you in writing, what you are being asked to find, and which parts of the machine are out of scope (a personal mailbox, say). Then decide the first action: if the laptop is running, the order of volatility says to capture the volatile data first, and if it is off, leave it off. Do not turn it on to "just check". If you cannot answer the first question, you stop there, however friendly the request.

## Key takeaways: what digital forensics is

- Digital forensics is the application of science to identifying, collecting, examining and analysing data while preserving its integrity and keeping a chain of custody. The four phases are collection, examination, analysis and reporting.
- It differs from penetration testing (attack to find holes) and from system administration (fix and overwrite). It is one part of incident response, and the order between containment and preservation must be decided in advance.
- Three habits: do not change the original, write down what you do, claim only what the evidence supports.
- Examine only what you own or hold written permission for, and stop when you find something outside the scope.
- The order of volatility runs from registers and cache through memory, temporary file systems and disk to remote logs and archival media. Collect the most volatile first and record the trade-off.
- Reading can change evidence. Under `relatime` a first read of a recent file moves its access time, `noatime` never does and `strictatime` always does.

```quiz
According to RFC 3227, what should you avoid doing on a live system you are collecting evidence from?
- [ ] Writing down the time of every action
- [x] Shutting down before evidence collection is complete
- [ ] Recording which programs are running
> The RFC lists "Don't shutdown until you've completed evidence collection". A shutdown destroys memory and the other volatile data that sit above the disk in the order of volatility.
```

```quiz
In the atime lab, what happened with `noatime` when the file was read between two `stat` commands?
- [ ] The access time moved forward by the length of the pause
- [ ] The access time reset to the creation time
- [x] The two stat lines printed identical times, so reading changed nothing
> Under `noatime` the kernel does not update inode access times. With `strictatime`, each read moved the time forward.
```

```quiz
Which statement describes the difference between forensics and penetration testing?
- [ ] Both attack a live system, but forensics has to do it faster
- [x] Penetration testing attacks a system, with permission, to find weaknesses; forensics studies what already happened without changing it
- [ ] Forensics is a type of penetration test that only targets disks
> A penetration test asks whether someone could get in. Forensics begins after the fact and has to leave the evidence as it found it.
```

```quiz
You find files that look like evidence of a serious crime on a machine you were authorised to examine for a licensing problem. What is the safest next step?
- [ ] Copy everything you can find, since it might be useful
- [ ] Keep going until you have a full picture, then decide who to tell
- [x] Stop, write down what you saw and where, and consult the person who authorised you or a lawyer
> The permission names a scope. Anything outside it is a question for the authority who gave the permission, and exploring further could itself be unlawful.
```

```flashcard
Name the four phases of the forensic process in the NIST guide.
---
Collection, examination, analysis and reporting. Collection identifies, labels, records and acquires data while preserving integrity; examination processes it and extracts what matters; analysis draws useful conclusions with legally justifiable methods; reporting presents the results and the actions taken.
```

```flashcard
What are the three habits every later chapter depends on?
---
Do not change the original, write down what you do, and claim only what the evidence supports.
```

```explain
In your own words: why does the order of volatility tell you to collect memory before disk, and what is the cost of getting the order wrong?
---
Memory and the process table disappear at shutdown or change as the machine runs, while a disk keeps its content. So memory goes first. If I power off first to protect the disk, I lose the running programs, the open connections and any malware that lives only in memory, and I can never get them back. If I copy the disk of a running machine first, the machine keeps writing and my copy may change. I cannot avoid every cost, so I write down which one I chose and why.
```

```resources
- title: RFC 3227, Guidelines for Evidence Collection and Archiving
  url: https://datatracker.ietf.org/doc/html/rfc3227
  source: other
  kind: reference
  why: The order of volatility, the list of things to avoid on a live system, the chain of custody questions and the privacy section, all in a short document. It dates from 2002, so read it for the principles, not the tool names.
  checked: 2026-12-27
- title: NIST SP 800-86, Guide to Integrating Forensic Techniques into Incident Response
  url: https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-86.pdf
  source: other
  kind: reference
  why: The definition and the four phases used in this chapter, plus how forensics fits into incident response. A long PDF from 2006: the executive summary is enough for this chapter, and the later sections go deeper on each data source.
  checked: 2026-12-27
- title: mount(8), Linux manual page
  url: https://man7.org/linux/man-pages/man8/mount.8.html
  source: manpage
  kind: reference
  why: The access time options used in the lab (noatime, relatime, strictatime) and, under -r, the warning that a read-only ext3 or ext4 mount may still write to the device. Chapter 2 uses that warning.
  checked: 2026-12-27
- title: Locard's exchange principle
  url: https://en.wikipedia.org/wiki/Locard%27s_exchange_principle
  source: wikipedia
  kind: detour
  why: Optional. The idea behind all trace evidence, "every contact leaves a trace", formulated by the French forensic pioneer Edmond Locard. The article says it also applies to computer forensics, which is a good question to carry into the next chapters.
  checked: 2026-12-27
```
