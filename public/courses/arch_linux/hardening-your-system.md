# Closing the doors: a firewall, SSH keys, sudo and logs

> Objectives: apply least privilege and defence in depth to a fresh Arch install; write and test a default-drop nftables ruleset without locking yourself out; restrict SSH to keys and check the effective settings; use sudo with validated drop-ins; read the journal after the fact
>
> Snapshot: written against the ArchWiki Security page (last edited 25 October 2026), nftables (6 September 2026), Uncomplicated Firewall (8 September 2026), OpenSSH (27 October 2026), sudo (22 May 2026) and systemd/Journal (9 July 2026), read from a saved copy of the wiki on 19 December 2026. The firewall, SSH and sudo parts were tested on a Debian-based machine (nftables 1.0.9, OpenSSH 9.6p1, sudo 1.9.15p5) in throwaway namespaces and directories. That machine has no running journal, no Arch packages and no UFW, so the journal and UFW sections and every Arch-specific path were read, not run. Each section says which is which.

Chapter 17 protected the disk and the boot chain. A running machine is a different problem: it listens on the network, it has accounts, and it will be attacked from the inside the day someone runs the wrong program. This chapter is the first pass at hardening a new install. It does not claim a safe system, because the wiki's own list of concepts starts with the opposite: you can make a system unusable by tightening it too much, and you cannot make it perfectly secure short of turning it off and putting it in concrete.

## Three ideas to hold onto

The wiki opens its Security page with a short list that is worth reading as a whole. Three of its items organise the rest of this chapter.

1. **Least privilege.** Each part of a system should be able to reach only what it strictly needs. A service that only talks to the local machine should not listen on every address. A user who needs one command as root should not get a root shell.
2. **Defence in depth.** Use independent layers, so that when one is breached another still stops the attack. A firewall, key-only SSH and a restricted root account each fail in a different way.
3. **Prepare for failure.** Decide before the incident what you will do after it. For this chapter that means logs you can read afterwards, and a way back into the machine when your own rule locks you out.

The wiki adds a line that is easy to laugh at and hard to disprove: the biggest threat is, and will always be, the user. Every example below also shows a way to hurt yourself, and the tests are chosen to show it.

## Who can talk to this machine: a firewall

The stock Arch kernel contains Netfilter, and the wiki notes that its front ends, nftables and the older iptables, are not enabled by default. A new install therefore accepts any packet that reaches a listening service. The wiki says it is highly recommended to set up some form of firewall.

The first useful habit is to look before you filter. The wiki lists the listening sockets with `ss -lpntu`, which shows the listening processes with numeric TCP and UDP ports. It adds a principle that no firewall replaces: bind a service to a Unix socket or to a loopback address when it only serves the local machine, not to `0.0.0.0`. A port may count as "open" from the firewall's point of view even when nothing listens on it, and a service bound to localhost can still be reached by some attacks, which is why the binding matters as well as the rule.

### nftables in one screen

nftables organises rules into **tables**, which hold **chains**, which hold **rules**. A chain attached to a hook, such as `input`, sees the packets for that stage, and its **policy** is what happens to a packet that no rule matched. The usual workstation shape is a chain whose policy is `drop`, with a few explicit exceptions. This is the file used for the tests, written in the same style as the wiki's examples:

```
flush ruleset
table inet filter {
  chain input {
    type filter hook input priority filter; policy drop;
    ct state invalid drop
    ct state { established, related } accept
    iif "lo" accept
    tcp dport 22 accept
    ip protocol icmp accept
    counter
  }
  chain forward { type filter hook forward priority filter; policy drop; }
  chain output { type filter hook output priority filter; policy accept; }
}
```

Reading it from the top: `inet` means one table serves IPv4 and IPv6. Packets with a broken connection state are dropped. Packets that belong to a connection the machine already accepted, or related traffic such as an ICMP error, are accepted. Loopback is accepted. Port 22 is accepted. ICMP is accepted. A final `counter` with no verdict counts what reached the end and is therefore about to be dropped by the policy. Forwarding is off, since this is not a router.

### What the namespace test showed

