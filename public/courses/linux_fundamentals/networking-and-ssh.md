# Reaching other machines: networking and remote access

> Objectives: read a machine's addresses, routes and listening ports with `ip` and `ss`, explain what DNS does and where a Linux system finds its name servers, set up key-based SSH, and say what a firewall does.

The Computer networking course in Optimal explains addresses, routing and TCP in depth. This chapter is the Linux side: the commands you use to look at your own machine and reach another one.

## Addresses, routes and the `ip` command

`ip` is the tool for network configuration on current Linux systems. Its manual describes it as a way to "show / manipulate routing, network devices, interfaces and tunnels". You give it an **object** and an action; the common objects are `address` (the IP addresses on a device), `link` (the device itself) and `route` (a routing table entry). Object names can be abbreviated, so `ip a` means `ip address`. The `-br` option prints a compact table, and `-4` or `-6` restricts the output to IPv4 or IPv6.

```text
$ ip -4 -br a
lo        UNKNOWN   127.0.0.1/8
eth0      UP        192.0.2.2/24
$ ip route
default via 192.0.2.1 dev eth0
192.0.2.0/24 dev eth0 proto kernel scope link src 192.0.2.2
```

Read it like this: the device `eth0` is up and has the address `192.0.2.2` with the prefix length `/24` (the first 24 bits name the network). `lo` is the **loopback** device with `127.0.0.1`, which reaches only the machine itself. The first route is the **default route**: traffic for any address not covered by a more specific route goes through the **gateway** `192.0.2.1`. The addresses in this chapter come from the ranges reserved for documentation, so they belong to nobody; yours will differ.

## DNS: from names to addresses

People use names; packets use addresses. The **Domain Name System** translates one into the other. It is a hierarchical and distributed name service: authority for each domain is delegated to name servers instead of being kept in one central database. A **resolver** is the client side that sends the queries and assembles the answer, and an **authoritative name server** answers only from the data its domain's owner set. The common record types are `A` (a name to an IPv4 address), `AAAA` (to an IPv6 address), `MX` (a mail exchanger) and `CNAME` (an alias to another name). DNS uses port 53, over both UDP and TCP.

On Linux, the resolver reads `/etc/resolv.conf`. Its `nameserver` lines give the addresses of the servers to ask, up to three, tried in the order listed if a query times out; `search` lists domains to try for short names, and `options` tunes the resolver (for example `timeout:2`). Other software on your system may generate this file, so check how yours is managed before editing it by hand. `getent hosts NAME` asks the system the way ordinary programs do:

```text
$ cat /etc/resolv.conf
nameserver 203.0.113.53
nameserver 10.255.255.53
options timeout:2 attempts:3
$ getent hosts localhost
127.0.0.1       localhost
```

## Listening ports with `ss`

A server waits for connections on a **port**. `ss` ("another utility to investigate sockets") lists them. Four options cover most uses: `-l` shows only listening sockets (they are omitted by default), `-t` TCP, `-u` UDP, `-n` prints numbers instead of resolving names, and `-p` shows the processes that use the sockets.

```text
$ ss -tulnp
Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
tcp   LISTEN 0      128          0.0.0.0:2024       0.0.0.0:*
tcp   LISTEN 0      1          127.0.0.1:8765       0.0.0.0:*    users:(("python3",pid=802,fd=3))
```

The **Local Address** tells who can connect. `127.0.0.1:8765` accepts connections only from this machine, while `0.0.0.0:2024` accepts them on every IPv4 address of the machine. Seeing a service bound to `0.0.0.0` when it only needs local access is a common finding in security reviews. Seeing the process column for other users' sockets may need `sudo`.

## SSH: remote access you can trust

SSH gives you a shell on another machine over an encrypted connection. Tatu Ylönen designed it in 1995 at Helsinki University of Technology after a password-sniffing attack on his university's network, to replace tools such as telnet and rlogin that sent data in the clear. It uses TCP port 22 by default; you change it with `ssh -p PORT`. OpenSSH, the version you use on Linux, started in 1999 as a free fork of the last open-source release of the original.

```text
$ ssh ana@192.0.2.10
```

