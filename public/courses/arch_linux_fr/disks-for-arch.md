# Des disques pour Arch : ce que doit contenir une disposition

> Objectifs : dire ce dont une installation d'Arch a besoin sur son disque et pourquoi, planifier une disposition pour une machine UEFI, reconnaître les étapes qui détruisent des données, et vérifier le résultat avec des commandes en lecture seule.
>
> Instantané : écrit d'après le guide d'installation de l'ArchWiki, révision 886382 (dernière modification le 28 septembre 2026), et les pages de manuel de fdisk, mkfs.fat et mkswap telles qu'elles ont été lues aux dates indiquées dans les ressources. Le guide en ligne a toujours raison : il donne les commandes exactes, qui ne sont pas recopiées ici parce qu'elles changent.

C'est le chapitre où une erreur coûte des données ; faites-le donc dans la machine virtuelle du chapitre 2. Le chapitre 8 du cours Linux a expliqué les disques, les partitions, les systèmes de fichiers et le montage. Nous utilisons ici ces idées pour répondre à une seule question : de quoi un système Arch a-t-il besoin sur son disque avant que le premier paquet soit installé ?

## Trouver d'abord le bon périphérique

Les disques apparaissent comme des **périphériques de type bloc** avec des noms comme `/dev/sda`, `/dev/nvme0n1` ou `/dev/mmcblk0`. Un nom seul désigne le disque entier ; avec un numéro ajouté, il désigne une partition (le manuel de fdisk le dit ainsi pour `/dev/sda` et `/dev/sda1`). Dans l'environnement live, vous les identifiez avec `lsblk` ou `fdisk -l`, qui ne font que **lister** et ne changent rien. Le guide ajoute que les entrées qui se terminent par `rom`, `loop` ou `airootfs` peuvent être ignorées, tout comme les périphériques `mmcblk*` qui se terminent par `rpmb`, `boot0` et `boot1`.

```text
# lsblk -f
NAME   FSTYPE FSVER LABEL UUID FSAVAIL FSUSE% MOUNTPOINTS
vda
```

Dans une VM, il y a généralement un seul disque et il est vide. Sur une vraie machine, vérifiez deux fois que le périphérique que vous allez modifier est bien celui que vous visez : le partitionnement et le formatage sont les commandes dont parlent les avertissements du guide.

## Ce que la disposition doit contenir

Le guide dit qu'un périphérique choisi a besoin de ces partitions :

- **Une partition pour le répertoire racine `/`.** Tout le reste vit dessous, sauf si vous montez d'autres partitions.
- **Pour démarrer en mode UEFI : une partition système EFI** (ESP). Le firmware y lit les chargeurs d'amorçage. Le chapitre 3 vous a dit dans quel mode la machine avait démarré, et c'est ici que cette réponse compte.

La disposition d'exemple du guide pour UEFI avec GPT, à la date de rédaction, ajoute une partition de swap :

| Monté sur | Type de partition | Taille suggérée |
| --- | --- | --- |
| `/boot` | Partition système EFI | 1 Gio |
| swap | Linux swap | au moins 4 Gio |
| `/` | Linux x86-64 root (`/`) | le reste, au moins 23 à 32 Gio |

D'autres points de montage pour l'ESP, comme `/efi`, sont possibles si le chargeur d'amorçage peut charger le noyau et l'initramfs depuis le volume racine ; le chapitre 6 y revient. Le **swap** est de l'espace disque utilisé quand la mémoire vient à manquer. Le guide note que le swap peut aussi être un fichier sur un système de fichiers qui le permet, et que le swap sur disque peut être évité complètement en mettant en place du swap sur zram après l'installation. Pour un disque de VM de 40 Gio, le tableau vous donne une disposition qui tient confortablement.

**GPT ou MBR.** Une machine UEFI utilise une table de partitions GPT ; le manuel de fdisk décrit GPT comme toujours préférable à MBR, surtout sur du matériel moderne avec un chargeur d'amorçage UEFI. Une machine BIOS utilise MBR dans le second exemple du guide et n'a pas besoin d'ESP.

**Planifiez avant de découper.** Le guide conseille de prendre le temps de planifier un schéma durable, pour éviter une conversion ou un repartitionnement risqués et compliqués plus tard. Il dit aussi que si vous voulez LVM, le chiffrement du système ou RAID, qui empilent des périphériques de type bloc au-dessus des partitions, vous les créez **maintenant**, avant de formater. Ce cours ne les utilise pas ; le chapitre 9 mentionne à nouveau le chiffrement.

## Partitionner, formater, monter : trois actes différents