Nothing here touched the real network stack of the test machine. Two network namespaces were joined with a virtual cable, one running the firewall and a small server on ports 22 and 8080, the other acting as a client.

- `nft -c -f file` checked the syntax and changed nothing: exit status 0 for the good file. A deliberate typo (`dprot` for `dport`) was reported with the line and column, `Error: syntax error, unexpected string`, and a caret under the word.
- With the ruleset loaded, the client reached port 22 and **timed out** on port 8080. The last `counter` read `packets 2 bytes 120`, consistent with two 60-byte SYN packets, the client's first attempt and its retry, counted just before the policy dropped them. A timeout, not a refusal, is how a dropped port looks from outside, and it is a good way to tell a firewall from a closed port.
- After `nft flush ruleset`, both ports connected.
- Loading a file that begins with `flush ruleset` and then contains a typo changed nothing: the old rules were still there afterwards (two `policy drop` lines remained). That matches the wiki's section on atomic reloading: the whole file is applied or none of it.
- Deleting only the `established, related` line produced an unexpected result at first. A client could still connect **in** to port 22, because the explicit port rule accepts every packet to that port, including the client's replies. What failed was the other direction: when the firewalled machine opened a connection **out** to a server, the reply packets came back in, matched no rule, and the connection timed out. With the line restored the outbound connection worked.

That last result is worth remembering. A missing stateful rule does not always break the thing you test first. It breaks everything the machine starts itself: package downloads, DNS answers, updates. If your new firewall makes the network "half work", look there first.

### Staying reachable, and the simpler front end

Apply a new ruleset in a way that you can undo. On a remote machine the classic precaution is to schedule a flush a few minutes ahead before you load the file, and cancel it once you have confirmed you can still log in. On a local one, use `nft -c` first, as above, and keep a console open.

The wiki also covers UFW, the Uncomplicated Firewall, which wraps this work in short commands. Its basic example is `ufw default deny`, then allow rules, `ufw limit ssh` to rate-limit SSH, and a one-off `ufw enable`, with `ufw status` to check. The wiki says it can use iptables or nftables as its back end, and warns not to enable `iptables.service` while UFW manages the rules. UFW was not installed on the test machine, so none of it was run. Choose one front end, since two tools editing the same tables is how people lose track of their rules.

## SSH: keys instead of passwords

If the machine runs an SSH server, it is the most attacked service you have. The wiki's advice, in order of effect: use public keys and turn off passwords, refuse root logins, limit who can log in at all, and let a tool slow down guessers.

The configuration lives in `/etc/ssh/sshd_config` or in drop-in files under `/etc/ssh/sshd_config.d/`. The wiki's rule is to test the file before you restart the service, with `sshd -t`, and it adds that a valid configuration produces no output.

The key-only drop-in from the wiki is two lines, `PasswordAuthentication no` and `AuthenticationMethods publickey`, with a warning in capitals that every account which needs access must already have a working key in its `authorized_keys`. The wiki also shows `PermitRootLogin no`, and lists the milder `prohibit-password` and `forced-commands-only` for cases such as automated backups. `AllowUsers` and `AllowGroups` restrict who may log in at all. For guessing, the wiki points to rate limiting in the firewall, to fail2ban or sshguard, and notes that since OpenSSH 9.8 a basic penalty for repeated failures (`PerSourcePenalties`) is built in.

### What sshd reported

With the tools installed from Debian, an ed25519 key pair was generated with `ssh-keygen -t ed25519`. The private key file had mode `600` and the public one `644`, and `ssh-keygen -lf` printed a `SHA256:` fingerprint with `(ED25519)`. Then `sshd -T`, which prints the effective configuration, was run twice. On an empty file, this build's compiled-in defaults were: `permitrootlogin without-password` (the older spelling of `prohibit-password`), `passwordauthentication yes` and `maxauthtries 6`. With a four-line hardened file they became `permitrootlogin no`, `passwordauthentication no`, `maxauthtries 3` and `pubkeyauthentication yes`. A file with a misspelt directive (`PermitRootLogn`) was refused with `Bad configuration option`, and the exit status was 255.

