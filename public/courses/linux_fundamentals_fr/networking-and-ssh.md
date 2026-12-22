# Joindre d'autres machines : réseau et accès à distance

> Objectifs : lire les adresses, les routes et les ports en écoute d'une machine avec `ip` et `ss`, expliquer ce que fait le DNS et où un système Linux trouve ses serveurs de noms, mettre en place SSH par clé, et dire ce que fait un pare-feu.

Le cours Computer networking d'Optimal explique en profondeur les adresses, le routage et TCP. Ce chapitre est le côté Linux : les commandes qui servent à regarder votre propre machine et à en joindre une autre.

## Adresses, routes et la commande `ip`

`ip` est l'outil de configuration réseau des systèmes Linux actuels. Son manuel le décrit comme un moyen de « show / manipulate routing, network devices, interfaces and tunnels » (afficher et manipuler le routage, les périphériques réseau, les interfaces et les tunnels). On lui donne un **objet** et une action ; les objets courants sont `address` (les adresses IP d'un périphérique), `link` (le périphérique lui-même) et `route` (une entrée de la table de routage). Les noms d'objets peuvent être abrégés, donc `ip a` signifie `ip address`. L'option `-br` affiche un tableau compact, et `-4` ou `-6` restreint la sortie à IPv4 ou IPv6.

```text
$ ip -4 -br a
lo        UNKNOWN   127.0.0.1/8
eth0      UP        192.0.2.2/24
$ ip route
default via 192.0.2.1 dev eth0
192.0.2.0/24 dev eth0 proto kernel scope link src 192.0.2.2
```

Lisez-le ainsi : le périphérique `eth0` est actif et a l'adresse `192.0.2.2` avec la longueur de préfixe `/24` (les 24 premiers bits désignent le réseau). `lo` est le périphérique de **bouclage** (*loopback*) avec `127.0.0.1`, qui ne joint que la machine elle-même. La première route est la **route par défaut** : le trafic pour toute adresse non couverte par une route plus précise passe par la **passerelle** `192.0.2.1`. Les adresses de ce chapitre viennent des plages réservées à la documentation, elles n'appartiennent donc à personne ; les vôtres seront différentes.

## Le DNS : des noms aux adresses

Les humains utilisent des noms ; les paquets utilisent des adresses. Le **Domain Name System** traduit les uns en les autres. C'est un service de noms hiérarchique et distribué : l'autorité sur chaque domaine est déléguée à des serveurs de noms au lieu d'être gardée dans une base de données centrale unique. Un **résolveur** est le côté client qui envoie les requêtes et assemble la réponse, et un **serveur de noms faisant autorité** ne répond qu'à partir des données que le propriétaire de son domaine a définies. Les types d'enregistrements courants sont `A` (un nom vers une adresse IPv4), `AAAA` (vers une adresse IPv6), `MX` (un serveur de messagerie) et `CNAME` (un alias vers un autre nom). Le DNS utilise le port 53, en UDP comme en TCP.

Sous Linux, le résolveur lit `/etc/resolv.conf`. Ses lignes `nameserver` donnent les adresses des serveurs à interroger, jusqu'à trois, essayés dans l'ordre listé si une requête expire ; `search` liste des domaines à essayer pour les noms courts, et `options` règle le résolveur (par exemple `timeout:2`). D'autres logiciels de votre système peuvent générer ce fichier, vérifiez donc comment le vôtre est géré avant de le modifier à la main. `getent hosts NOM` interroge le système comme le font les programmes ordinaires :

```text
$ cat /etc/resolv.conf
nameserver 203.0.113.53
nameserver 10.255.255.53
options timeout:2 attempts:3
$ getent hosts localhost
127.0.0.1       localhost
```

## Les ports en écoute avec `ss`

Un serveur attend des connexions sur un **port**. `ss` (« another utility to investigate sockets », un autre utilitaire pour examiner les sockets) les liste. Quatre options couvrent la plupart des usages : `-l` ne montre que les sockets en écoute (elles sont omises par défaut), `-t` TCP, `-u` UDP, `-n` affiche des nombres au lieu de résoudre les noms, et `-p` montre les processus qui utilisent les sockets.

