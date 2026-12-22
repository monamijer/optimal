# Du disque au répertoire : partitions, systèmes de fichiers et montage

> Objectifs : décrire les couches entre un disque physique et un répertoire, lire la sortie de `lsblk`, écrire une ligne `/etc/fstab` correcte, et s'exercer en sécurité sur un fichier image.

## Des périphériques qui stockent des blocs

Les disques apparaissent comme des **périphériques bloc**, des fichiers spéciaux dans `/dev`. Leurs noms dépendent du matériel et du pilote : `/dev/sda` pour de nombreux disques SATA et USB, `/dev/nvme0n1` pour les disques NVMe, `/dev/mmcblk0` pour les cartes SD, `/dev/vda` dans de nombreuses machines virtuelles. `lsblk` les liste sous forme d'arbre, en lisant le sysfs du noyau et la base de données udev. Son manuel dit que la sortie par défaut « is subject to change » (est susceptible de changer), donc les scripts doivent nommer leurs colonnes avec `--output` ; `lsblk -f` ajoute le type de système de fichiers, l'étiquette, l'UUID, l'espace libre et les points de montage. Par défaut, il masque les périphériques vides.

```text
$ lsblk -o NAME,SIZE,TYPE,FSTYPE,MOUNTPOINTS
```

Les noms ne sont pas stables : le manuel de fstab affirme que « the device names of disk partitions are unstable » (les noms de périphérique des partitions de disque sont instables). Gardez-le en tête pour le fichier de la fin de ce chapitre.

## Les couches

Entre un disque vierge et un fichier que vous pouvez ouvrir, il y a quatre couches :

1. La **table de partitions** divise le disque en **partitions**.
2. Chaque partition peut contenir un **système de fichiers**, la structure qui stocke les fichiers et les répertoires.
3. Le système de fichiers est **monté** sur un répertoire, ce qui l'attache à l'arborescence rencontrée au chapitre 2.
4. Facultativement, une zone de **swap** donne au noyau de l'espace disque à utiliser quand la mémoire vient à manquer.

## Les tables de partitions : MBR et GPT

Deux formats sont en usage :

- **MBR**, le plus ancien, limite un disque à 2 TiB avec des secteurs de 512 octets et permet quatre partitions primaires (les autres sont des contournements).
- **GPT** fait partie du standard UEFI. Il gère plus de quatre partitions primaires et des adresses de blocs sur 64 bits, ce qui permet des disques de 8 ZiB avec des secteurs de 512 octets. Il garde un **MBR de protection** au début pour que les anciens outils ne prennent pas le disque pour un disque vide, et un **en-tête de sauvegarde** à la fin du disque. Chaque partition a un GUID de type et un GUID unique.

Lequel une machine utilise dépend de la façon dont elle démarre, ce qui est le sujet du chapitre suivant. Pour l'instant, retenez que les nouveaux systèmes en UEFI utilisent GPT.

## Les systèmes de fichiers

Un système de fichiers se crée sur une partition avec un outil nommé `mkfs.TYPE`, par exemple `mkfs.ext4`. Les choix courants sont **ext4**, le choix par défaut de longue date sur de nombreuses distributions, **xfs** et **btrfs** ; une **partition système EFI** sur une machine UEFI est formatée en FAT32 (`mkfs.fat -F 32`).

ext4 est un système de fichiers **journalisé**. Mettre à jour un système de fichiers demande plusieurs écritures séparées, donc un plantage ou une coupure de courant au milieu pourrait le laisser incohérent. Un système de fichiers journalisé enregistre d'abord les changements prévus dans un journal, puis les applique ensuite. Après un plantage, la récupération rejoue le journal au lieu de parcourir tout le disque avec `fsck`, ce qui peut prendre très longtemps.

**Créer un système de fichiers efface ce qui se trouvait sur la partition.** `mkfs`, `dd` et les outils de partitionnement ne demandent pas deux fois. Avant l'un d'eux, identifiez la cible avec `lsblk` et lisez la taille et les points de montage. Le laboratoire ci-dessous s'exerce sur un fichier pour cette raison.