Two practical findings. First, `sshd -T` answers the question "what will this server really do?", whatever the files say, and the output belongs in your notes. Second, the first run failed with `Missing privilege separation directory: /run/sshd`. On a real system the service creates it, so a bare `sshd -t` as a user may complain about something unrelated to your file. Read the message before you change the configuration.

These defaults describe that Debian-based build, not Arch's package. Check your own with `sshd -T`.

### Keep the way back open

The usual lockout is simple: you disable passwords before your key works. Do it in this order: generate a key, copy the public half into `~/.ssh/authorized_keys` on the server, log in with it **from a second terminal while the first stays open**, only then change the server. The wiki's troubleshooting checklist matches the usual causes of a refused key: permissions on `~/.ssh` (`700`) and its files (`600`) and a home directory that others can write, a missing line in `authorized_keys`, an `AllowUsers` line that excludes you, and an account that has no password set. Also, `sshd.socket` was removed from the package at 8.0p1-3 because of denial-of-service issues, so on a current Arch the service to enable is `sshd.service`.

## sudo instead of a root shell

The wiki's argument for sudo over `su` is least privilege made concrete: sudo logs which ordinary user ran which command, you do not hand out the root password, a full root terminal is not created for a single command, and individual programs can be enabled per user. With sudo working, the wiki suggests locking the root password with `passwd --lock root`.

The configuration rule is one sentence: edit sudoers with `visudo`, because a syntax error makes sudo unusable. Your own rules belong in drop-in files in `/etc/sudoers.d/`, named with two leading digits, such as `10-archie`. The wiki lists the details: files are read in lexicographic order, names containing `.` or `~` are skipped, and the files are as fragile as the main one. A broken file in that directory stops sudo from working at all, and with root locked there may be no way left to fix it. Run `sudo -ll` to print what is currently set.

### What visudo reported

The test used a throwaway directory, not `/etc`:

- A file containing `archie ALL=(ALL:ALL) ALL`, mode `440`, passed `visudo -cf` with `parsed OK` and exit status 0.
- The same line followed by a nonsense line failed with `20-bad:2:13: syntax error`, a caret, and exit status 1.
- The test machine's own `/etc/sudoers` had mode `440` and listed `Defaults use_pty`. The wiki says the file must be owned by root with mode `0440`.

So the drill is to write the file, validate it with `visudo -cf` while you still have a root shell, and only then move it into `/etc/sudoers.d/`. The wiki mentions the same idea for editing a copy. The effect of installing a broken file was not tried.

## Logs you can read afterwards

Hardening that you cannot audit is half a job. On Arch the logs are in the systemd journal, read with `journalctl`. The wiki's most useful filters: `--boot` for the current boot, `--unit` for a service, `--identifier sudo` for everything sudo logged, `--priority err..alert` for serious messages, `--since "20 min ago"` for a window and `--grep` instead of piping into `grep`.

The journal is persistent by default on Arch (`Storage=persistent`, written under `/var/log/journal`), with a size limit of ten percent of the file system, capped at 4 GiB. The wiki shows `SystemMaxUse=50M` in `/etc/systemd/journald.conf` for a smaller cap, and notes that `SystemKeepFree` still applies. A small cap protects the disk and shortens your memory: an attacker's traces may be pushed out by ordinary noise. Choose the number knowing that.

When a machine is dead, you can mount its disk elsewhere and read its journal with `journalctl -D /mnt/var/log/journal -e`. Logs outlive the system that wrote them, and chapter 9 (maintenance and recovery) shows how to mount a disk read-only for exactly this.

The test machine has no journal (`No journal files were found`), so none of these commands were run.

## Practice: close the doors one at a time

Do this in a virtual machine with a snapshot, and keep a console open. Never test a firewall or an SSH change on the only remote session you have.