**The server proves who it is.** On the first connection, `ssh` shows a fingerprint of the server's public key and asks whether to trust it. If you accept, the key is stored in `~/.ssh/known_hosts`. If the server's key later changes, `ssh` warns you loudly and turns off password authentication, because the change can mean a spoofed server or a man-in-the-middle attack (it can also mean the server was reinstalled). Do not just edit the line away: find out why it changed.

**You prove who you are.** `ssh` tries several methods in a set order, and public key authentication comes before passwords. A **key pair** is two files: a private key you keep secret, and a public key you can share. `ssh-keygen` makes them; the default type is Ed25519, written to `~/.ssh/id_ed25519` (private) and `~/.ssh/id_ed25519.pub` (public). A **passphrase** encrypts the private key file, and the manual notes that a lost passphrase cannot be recovered, and that nobody but you should be able to read the file. On the server, the public keys that may log in as a user are listed in that user's `~/.ssh/authorized_keys`, one per line.

## Hardening the server side

The SSH server reads `/etc/ssh/sshd_config`. A few settings matter, with the defaults stated in its manual: `PasswordAuthentication` is `yes`, `PubkeyAuthentication` is `yes`, `PermitEmptyPasswords` is `no`, and `PermitRootLogin` is `prohibit-password` (root may not log in with a password, but may with a key; `no` blocks root completely). Once key login works, many administrators set `PasswordAuthentication no`, so that guessing passwords against the server cannot succeed. Before you restart the server with a change, keep your current session open and test a second login in another terminal, so a mistake cannot lock you out.

## Firewalls

A **firewall** monitors and controls incoming and outgoing network traffic based on configurable rules. A rule matches attributes such as the source and destination address, the port and the protocol, and its action is to allow, deny or drop the traffic. A **network firewall** sits between networks; a **host-based firewall** runs on the machine itself. On Linux, the kernel does the filtering and tools such as `nft` (nftables) or `iptables` define the rules. A sound principle, from least privilege, is to allow only what you need. Writing rules on a remote machine can lock you out, so this course does not do it here; the Arch Linux course covers a first firewall inside a virtual machine.

## Practice: look at yourself, make a key

```text
$ ip -br a
$ ip route
$ ss -tulnp
$ ssh-keygen -t ed25519 -f ~/lab/demo_key -N ""
$ ls ~/lab/demo_key*
/home/you/lab/demo_key  /home/you/lab/demo_key.pub
$ stat -c '%a %n' ~/lab/demo_key ~/lab/demo_key.pub
600 /home/you/lab/demo_key
644 /home/you/lab/demo_key.pub
$ ssh-keygen -l -f ~/lab/demo_key.pub
256 SHA256:... you@host (ED25519)
```

The empty passphrase (`-N ""`) is for this throw-away lab key only. Give a real key a passphrase. Notice the permissions: the private key is `600`, readable only by you. Delete the demo key when you are done.

## In the field: know your attack surface

Every listening port is a door, and the first question in a security review is which doors exist. List yours with `ss -tulnp` and, for each line, ask: which program is it, which address does it listen on, and do I need it? Then compare `127.0.0.1` with `0.0.0.0`. Add the result, and your default route and DNS servers, to your `machine-card.txt`. Do this only on your own machine or virtual machine: scanning other people's machines without written permission is not practice, it is an attack. A wargame such as OverTheWire Bandit (chapter 4) is the legal way to use SSH on a server that is not yours.

## Key takeaways: networking and SSH

- `ip -br a` shows addresses, `ip route` the routing table, and the default route points to the gateway.
- DNS maps names to addresses (A, AAAA, MX, CNAME) on port 53; Linux reads its servers from `/etc/resolv.conf`.
- `ss -tulnp` lists listening TCP and UDP sockets with processes; `127.0.0.1` means local only, `0.0.0.0` every IPv4 address.
- SSH checks the server's key against `~/.ssh/known_hosts`; a changed key is a warning to investigate.
- Key pairs: keep the private key private (mode 600), share the `.pub` file, and list it in the server's `authorized_keys`.
- `sshd_config` controls the server; keep a session open while you test changes.
- A firewall allows or blocks traffic by rules; open only what you need.