```text
$ ss -tulnp
Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
tcp   LISTEN 0      128          0.0.0.0:2024       0.0.0.0:*
tcp   LISTEN 0      1          127.0.0.1:8765       0.0.0.0:*    users:(("python3",pid=802,fd=3))
```

L'**adresse locale** dit qui peut se connecter. `127.0.0.1:8765` n'accepte que des connexions venant de cette machine, alors que `0.0.0.0:2024` en accepte sur toutes les adresses IPv4 de la machine. Voir un service lié à `0.0.0.0` alors qu'il n'a besoin que d'un accès local est un constat fréquent dans les revues de sécurité. Voir la colonne du processus pour les sockets d'autres utilisateurs peut demander `sudo`.

## SSH : un accès à distance en lequel on peut avoir confiance

SSH vous donne un shell sur une autre machine par une connexion chiffrée. Tatu Ylönen l'a conçu en 1995 à l'Université de technologie d'Helsinki après une attaque par capture de mots de passe sur le réseau de son université, pour remplacer des outils comme telnet et rlogin qui envoyaient les données en clair. Il utilise par défaut le port TCP 22 ; on le change avec `ssh -p PORT`. OpenSSH, la version que vous utilisez sous Linux, est né en 1999 comme un fork libre de la dernière version open source de l'original.

```text
$ ssh ana@192.0.2.10
```

**Le serveur prouve qui il est.** À la première connexion, `ssh` affiche l'empreinte de la clé publique du serveur et demande s'il faut lui faire confiance. Si vous acceptez, la clé est enregistrée dans `~/.ssh/known_hosts`. Si la clé du serveur change plus tard, `ssh` vous avertit bruyamment et désactive l'authentification par mot de passe, car ce changement peut signifier un serveur usurpé ou une attaque de l'homme du milieu (il peut aussi signifier que le serveur a été réinstallé). Ne vous contentez pas de supprimer la ligne : cherchez pourquoi elle a changé.

**Vous prouvez qui vous êtes.** `ssh` essaie plusieurs méthodes dans un ordre fixé, et l'authentification par clé publique passe avant les mots de passe. Une **paire de clés** est composée de deux fichiers : une clé privée que vous gardez secrète, et une clé publique que vous pouvez partager. `ssh-keygen` les crée ; le type par défaut est Ed25519, écrit dans `~/.ssh/id_ed25519` (privée) et `~/.ssh/id_ed25519.pub` (publique). Une **phrase secrète** chiffre le fichier de la clé privée, et le manuel note qu'une phrase secrète perdue ne peut pas être récupérée, et que personne d'autre que vous ne doit pouvoir lire le fichier. Sur le serveur, les clés publiques autorisées à se connecter sous un utilisateur sont listées dans le `~/.ssh/authorized_keys` de cet utilisateur, une par ligne.

## Durcir le côté serveur

Le serveur SSH lit `/etc/ssh/sshd_config`. Quelques réglages comptent, avec les valeurs par défaut indiquées dans son manuel : `PasswordAuthentication` vaut `yes`, `PubkeyAuthentication` vaut `yes`, `PermitEmptyPasswords` vaut `no`, et `PermitRootLogin` vaut `prohibit-password` (root ne peut pas se connecter avec un mot de passe, mais le peut avec une clé ; `no` bloque complètement root). Une fois la connexion par clé fonctionnelle, beaucoup d'administrateurs mettent `PasswordAuthentication no`, pour que deviner des mots de passe contre le serveur ne puisse plus réussir. Avant de redémarrer le serveur avec un changement, gardez votre session actuelle ouverte et testez une seconde connexion dans un autre terminal, pour qu'une erreur ne puisse pas vous enfermer dehors.

## Les pare-feu