## Le montage

`mount` « serves to attach the filesystem found on some device to the big file tree » (sert à attacher le système de fichiers trouvé sur un périphérique à la grande arborescence), et `umount` le détache. `mount` seul liste ce qui est monté ; `findmnt` montre la même chose sous forme d'arbre, et `df -h` montre l'espace utilisé. Parmi les options de montage utiles : `ro` (lecture seule), `noexec` (ne pas exécuter les binaires qui s'y trouvent), `nosuid` (ignorer les bits setuid et setgid vus au chapitre des permissions) et `nodev` (ne pas interpréter les fichiers de périphérique).

## `/etc/fstab` : ce qui est monté au démarrage

`/etc/fstab` décrit les systèmes de fichiers que le système monte. Chaque ligne a six champs, séparés par des espaces ou des tabulations :

```text
# fs_spec                                fs_file  fs_vfstype  fs_mntops  fs_freq  fs_passno
UUID=7600bc45-0771-4768-8aae-07e46f79bd21  /        ext4        defaults   0        1
UUID=0c1e5a3a-1b2f-4d6e-9a41-5d2c8e0a77aa  none     swap        defaults   0        0
```

1. **fs_spec** : ce qu'il faut monter : un périphérique, ou `LABEL=`, `UUID=`, `PARTUUID=` ou `PARTLABEL=`. Le manuel recommande `LABEL=` ou `UUID=` parce que les noms de périphérique peuvent changer.
2. **fs_file** : le point de montage ; pour le swap, c'est `none`.
3. **fs_vfstype** : le type de système de fichiers (`ext4`, `xfs`, `swap`...).
4. **fs_mntops** : les options de montage ; `defaults` désigne l'ensemble habituel (typiquement `rw, suid, dev, exec, auto, nouser, async`).
5. **fs_freq** : utilisé par l'outil de sauvegarde `dump` pour décider quoi sauvegarder ; vaut 0 par défaut en son absence.
6. **fs_passno** : l'ordre de `fsck` au démarrage : 0 signifie non vérifié, 1 est pour le système de fichiers racine, 2 pour les autres.

`noauto` garde un système de fichiers hors de `mount -a`, et `nofail` empêche le démarrage de se plaindre si le périphérique est absent. Une erreur dans `/etc/fstab` peut empêcher une machine de démarrer normalement, testez donc avec `mount -a` avant de redémarrer. Les UUID ci-dessus sont des exemples ; trouvez les vôtres avec `lsblk -f`.

## Le swap

Le swap est de l'espace disque que le noyau peut utiliser quand la mémoire est pleine, sous forme de partition ou de fichier. On le prépare avec `mkswap` et on l'active avec `swapon`. Dans `/etc/fstab`, il a le type `swap` et le point de montage `none`.

## Pratique : construire un disque à partir d'un fichier

Un fichier ordinaire peut tenir lieu de disque. Rien ici ne touche un vrai périphérique. Vous n'avez besoin de `sudo` (ou d'un shell root) que pour les étapes de `mount`.

```text
$ cd ~/lab
$ truncate -s 64M disk.img
$ mkfs.ext4 -q -F -L labdisk disk.img
$ file -s disk.img
disk.img: Linux rev 1.0 ext4 filesystem data, UUID=..., volume name "labdisk" ...
$ mkdir mnt
$ sudo mount -o loop disk.img mnt
$ findmnt mnt
TARGET SOURCE     FSTYPE OPTIONS
.../mnt /dev/loop1 ext4   rw,relatime
$ echo hello | sudo tee mnt/hello.txt
$ ls mnt
hello.txt  lost+found
$ df -h mnt
$ sudo umount mnt
$ fallocate -l 16M swap.img
$ chmod 600 swap.img
$ mkswap swap.img
Setting up swapspace version 1, size = 16 MiB (16773120 bytes)
```