```quiz
`ss -tuln` shows a service listening on 127.0.0.1:8765. Who can connect to it?
- [ ] Any machine on the network
- [x] Only programs on this machine
- [ ] Only the administrator of another machine
> 127.0.0.1 is the loopback address, which reaches only the machine itself. A service on 0.0.0.0 listens on all IPv4 addresses.
```

```quiz
ssh warns that the host key of a server has changed. What is the right reaction?
- [ ] Delete the known_hosts line and reconnect immediately
- [x] Find out why: it can mean a reinstalled server, but also a spoofed server or a man-in-the-middle attack
- [ ] Ignore it, because the password still works
> ssh disables password authentication when a key changes, to protect against spoofing; verify with the server's administrator before trusting it.
```

```quiz
Which file on the server lists the public keys allowed to log in as a user?
- [ ] ~/.ssh/known_hosts
- [x] ~/.ssh/authorized_keys
- [ ] ~/.ssh/id_ed25519
> authorized_keys on the server holds one allowed public key per line. known_hosts (on the client) stores server keys, and id_ed25519 is the client's private key.
```

```quiz
Which line of /etc/resolv.conf names a server to query for DNS?
- [ ] `search`
- [x] `nameserver`
- [ ] `options`
> `nameserver` gives the address of a name server, up to three, tried in order. `search` lists domains for short names and `options` tunes the resolver.
```

```flashcard
What do the DNS record types A, AAAA, MX and CNAME map?
---
A maps a name to an IPv4 address, AAAA to an IPv6 address, MX to a mail exchanger, and CNAME makes a name an alias of another name.
```

```flashcard
What do the options of `ss -tulnp` mean?
---
`-t` TCP, `-u` UDP, `-l` listening sockets only, `-n` numeric ports and addresses, `-p` the process that uses each socket.
```

```explain
In your own words: why is key-based SSH login safer than password login, and what must you protect?
---
A key pair lets the server check that I hold a private key without sending a secret over the network, and a password can be guessed or reused. What I must protect is the private key file: only I should be able to read it (mode 600), ideally protected by a passphrase. The public key can be shared freely. Once keys work, turning off password authentication on the server removes password guessing as an attack.
```

```resources
- title: ip(8), show and manipulate routing, devices and tunnels
  url: https://man7.org/linux/man-pages/man8/ip.8.html
  source: manpage
  kind: reference
  why: The list of objects (address, link, route, neighbour...), the abbreviation rule and the -br, -4 and -6 options.
  checked: 2026-12-15
- title: ss(8), investigate sockets
  url: https://man7.org/linux/man-pages/man8/ss.8.html
  source: manpage
  kind: reference
  why: What -l, -t, -u, -n and -p do, and what the default output (non-listening connections) shows.
  checked: 2026-12-15
- title: ssh(1), OpenSSH remote login client
  url: https://man7.org/linux/man-pages/man1/ssh.1.html
  source: manpage
  kind: reference
  why: How the client verifies a server through known_hosts, the order of authentication methods and the default identity files.
  checked: 2026-12-15
- title: sshd_config(5), OpenSSH server configuration
  url: https://man7.org/linux/man-pages/man5/sshd_config.5.html
  source: manpage
  kind: reference
  why: The settings in this chapter with their defaults; read it before changing a server.
  checked: 2026-12-15
- title: ssh-keygen(1), authentication key utility
  url: https://man7.org/linux/man-pages/man1/ssh-keygen.1.html
  source: manpage
  kind: reference
  why: Key types, default file names, passphrases and the -l fingerprint option.
  checked: 2026-12-15
- title: Firewall (computing)
  url: https://en.wikipedia.org/wiki/Firewall_(computing)
  source: wikipedia
  kind: tutorial
  why: What a firewall is, how rules match traffic, and network versus host-based firewalls.
  checked: 2026-12-15
- title: Secure Shell
  url: https://en.wikipedia.org/wiki/Secure_Shell
  source: wikipedia
  kind: detour
  why: How SSH began in 1995 after a password-sniffing attack, what it replaced, and why it uses port 22, between telnet and FTP.
  checked: 2026-12-15
```