Un **pare-feu** surveille et contrôle le trafic réseau entrant et sortant selon des règles configurables. Une règle correspond à des attributs comme les adresses source et destination, le port et le protocole, et son action est d'autoriser, de refuser ou de rejeter le trafic. Un **pare-feu réseau** se place entre des réseaux ; un **pare-feu local** (*host-based*) tourne sur la machine elle-même. Sous Linux, c'est le noyau qui filtre, et des outils comme `nft` (nftables) ou `iptables` définissent les règles. Un bon principe, issu du moindre privilège, est de n'autoriser que ce dont on a besoin. Écrire des règles sur une machine distante peut vous enfermer dehors, ce cours ne le fait donc pas ici ; le cours Arch Linux couvre un premier pare-feu dans une machine virtuelle.

## Pratique : se regarder soi-même, fabriquer une clé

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

La phrase secrète vide (`-N ""`) ne vaut que pour cette clé de laboratoire jetable. Donnez une phrase secrète à une vraie clé. Remarquez les permissions : la clé privée est en `600`, lisible par vous seul. Supprimez la clé de démonstration quand vous avez fini.

## Sur le terrain : connaître sa surface d'attaque

Chaque port en écoute est une porte, et la première question d'une revue de sécurité est de savoir quelles portes existent. Listez les vôtres avec `ss -tulnp` et, pour chaque ligne, demandez-vous : quel est ce programme, sur quelle adresse écoute-t-il, et en ai-je besoin ? Comparez ensuite `127.0.0.1` et `0.0.0.0`. Ajoutez le résultat, ainsi que votre route par défaut et vos serveurs DNS, à votre `machine-card.txt`. Ne faites cela que sur votre propre machine ou machine virtuelle : scanner les machines d'autrui sans autorisation écrite n'est pas de la pratique, c'est une attaque. Un jeu d'entraînement comme OverTheWire Bandit (chapitre 4) est la façon légale d'utiliser SSH sur un serveur qui n'est pas le vôtre.

## À retenir : réseau et SSH

- `ip -br a` montre les adresses, `ip route` la table de routage, et la route par défaut pointe vers la passerelle.
- Le DNS associe des noms à des adresses (A, AAAA, MX, CNAME) sur le port 53 ; Linux lit ses serveurs dans `/etc/resolv.conf`.
- `ss -tulnp` liste les sockets TCP et UDP en écoute avec leurs processus ; `127.0.0.1` signifie local seulement, `0.0.0.0` toutes les adresses IPv4.
- SSH vérifie la clé du serveur d'après `~/.ssh/known_hosts` ; une clé qui a changé est un avertissement à examiner.
- Paires de clés : gardez la clé privée privée (mode 600), partagez le fichier `.pub`, et inscrivez-le dans `authorized_keys` du serveur.
- `sshd_config` contrôle le serveur ; gardez une session ouverte pendant que vous testez des changements.
- Un pare-feu autorise ou bloque le trafic selon des règles ; n'ouvrez que ce qu'il faut.

```quiz
`ss -tuln` montre un service qui écoute sur 127.0.0.1:8765. Qui peut s'y connecter ?
- [ ] N'importe quelle machine du réseau
- [x] Seulement les programmes de cette machine
- [ ] Seulement l'administrateur d'une autre machine
> 127.0.0.1 est l'adresse de bouclage, qui ne joint que la machine elle-même. Un service sur 0.0.0.0 écoute sur toutes les adresses IPv4.
```

```quiz
ssh avertit que la clé d'hôte d'un serveur a changé. Quelle est la bonne réaction ?
- [ ] Supprimer la ligne de known_hosts et se reconnecter aussitôt
- [x] Chercher pourquoi : cela peut signifier un serveur réinstallé, mais aussi un serveur usurpé ou une attaque de l'homme du milieu
- [ ] L'ignorer, car le mot de passe fonctionne toujours
> ssh désactive l'authentification par mot de passe quand une clé change, pour se protéger de l'usurpation ; vérifiez auprès de l'administrateur du serveur avant de lui faire confiance.
```

```quiz
Quel fichier du serveur liste les clés publiques autorisées à se connecter sous un utilisateur ?
- [ ] ~/.ssh/known_hosts
- [x] ~/.ssh/authorized_keys
- [ ] ~/.ssh/id_ed25519
> authorized_keys sur le serveur contient une clé publique autorisée par ligne. known_hosts (côté client) conserve les clés des serveurs, et id_ed25519 est la clé privée du client.
```