`-F` fait accepter à `mkfs.ext4` un fichier ordinaire au lieu d'un périphérique, et `-o loop` permet au noyau de traiter le fichier comme un disque. Le numéro du périphérique `loop` et les autres valeurs varient. Remarquez deux choses : `lost+found` est créé par `mkfs.ext4` lui-même, et `mkswap` refuse un fichier creux créé avec `truncate` (« contains holes »), c'est pourquoi le fichier de swap est créé avec `fallocate`. N'activez **pas** le fichier de swap avec `swapon` sur une machine dont vous dépendez, sauf si vous savez ce que vous faites.

## Sur le terrain : travailler sur une copie

Les enquêteurs n'examinent pas le disque d'origine d'une machine s'ils peuvent l'éviter : une pratique courante est de réaliser une **image**, un fichier qui contient le contenu du disque, et d'analyser la copie, pour que l'original reste tel qu'il était. Le laboratoire montre la première moitié de cette compétence : une image de disque n'est qu'un fichier, et des outils peuvent la lire. Examinez la vôtre sans la monter :

```text
$ dumpe2fs -h disk.img 2>/dev/null | grep -E 'volume name|UUID|features'
$ blkid disk.img
```

`dumpe2fs -h` affiche l'en-tête du système de fichiers et montre le journal dans les fonctionnalités (`has_journal`), et `blkid` affiche son étiquette, son UUID et son type. Ajoutez à votre `machine-card.txt` la sortie de `lsblk -f` sur votre propre machine. Puis regardez votre `/etc/fstab` avec `cat /etc/fstab` et, pour chaque ligne, nommez le point de montage et les options. Des options de montage comme `nosuid` et `noexec` sur un système de fichiers partagé ou amovible sont une mesure de sécurité ; voyez si les vôtres en utilisent. Travaillez uniquement sur votre propre machine ou sur des images que vous avez créées.

## À retenir : disques et systèmes de fichiers

- Les disques sont des périphériques bloc dans `/dev` ; `lsblk` les liste, et des noms comme `/dev/sda` peuvent changer.
- Les couches sont : table de partitions, partitions, systèmes de fichiers, puis montages (et swap).
- GPT fait partie d'UEFI et lève les limites de MBR (2 TiB et quatre partitions) ; la partition système EFI est en FAT32.
- ext4 est journalisé : il consigne d'abord les changements, donc la récupération rejoue le journal au lieu de parcourir tout le disque.
- `mkfs`, `dd` et les outils de partitionnement détruisent des données : identifiez la cible avec `lsblk`, et exercez-vous sur un fichier image.
- `/etc/fstab` a six champs ; préférez `UUID=` ou `LABEL=` aux noms de périphérique ; testez avec `mount -a`.
- Monter avec `nosuid`, `noexec` ou `ro` limite ce qu'un système de fichiers peut faire.

```quiz
Pourquoi le manuel de fstab recommande-t-il UUID= ou LABEL= plutôt que /dev/sdb1 ?
- [ ] Ils se chargent plus vite au démarrage
- [x] Les noms de périphérique peuvent changer quand l'ordre de détection du matériel change, alors qu'un UUID ou une étiquette identifie le système de fichiers
- [ ] /dev/sdb1 ne peut pas être utilisé dans fstab
> Le manuel qualifie d'instables les noms de périphérique des partitions de disque et recommande vivement des identifiants comme UUID ou LABEL.
```

```quiz
Quelle affirmation sur MBR et GPT est correcte ?
- [ ] MBR gère des disques de 8 ZiB ; GPT est limité à 2 TiB
- [x] GPT fait partie du standard UEFI et dépasse la limite de 2 TiB de MBR (avec des secteurs de 512 octets) et ses quatre partitions primaires
- [ ] C'est le même format sous deux noms différents
> Avec des secteurs de 512 octets, MBR est limité à 2 TiB et à quatre partitions primaires. GPT utilise des adresses sur 64 bits et gère beaucoup plus de partitions.
```

