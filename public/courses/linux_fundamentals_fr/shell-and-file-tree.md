# Le shell et l'arborescence

> Objectifs : lire une ligne de commande, se déplacer dans l'arborescence avec des chemins, et nommer le rôle des principaux répertoires de premier niveau.

## Terminal, shell, commande

Le **terminal** est la fenêtre. Le **shell** est le programme qui s'y exécute : il lit la ligne que vous tapez, lance les programmes que vous nommez et affiche leur sortie. Bash est le shell le plus répandu ; Zsh et Fish en sont d'autres. L'invite se termine par `$` pour un utilisateur ordinaire et, par convention, par `#` pour l'administrateur (root).

Une ligne de commande comporte jusqu'à trois parties :

```text
$ ls -l /etc
  |  |   |
  |  |   +-- argument : sur quoi agir
  |  +------ option : comment agir (-l est une option courte ; beaucoup ont aussi une forme longue, comme -a et --all)
  +--------- commande : le programme à lancer
```

La plupart des programmes GNU acceptent `--help` (afficher un message d'utilisation) et `--version`. Un `--` isolé signifie « les options s'arrêtent ici », ce qui permet à un fichier dont le nom commence par un tiret d'être tout de même un argument. Linux distingue les majuscules des minuscules : `Notes.txt` et `notes.txt` sont deux fichiers différents.

## Un seul arbre, qui part de la racine

Linux n'a pas de lettres de lecteur. Tout vit dans **un seul arbre** qui part de `/`, le **répertoire racine**. Un autre disque ou une autre partition entre dans l'arbre lorsqu'il est **monté** sur un répertoire, appelé **point de montage**.

Un chemin désigne un endroit de l'arbre :

- un **chemin absolu** commence par `/` et fonctionne de n'importe où : `/etc/hostname` ;
- un **chemin relatif** part du **répertoire courant** : `docs/notes.txt` ;
- `.` est le répertoire courant, `..` son parent, et `~` votre répertoire personnel.

Trois commandes vous font circuler : `pwd` affiche le répertoire courant, `cd` le change (`cd -` revient au précédent), et `ls` liste un répertoire. `ls -a` montre aussi les entrées **cachées**, qui sont simplement des noms commençant par un point.

## Ce qui se trouve où

Le **Filesystem Hierarchy Standard** (FHS), version 3.0 de mars 2015, publié par la Linux Foundation, décrit l'organisation habituelle afin que les logiciels et les utilisateurs puissent prévoir où se trouvent les fichiers. Les distributions le suivent avec de petites variations. La page de manuel Linux `hier(7)` résume les principaux répertoires :

| Répertoire | Rôle |
|---|---|
| `/etc` | fichiers de configuration propres à la machine |
| `/home` | répertoires personnels des utilisateurs |
| `/root` | le répertoire personnel de l'administrateur |
| `/usr` | programmes et données partageables, en lecture seule |
| `/var` | fichiers dont la taille varie, comme les journaux et les files d'attente |
| `/tmp` | fichiers temporaires |
| `/boot` | fichiers nécessaires au chargeur d'amorçage |
| `/dev` | fichiers spéciaux qui représentent des périphériques |
| `/proc` | informations sur les processus et le noyau |
| `/sys` | informations structurées sur le noyau (sysfs) |
| `/run` | données d'exécution depuis le dernier démarrage, effacées au démarrage |
| `/mnt` | point de montage d'un système de fichiers monté temporairement |
| `/opt` | paquets additionnels |

Sur de nombreuses distributions actuelles, `/bin`, `/sbin` et `/lib` sont des liens symboliques vers leurs équivalents dans `/usr` ; le laboratoire ci-dessous montre ce que fait la vôtre.

## Tout est fichier

Linux expose beaucoup de choses à travers l'arborescence : les périphériques apparaissent sous `/dev`, et le noyau montre des informations sur les processus et les réglages sous `/proc` et `/sys`. Les outils ordinaires et les permissions ordinaires s'y appliquent. L'idée est une manière de concevoir des interfaces, pas une règle absolue : tous les objets ne sont pas des fichiers, et certains fichiers annoncent des tailles qui ne correspondent pas à ce que vous en lisez.

## Pratique : parcourir l'arbre

```text
$ pwd
/home/you
$ cd /
$ ls
bin  boot  dev  etc  home  ...
$ ls -ld /bin /etc /tmp
lrwxrwxrwx ... /bin -> usr/bin
drwxr-xr-x ... /etc
drwxrwxrwt ... /tmp
$ cd ~
$ ls -a
```

1. `/bin` apparaît-il comme un lien (un `l` au début de la ligne, puis `->`) sur votre système ?
2. Quelles entrées cachées (noms commençant par `.`) se trouvent dans votre répertoire personnel ?
3. Utilisez `cd -` pour revenir à `/`, puis de nouveau chez vous.

Quelques raccourcis clavier qui font gagner du temps : **Tab** complète les noms, la flèche **Haut** rappelle la commande précédente, **Ctrl+R** cherche dans l'historique, **Ctrl+C** interrompt un programme en cours, et **Ctrl+D** termine la saisie (ou ferme le shell).

## Sur le terrain : savoir où regarder

La configuration répond à « comment cette machine est-elle réglée ? », et les journaux répondent à « que s'est-il passé ? ». C'est pourquoi ceux qui enquêtent sur des systèmes passent du temps dans `/etc` et dans `/var/log`, que hier(7) décrit comme contenant divers fichiers journaux, ainsi que dans les répertoires personnels, où les fichiers cachés (noms commençant par un point) conservent les réglages de chaque utilisateur. Certains fichiers n'y sont lisibles que par l'administrateur ; c'est le système de permissions à l'œuvre, et un chapitre ultérieur le traite.

Ajoutez à votre `machine-card.txt` : la sortie de `ls -ld /var/log`, et trois entrées cachées de `ls -a ~`. Lisez seulement ; ne modifiez rien. Le guide du NIST sur l'intégration des techniques d'investigation numérique à la réponse aux incidents, indiqué plus bas, montre comment les professionnels abordent ce travail.

## À retenir : le shell et l'arborescence

- Le shell exécute les commandes que vous tapez ; une ligne de commande se compose d'une commande, d'options et d'arguments.
- Un seul arbre part de `/` ; les autres disques sont montés sur des répertoires.
- Les chemins absolus commencent par `/` ; les chemins relatifs partent du répertoire courant ; `~` est le répertoire personnel et `..` le parent.
- `/etc` contient la configuration, `/var` les données changeantes, `/usr` les programmes ; `/dev`, `/proc` et `/sys` exposent les périphériques et le noyau.
- « Tout est fichier » décrit un style d'interface, pas une règle absolue.
- La configuration vit dans `/etc`, les journaux dans `/var/log`, les réglages par utilisateur dans les fichiers cachés du répertoire personnel : ce sont les premiers endroits où regarde un enquêteur.

```quiz
Vous êtes dans /home/ana/docs. Quelle commande vous amène dans /home/ana ?
- [ ] `cd .`
- [x] `cd ..`
- [ ] `cd /`
> `..` est le répertoire parent. `.` est le répertoire courant et `/` la racine de tout l'arbre.
```

```quiz
Par convention, qu'est-ce qui vous indique dans l'invite que le shell tourne en tant qu'administrateur ?
- [ ] L'invite se termine par `$`
- [x] L'invite se termine par `#`
- [ ] L'invite commence par `~`
> `$` est l'invite habituelle d'un utilisateur ordinaire et `#` celle de root. `~` indique que le répertoire courant est votre répertoire personnel.
```

```quiz
Selon hier(7), où sont conservés les fichiers de configuration propres à la machine ?
- [x] `/etc`
- [ ] `/var`
- [ ] `/usr/local`
> `/etc` contient la configuration locale. `/var` contient les données dont la taille varie (journaux, files d'attente) et `/usr/local` les programmes propres au site.
```

```quiz
Pourquoi `ls -l /dev` est-il un exemple de « tout est fichier » ?
- [ ] Parce que les disques sous Linux sont formatés en fichiers texte
- [x] Parce que les périphériques apparaissent comme des fichiers spéciaux que les outils et permissions ordinaires peuvent atteindre
- [ ] Parce que chaque programme est stocké dans `/dev`
> Les fichiers de périphérique permettent aux programmes d'utiliser les périphériques avec les mêmes appels open, read et write que les fichiers ordinaires.
```

```flashcard
Quelle est la différence entre un chemin absolu et un chemin relatif ?
---
Un chemin absolu part de la racine (`/`) et fonctionne de n'importe où. Un chemin relatif part du répertoire courant.
```

```flashcard
Que vous donnent `/proc` et `/sys` ?
---
Des vues d'informations du noyau sous forme de fichiers : les processus et les données du noyau sous `/proc`, et des informations plus structurées sur le noyau (sysfs) sous `/sys`.
```

```explain
Avec vos propres mots : pourquoi Linux n'a-t-il pas de lettres de lecteur, et comment un second disque devient-il utilisable ?
---
Tout vit dans un seul arbre qui part de la racine `/`. Un second disque ne reçoit pas de lettre : son système de fichiers est monté sur un répertoire, le point de montage, et dès lors ses fichiers apparaissent sous ce chemin comme n'importe quels autres.
```

```resources
- title: hier(7), description of the file system hierarchy
  url: https://www.man7.org/linux/man-pages/man7/hier.7.html
  source: manpage
  kind: reference
  why: Le rôle en une ligne de chaque répertoire de premier niveau, tel que l'énonce le projet Linux man-pages ; gardez-la ouverte pendant que vous explorez. (En anglais.)
  checked: 2026-12-14
- title: Filesystem Hierarchy Standard 3.0
  url: https://debian.org/doc/packaging-manuals/fhs/fhs-3.0.html
  source: other
  kind: reference
  why: La spécification qui fonde l'organisation, publiée par la Linux Foundation en mars 2015 ; parcourez son introduction et les sections sur /usr, /var et /run. (En anglais.)
  checked: 2026-12-14
- title: Bash Reference Manual
  url: https://www.gnu.org/software/bash/manual/bash.html
  source: other
  kind: reference
  why: La description officielle du shell ; quand vous vous demandez comment Bash démarre, lisez ses sections sur les fichiers de démarrage et les shells interactifs. (En anglais.)
  checked: 2026-12-14
- title: The Linux Command Line, by William Shotts
  url: https://www.linuxcommand.org/tlcl.php
  source: book
  kind: tutorial
  why: Un livre gratuit (PDF) qui parcourt le shell pas à pas ; ses premiers chapitres correspondent à celui-ci. (En anglais.)
  checked: 2026-12-14
- title: Guide to Integrating Forensic Techniques into Incident Response (NIST SP 800-86)
  url: https://www.nist.gov/publications/guide-integrating-forensic-techniques-incident-response
  source: other
  kind: reference
  why: Le guide du NIST de 2006, écrit pour aider les organisations à enquêter sur les incidents de sécurité informatique et qui présente l'investigation numérique du point de vue informatique. Ce n'est pas un manuel pas à pas : lisez-le pour la façon de penser. (En anglais.)
  checked: 2026-12-14
- title: Everything is a file
  url: https://en.wikipedia.org/wiki/Everything_is_a_file
  source: wikipedia
  kind: detour
  why: Ce que le slogan affirme vraiment, quelles choses sont exposées comme des fichiers et où il cesse de s'appliquer. (En anglais.)
  checked: 2026-12-14
```