1. **Partitionner** avec un outil comme `fdisk`, qui crée et modifie les tables de partitions (GPT, MBR et d'autres). Son manuel dit que vous pouvez modifier la table avant de l'écrire sur le périphérique : relisez donc la table finale avant de l'écrire. Plus rien d'un disque ne devrait vous surprendre après cette étape.
2. **Formater** chaque partition avec un système de fichiers. L'exemple du guide utilise ext4 pour la racine (`mkfs.ext4`), `mkswap` pour le swap et FAT32 pour l'ESP (`mkfs.fat` avec son option `-F`, qui accepte 12, 16 ou 32). Ces outils de type « mkfs » écrasent le début de la partition : le manuel de `mkswap` dit qu'il « erases the first partition block to make any previous filesystem invisible » (il efface le premier bloc de la partition pour rendre invisible tout système de fichiers précédent), et `mkfs.fat` refuse par défaut de formater un périphérique entier qui contient des partitions.
3. **Monter** les systèmes de fichiers. Le volume racine est monté d'abord sur `/mnt` ; les autres points de montage sont créés sous `/mnt` et montés dans leur ordre hiérarchique, et une partition de swap est activée avec `swapon`. Le guide dit que `genfstab` détectera plus tard les systèmes de fichiers et l'espace de swap montés (le chapitre 5 utilise sa sortie).

L'ordre compte. Seule la troisième étape est réversible par un redémarrage ; les deux premières ne le sont pas.

**La règle qui protège les autres systèmes.** L'avertissement du guide : formatez l'ESP **uniquement si vous l'avez créée** pendant le partitionnement. Si le disque avait déjà une ESP, utilisez la partition existante, car la reformater peut détruire les chargeurs d'amorçage des autres systèmes d'exploitation installés. Dans votre VM vide, cela n'arrive pas ; sur une vraie machine, c'est la ligne qui sépare un après-midi tranquille d'un après-midi perdu.

## Pratique : planifier, construire, inspecter

Dans la VM, avec les sections *Partition the disks*, *Format the partitions* et *Mount the file systems* du guide en ligne ouvertes, travaillez en trois passes et notez le résultat de chacune :

```text
Plan:   disk /dev/...  size ...  table GPT
        1 EFI system partition  1 GiB
        2 Linux swap            4 GiB
        3 Linux root            the remainder
Build:  partition, format, mount, following the live guide
Check:  lsblk -f      # each partition, its filesystem and where it is mounted
        findmnt -R /mnt
```

Comparez la sortie de `lsblk -f` avec votre plan : trois partitions sur le disque, un système de fichiers `vfat` sur la première, `swap` sur la deuxième, `ext4` sur la troisième, et la première et la troisième montées sous `/mnt`. Si quelque chose diffère, arrêtez-vous et corrigez avant le chapitre suivant. N'exécutez aucune commande du guide sur un périphérique que vous n'avez pas identifié.

Erreurs courantes : formater avant d'avoir vérifié quel périphérique est lequel ; sauter la vérification du mode de démarrage et créer une disposition pour le mauvais mode ; oublier de monter l'ESP avant l'installation du chapitre suivant ; et monter dans le mauvais ordre, ce qui cache un montage sous un autre.

## Sur le terrain : formater n'est pas effacer

Une commande de type mkfs rend l'ancien système de fichiers invisible ; elle n'écrase pas le disque. Le manuel de `mkswap` la décrit comme l'effacement du premier bloc. Supprimer des données pour de bon est une tâche distincte, et le wiki a une page pour cela. Récupérer des preuves sur un disque et effacer un disque sont donc des compétences différentes, et toutes deux reposent sur la compréhension des tables de partitions et des systèmes de fichiers.

Sur votre propre machine, en lecture seule : notez dans `machine-card.txt` quels disques et quelles partitions le système possède, le type de table de partitions, le système de fichiers de chacune et où chacune est montée. Utilisez `lsblk -f` et `findmnt` ; ajoutez `fdisk -l` en root si vous voulez le type de table. Ne changez rien.

## Points clés : des disques pour Arch

- Identifiez d'abord le périphérique avec des commandes qui ne font que lister : `lsblk`, `fdisk -l`.
- Une installation UEFI a besoin d'une partition racine et d'une partition système EFI ; GPT est la table à utiliser en UEFI.
- L'exemple du guide ajoute du swap ; les tailles sont des exemples à la date de rédaction.
- Créez LVM, le chiffrement ou RAID avant de formater, pas après.
- Partitionner, formater et monter sont des actes distincts ; formater écrase le début d'une partition et le montage suit un ordre fixe, la racine d'abord.
- Ne formatez jamais une partition système EFI existante que d'autres systèmes utilisent.
- Vérifiez le résultat avec `lsblk -f` et `findmnt` avant de poursuivre.

```quiz
Quelle partition une installation UEFI demande-t-elle, qu'une installation BIOS (MBR) ne demande pas ?
- [ ] Une partition de swap
- [x] Une partition système EFI
- [ ] Une partition home séparée
> Le guide liste une partition racine pour toute installation et une partition système EFI pour démarrer en mode UEFI. Le swap fait partie de la disposition d'exemple, ce n'est pas une obligation.
```

```quiz
Le disque a déjà une partition système EFI utilisée par un autre système d'exploitation. Que dit le guide de faire ?
- [ ] La formater en FAT32 pour être sûr qu'elle est propre
- [x] Utiliser la partition existante sans la formater, car la reformater peut détruire d'autres chargeurs d'amorçage
- [ ] La supprimer et en créer une nouvelle
> L'avertissement est explicite : ne formatez la partition système EFI que si vous l'avez créée pendant l'étape de partitionnement.
```

```quiz
Dans quel ordre montez-vous les systèmes de fichiers pour l'installation ?
- [ ] L'ESP d'abord, puis le volume racine
- [x] Le volume racine sur /mnt d'abord, puis les autres points de montage sous /mnt dans l'ordre hiérarchique
- [ ] Dans n'importe quel ordre, car genfstab les trie
> Le volume racine doit être monté en premier pour que les autres points de montage puissent être créés dessous. genfstab détecte ensuite ce qui est monté.
```

```quiz
Que fait `fdisk -l` ?
- [ ] Crée une nouvelle table de partitions
- [ ] Formate les partitions qu'il trouve
- [x] Affiche les tables de partitions des périphériques donnés puis se termine
> Le manuel décrit --list comme l'affichage des tables de partitions suivi de la sortie, ce qui en fait un moyen sûr d'identifier les périphériques.
```

```flashcard
Quelles sont les trois partitions de la disposition UEFI d'exemple du guide, et de quels types sont-elles ?
---
Une partition système EFI (1 Gio, montée sur /boot), une partition Linux swap (au moins 4 Gio) et une partition Linux x86-64 root (le reste, au moins 23 à 32 Gio, montée sur /). Les tailles sont l'exemple du guide à la date de rédaction.
```

```flashcard
Quelle différence entre partitionner, formater et monter ?
---
Partitionner écrit la table de partitions (fdisk). Formater crée un système de fichiers dans une partition et en écrase le début (mkfs.ext4, mkfs.fat, mkswap). Monter attache un système de fichiers à un répertoire pour qu'il soit utilisable, la racine d'abord.
```

```explain
Avec vos propres mots : pourquoi identifiez-vous le périphérique et planifiez-vous la disposition avant de lancer la moindre commande de partitionnement ou de formatage ?
---
Partitionner et formater écrasent ce qui se trouve sur le périphérique que je désigne, et je ne peux pas les annuler en redémarrant. Identifier le périphérique avec des commandes qui ne font que lister, et planifier la disposition d'après le mode de démarrage, fait que chaque commande destructive vise le bon disque et crée ce dont le système a besoin, comme une partition système EFI uniquement pour l'UEFI. Cela me permet aussi de comparer ensuite le résultat avec le plan.
```

```resources
- title: Installation guide, ArchWiki
  url: https://wiki.archlinux.org/title/Installation_guide
  source: archwiki
  kind: reference
  why: Les sections « Partition the disks », « Format the partitions » et « Mount the file systems » contiennent les commandes exactes et les avertissements cités dans ce chapitre. Gardez-le ouvert dans une seconde fenêtre ; il l'emporte sur ce chapitre. (En anglais.)
  checked: 2026-12-14
- title: fdisk(8), manipulate disk partition table
  url: https://man.archlinux.org/man/fdisk.8.en
  source: manpage
  kind: reference
  why: Ce que fait fdisk, la différence entre GPT et MBR, l'option -l et la façon dont les noms de périphériques désignent les disques et les partitions. (En anglais.)
  checked: 2026-12-17
- title: mkfs.fat(8), create an MS-DOS FAT filesystem
  url: https://man.archlinux.org/man/mkfs.fat.8.en
  source: manpage
  kind: reference
  why: Comment la taille FAT est choisie (l'option -F), les étiquettes, et pourquoi il refuse de formater un périphérique entier qui contient des partitions. FAT32 est le système de fichiers de la partition système EFI. (En anglais.)
  checked: 2026-12-17
- title: mkswap(8), set up a Linux swap area
  url: https://man.archlinux.org/man/mkswap.8.en
  source: manpage
  kind: reference
  why: Ce que mkswap écrit, pourquoi il efface le premier bloc du périphérique, et où lire les restrictions sur les fichiers de swap. (En anglais.)
  checked: 2026-12-17
- title: GUID Partition Table
  url: https://en.wikipedia.org/wiki/GUID_Partition_Table
  source: wikipedia
  kind: detour
  why: Comment est organisé un disque GPT, le MBR de protection conservé pour les anciens outils, l'en-tête de secours en fin de disque et en quoi les limites diffèrent de MBR. (En anglais.)
  checked: 2026-12-14
```