```quiz
Que fait un système de fichiers journalisé comme ext4 qui accélère la récupération après un plantage ?
- [ ] Il garde deux copies complètes du disque
- [x] Il consigne d'abord les changements prévus dans un journal, donc la récupération rejoue le journal au lieu de parcourir tout le disque
- [ ] Il n'écrit jamais sur le disque tant que vous ne l'avez pas démonté
> Sans journal, la réparation exige en général un parcours complet comme fsck ; avec un journal, les changements consignés sont rejoués.
```

```quiz
Pourquoi le laboratoire construit-il un système de fichiers sur `disk.img` plutôt que sur une vraie partition ?
- [ ] Parce qu'ext4 ne peut pas être créé sur de vrais disques
- [x] Parce que `mkfs` efface sa cible, et qu'un fichier ordinaire ne peut pas endommager de vraies données
- [ ] Parce que les partitions ne peuvent pas être montées
> Créer un système de fichiers écrase ce qui s'y trouvait. S'exercer sur un fichier supprime le risque de se tromper de périphérique.
```

```flashcard
Nommez les couches entre un disque vierge et un fichier que vous pouvez ouvrir.
---
Table de partitions et partitions, un système de fichiers sur chaque partition, et un montage qui attache le système de fichiers à un répertoire de l'arborescence.
```

```flashcard
Comment écrit-on une zone de swap dans /etc/fstab ?
---
Avec le point de montage `none` et le type de système de fichiers `swap`.
```

```explain
Avec vos propres mots : pourquoi `/etc/fstab` est-il plus sûr avec `UUID=...` qu'avec `/dev/sdb1`, et que faites-vous avant de redémarrer après l'avoir modifié ?
---
Les noms de périphérique dépendent de l'ordre dans lequel le noyau détecte le matériel, donc /dev/sdb1 peut désigner un autre disque après un changement, alors qu'un UUID appartient au système de fichiers lui-même. Après la modification, je lance `mount -a` pour vérifier que chaque ligne se monte correctement, car un fstab défectueux peut empêcher la machine de démarrer normalement.
```

```resources
- title: lsblk(8), list block devices
  url: https://man7.org/linux/man-pages/man8/lsblk.8.html
  source: manpage
  kind: reference
  why: Ce que lit lsblk, pourquoi les scripts doivent choisir leurs colonnes, et ce qu'ajoute -f. (En anglais.)
  checked: 2026-12-14
- title: fstab(5), static information about the filesystems
  url: https://man7.org/linux/man-pages/man5/fstab.5.html
  source: manpage
  kind: reference
  why: Les six champs, les options de nommage, et le sens de defaults, noauto, nofail et du numéro de passe de fsck. (En anglais.)
  checked: 2026-12-14
- title: mount(8)
  url: https://man7.org/linux/man-pages/man8/mount.8.html
  source: manpage
  kind: reference
  why: Les options de montage utilisées ici (ro, nosuid, noexec, nodev, noauto), ce que fait mount -a, et l'avertissement sur l'instabilité des noms de périphérique. (En anglais.)
  checked: 2026-12-14
- title: GUID Partition Table
  url: https://en.wikipedia.org/wiki/GUID_Partition_Table
  source: wikipedia
  kind: tutorial
  why: La disposition d'un disque GPT, le MBR de protection, l'en-tête de sauvegarde et les limites de taille comparées à MBR. (En anglais.)
  checked: 2026-12-14
- title: Journaling file system
  url: https://en.wikipedia.org/wiki/Journaling_file_system
  source: wikipedia
  kind: detour
  why: Pourquoi les systèmes de fichiers tiennent un journal, le compromis entre journaliser seulement les métadonnées ou aussi les données, et l'histoire depuis JFS d'IBM en 1990 jusqu'à ext3 en 2001. (En anglais.)
  checked: 2026-12-14
```