1. **Look first.** Run `ss -lpntu` as root. For each listening line, write down the program, the address it is bound to and whether you want it reachable from outside.
2. **Write the ruleset.** Copy the example file above into `/etc/nftables.conf`-style form in your home directory first. Add one allow rule for each service you really expose. Run `nft -c -f` on it and read the output.
3. **Load it safely.** Schedule a flush in a few minutes, load the file, check that you can still reach the machine and that updates work, then cancel the flush. If outbound connections time out, check the `established, related` rule.
4. **Count the drops.** Run `nft list ruleset` and read the `counter` line after some traffic. Try a port you did not open from another machine and note the timeout.
5. **Key-only SSH.** Generate an ed25519 key, install it, log in from a second terminal, then add a drop-in under `/etc/ssh/sshd_config.d/` with the two key-only lines and `PermitRootLogin no`. Run `sshd -t`, then `sshd -T | grep -E 'permitrootlogin|passwordauthentication'`, then reload the service and test a new login before closing the old one.
6. **Validate a sudo drop-in.** Write `10-yourname` in your home directory, check it with `visudo -cf`, break it on purpose to see the error, fix it, then install it with mode `0440`. Run `sudo -ll`.
7. **Find your own trace.** Run a harmless `sudo` command, then `journalctl --identifier sudo --since "5 min ago"` and find the line that records it.
8. **Record the state.** Put the ruleset file, the SSH drop-in and the sudoers drop-in in the dotfiles repository from chapter 13, with a README line on how to restore access if a rule goes wrong. Keep keys and secrets out of it.

## In the field: why the order matters in an assessment

Each step above is a question an assessor asks in the same order. What is listening, and on which addresses? What may reach it? How does a person authenticate, and can a stolen password be enough? Who can become root, and is it logged? What would we know afterwards? A weak answer to the first question makes every later one harder to fix. A tester reads `ss` output the way a defender should: as a list of promises. The same habits make an incident easier to handle. A default-drop firewall with counters shows what was tried. A key-only SSH server turns "someone guessed the password" from a likely cause into an unlikely one. The journal, read from a mounted disk as above, gives the timeline. Whether you may scan, log in to or inspect a system depends on who owns it and what you have been authorised to do, so practise on your own machines and labs.

## Key takeaways: first hardening pass

- Least privilege, defence in depth and a plan for failure are the three ideas behind the checklist. Each layer fails in a different way, so a pass is not a guarantee.
- Look at listening sockets with `ss -lpntu`, and bind local services to loopback or a Unix socket, before you write firewall rules.
- A default-drop nftables policy needs `established, related`, loopback and the services you expose. Without the stateful rule, the machine's own outgoing connections time out, though inbound services can still seem fine.
- `nft -c -f` checks a file without applying it, and `nft -f` loads a file atomically: a typo leaves the old rules in place. A dropped port looks like a timeout, a closed port like a refusal.
- For SSH, get a key working first, test it from a second session, then disable passwords. `sshd -t` validates a file and `sshd -T` shows what the server will do.
- Write sudo rules in `/etc/sudoers.d/` drop-ins with two leading digits and validate them with `visudo -cf`. One broken file stops sudo, and a locked root may leave no way back.
- The journal is persistent on Arch, size-limited by default, and readable from a mounted disk with `journalctl -D`. Set the size limit knowing that old entries are the ones lost.

```quiz
After deleting the "ct state { established, related } accept" rule from a default-drop ruleset that still allowed port 22, what was observed in the test?
- [ ] Nothing changed, since the explicit port rule covers all traffic
- [ ] Clients could no longer connect in to port 22
- [x] Inbound connections to port 22 still worked, but an outbound connection from the firewalled machine timed out
> The port rule accepted every packet to port 22, including client replies. The replies to connections the machine started itself matched nothing and were dropped.
```

```quiz
You load an nft file that starts with "flush ruleset" and has a typo on line 3. What is the state of the firewall afterwards?
- [ ] Empty, because the flush ran before the error was found
- [ ] Half loaded: the lines before the typo were applied
- [x] Unchanged, because the file is applied as a whole or not at all
> nft reported the syntax error, and the previous rules were still listed. This is the atomic reload behaviour described on the wiki.
```

```quiz
You want to turn off SSH password logins on a remote server. What is the safest order?
- [ ] Disable passwords, restart sshd, then copy your key over
- [x] Install and test the key from a second session, then disable passwords and check with sshd -T
- [ ] Change the port first, since that makes the key unnecessary
> The warning on the wiki is that every account needing access must already have working key authentication. Keep the first session open until a new login with the key succeeds.
```