```quiz
Quelle ligne de /etc/resolv.conf nomme un serveur à interroger pour le DNS ?
- [ ] `search`
- [x] `nameserver`
- [ ] `options`
> `nameserver` donne l'adresse d'un serveur de noms, jusqu'à trois, essayés dans l'ordre. `search` liste des domaines pour les noms courts et `options` règle le résolveur.
```

```flashcard
Que font correspondre les types d'enregistrements DNS A, AAAA, MX et CNAME ?
---
A associe un nom à une adresse IPv4, AAAA à une adresse IPv6, MX à un serveur de messagerie, et CNAME fait d'un nom un alias d'un autre nom.
```

```flashcard
Que signifient les options de `ss -tulnp` ?
---
`-t` TCP, `-u` UDP, `-l` sockets en écoute seulement, `-n` ports et adresses en numérique, `-p` le processus qui utilise chaque socket.
```

```explain
Avec vos propres mots : pourquoi la connexion SSH par clé est-elle plus sûre que par mot de passe, et que devez-vous protéger ?
---
Une paire de clés permet au serveur de vérifier que je détiens une clé privée sans envoyer de secret sur le réseau, alors qu'un mot de passe peut être deviné ou réutilisé. Ce que je dois protéger, c'est le fichier de la clé privée : moi seul dois pouvoir le lire (mode 600), idéalement protégé par une phrase secrète. La clé publique peut être partagée librement. Une fois que les clés fonctionnent, désactiver l'authentification par mot de passe sur le serveur supprime la devinette de mots de passe comme attaque.
```

```resources
- title: ip(8), show and manipulate routing, devices and tunnels
  url: https://man7.org/linux/man-pages/man8/ip.8.html
  source: manpage
  kind: reference
  why: La liste des objets (address, link, route, neighbour...), la règle d'abréviation et les options -br, -4 et -6. (En anglais.)
  checked: 2026-12-15
- title: ss(8), investigate sockets
  url: https://man7.org/linux/man-pages/man8/ss.8.html
  source: manpage
  kind: reference
  why: Ce que font -l, -t, -u, -n et -p, et ce que montre la sortie par défaut (les connexions qui ne sont pas en écoute). (En anglais.)
  checked: 2026-12-15
- title: ssh(1), OpenSSH remote login client
  url: https://man7.org/linux/man-pages/man1/ssh.1.html
  source: manpage
  kind: reference
  why: Comment le client vérifie un serveur grâce à known_hosts, l'ordre des méthodes d'authentification et les fichiers d'identité par défaut. (En anglais.)
  checked: 2026-12-15
- title: sshd_config(5), OpenSSH server configuration
  url: https://man7.org/linux/man-pages/man5/sshd_config.5.html
  source: manpage
  kind: reference
  why: Les réglages de ce chapitre avec leurs valeurs par défaut ; lisez-la avant de modifier un serveur. (En anglais.)
  checked: 2026-12-15
- title: ssh-keygen(1), authentication key utility
  url: https://man7.org/linux/man-pages/man1/ssh-keygen.1.html
  source: manpage
  kind: reference
  why: Les types de clés, les noms de fichiers par défaut, les phrases secrètes et l'option -l pour l'empreinte. (En anglais.)
  checked: 2026-12-15
- title: Firewall (computing)
  url: https://en.wikipedia.org/wiki/Firewall_(computing)
  source: wikipedia
  kind: tutorial
  why: Ce qu'est un pare-feu, comment les règles correspondent au trafic, et pare-feu réseau contre pare-feu local. (En anglais.)
  checked: 2026-12-15
- title: Secure Shell
  url: https://en.wikipedia.org/wiki/Secure_Shell
  source: wikipedia
  kind: detour
  why: Comment SSH est né en 1995 après une attaque par capture de mots de passe, ce qu'il a remplacé, et pourquoi il utilise le port 22, entre telnet et FTP. (En anglais.)
  checked: 2026-12-15
```