```quiz
Why use visudo -cf on a drop-in file before moving it into /etc/sudoers.d/?
- [ ] Because sudo refuses files that were not created by visudo
- [x] Because one file with a syntax error stops sudo from working at all, and you may have no other root access
- [ ] Because visudo encrypts the rules so that users cannot read them
> In the test a file with a bad second line failed with a syntax error and exit status 1, while the good file was parsed OK. The wiki warns that drop-ins are as fragile as the main file.
```

```flashcard
How does a dropped port look from the outside, compared with a closed port?
---
A port dropped by a firewall policy gives no answer, so the client times out. A closed port with nothing listening normally answers with a refusal. In the test, the client saw a timeout on port 8080, and the final counter in the input chain showed the two SYN packets that were dropped.
```

```flashcard
Which command shows what an SSH server will really do, and which one only checks the file?
---
sshd -T prints the effective configuration, such as permitrootlogin and passwordauthentication, whatever the files say. sshd -t only validates the configuration and prints nothing when it is valid. Run both before you restart the service.
```

```explain
You have set a default-drop nftables policy, key-only SSH and a locked root password on a remote server. Name two ways you could lock yourself out and how you would have prepared for each.
---
One way is a firewall rule that drops your own SSH session or the replies for connections the server starts, for example a missing established, related rule. The preparation is checking the file with nft -c, scheduling an automatic flush before loading it and keeping a second session open until you have tested access. A second way is a broken sudoers drop-in or disabled password logins before a key works, which leaves no way to become root or to log in. The preparation is validating every sudoers file with visudo -cf, testing the key from a second session before turning passwords off, and keeping a console or recovery route to the machine. In both cases the defence is a tested way back before the change is permanent.
```

```resources
- title: Security, ArchWiki
  url: https://wiki.archlinux.org/title/Security
  source: archwiki
  kind: reference
  why: The checklist page behind this chapter: concepts, passwords, restricting root, kernel hardening, sandboxing, firewalls and open ports, physical security and packages. Long and opinionated, so treat each heading as a topic to study, not a to-do list.
  checked: 2026-12-20
- title: nftables, ArchWiki
  url: https://wiki.archlinux.org/title/Nftables
  source: archwiki
  kind: reference
  why: Tables, chains, rules and sets, atomic reloading, and ready examples for a workstation and a server, plus rate limiting, logging and monitoring. Start with the workstation example and compare it with the ruleset in this chapter.
  checked: 2026-12-20
- title: OpenSSH, ArchWiki
  url: https://wiki.archlinux.org/title/OpenSSH
  source: archwiki
  kind: reference
  why: Server configuration with sshd -t, forcing public key authentication, limiting root login and who may connect, brute force protection, tunnels and a troubleshooting checklist. Read the protection section before you open port 22 to the internet.
  checked: 2026-12-20
- title: sudo, ArchWiki
  url: https://wiki.archlinux.org/title/Sudo
  source: archwiki
  kind: reference
  why: Using visudo, drop-in files in /etc/sudoers.d, example rules, file permissions, disabling root login and hardening examples. The warnings about syntax errors and lockouts are the part to read twice.
  checked: 2026-12-20
- title: sshd_config(5), Arch manual pages
  url: https://man.archlinux.org/man/sshd_config.5
  source: manpage
  kind: reference
  why: Every server directive with its default and accepted values, including PermitRootLogin, PasswordAuthentication, AuthenticationMethods, AllowUsers and MaxAuthTries. Use it to confirm what a line does before you put it in a file.
  checked: 2026-12-20
- title: Principle of least privilege, Wikipedia
  url: https://en.wikipedia.org/wiki/Principle_of_least_privilege
  source: wikipedia
  kind: detour
  why: Optional. The general security principle behind the chapter, the same article the ArchWiki Security page links to for it. Read it to see the idea stated without any Linux specifics, then reread the sudo section.
  checked: 2026-12-20
```
