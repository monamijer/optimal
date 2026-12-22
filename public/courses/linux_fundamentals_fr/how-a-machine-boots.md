# De la mise sous tension à l'invite de connexion

> Objectifs : nommer dans l'ordre les étapes d'un démarrage de Linux, dire ce que font le micrologiciel, le chargeur d'amorçage, le noyau, l'initramfs et init, et savoir si une machine a démarré en mode UEFI ou BIOS.

## La chaîne

Un démarrage est une course de relais. Chaque étape fait un peu de travail et passe la main à la suivante :

```text
mise sous tension -> micrologiciel (BIOS ou UEFI) -> chargeur d'amorçage -> noyau + initramfs -> init (systemd, PID 1) -> targets -> connexion
```

Sur un système systemd, la page de manuel bootup(7) donne le même ordre : le micrologiciel fait une initialisation minimale du matériel et passe la main à un chargeur d'amorçage ; le chargeur d'amorçage démarre le noyau ; le noyau monte un système de fichiers en mémoire, l'initramfs, qui trouve le véritable système de fichiers racine ; et l'initramfs passe la main au gestionnaire du système, systemd, qui démarre les services.

## Le micrologiciel : BIOS et UEFI

Le micrologiciel (*firmware*) est le premier code à s'exécuter. Le **BIOS** est la conception la plus ancienne. Sur un PC, il lance un autotest à l'allumage, puis cherche un périphérique amorçable, et la première étape du chargeur d'amorçage se trouve dans le **MBR** du disque. **UEFI** est la spécification qui remplace le BIOS ; elle peut encore offrir une compatibilité BIOS grâce à un mode appelé CSM. Intel a développé l'EFI d'origine, puis a confié le travail à l'UEFI Forum, qui a publié UEFI 2.0 en janvier 2006.

Une machine UEFI cherche des chargeurs d'amorçage et d'autres applications UEFI dans la **partition système EFI** (ESP), une partition formatée en FAT, en général FAT32. UEFI fonctionne avec les disques GPT, rencontrés au chapitre précédent. **Secure Boot** est une fonctionnalité d'UEFI qui bloque les pilotes et les chargeurs d'amorçage qui ne portent pas de signature numérique acceptable.

Pour savoir quel mode votre machine a utilisé, lancez ceci sur un système qui a démarré :

```text
$ cat /sys/firmware/efi/fw_platform_size
64
```

`64` signifie un UEFI 64 bits, `32` un UEFI 32 bits, et « No such file or directory » signifie que le système a peut-être démarré en mode BIOS (ou CSM).

## Le chargeur d'amorçage

Le **chargeur d'amorçage** (*boot loader*) trouve le noyau, et en général un initramfs, les charge en mémoire et démarre le noyau. GRUB et systemd-boot sont deux chargeurs d'amorçage courants. Le chargeur d'amorçage transmet aussi au noyau une **ligne de commande** : une liste de paramètres, comme le système de fichiers racine à utiliser. GRUB permet de les modifier au démarrage, et un système en marche les montre dans `/proc/cmdline`. Sur les systèmes EFI, le micrologiciel peut charger directement le noyau sans chargeur d'amorçage séparé, comme le note bootup(7).

## Le noyau et l'initramfs

Le noyau se décompresse, met en place la mémoire et le matériel de base, puis a besoin du **système de fichiers racine**. Le noyau ne peut pas toujours l'atteindre seul : les pilotes dont il a besoin peuvent être des modules, et la racine peut se trouver sur du RAID, du LVM, le réseau ou une partition chiffrée. Le chargeur d'amorçage charge donc aussi un **initramfs**, un système de fichiers racine initial en mémoire, parfois appelé « early user space » (espace utilisateur précoce). Il contient les outils et les modules nécessaires pour trouver et préparer la vraie racine. Quand c'est fait, le système **change de racine** : le vrai système de fichiers racine prend le relais, et le temporaire disparaît.

## Init, services et targets

Le noyau démarre ensuite le premier processus de l'espace utilisateur, **init**, qui a toujours le PID 1, le processus rencontré dans le chapitre sur les processus. Sur la plupart des distributions, c'est systemd. Il monte les systèmes de fichiers restants, détecte le reste du matériel et démarre les services sous forme d'unités. systemd travaille vers une **target par défaut**, en général un alias de `multi-user.target` (un système en mode texte) ou de `graphical.target` (avec une connexion graphique). L'ordre est : `sysinit.target`, puis `basic.target`, puis `multi-user.target` et `graphical.target`.

## Pratique : lire son propre démarrage

Lecture seule. Ces commandes ne changent rien.

```text
$ cat /proc/cmdline
$ ls /sys/firmware/efi
$ ls -ld /boot
$ ls /boot
$ uname -r
$ sudo dmesg | head -n 5
$ journalctl -b | head -n 5
```

`/proc/cmdline` montre la ligne de commande du noyau. `/sys/firmware/efi` n'existe que sur une machine démarrée par UEFI. `/boot` contient en général les fichiers du noyau et de l'initramfs, et leurs noms portent la version du noyau qu'affiche `uname -r`. `dmesg` affiche les messages du noyau depuis le démarrage (il peut demander `sudo`), et `journalctl -b` montre le journal du démarrage sur un système systemd. Vos sorties seront différentes, aucune n'est donc montrée.

Ne modifiez pas les fichiers du chargeur d'amorçage sur une machine dont vous dépendez. Une erreur à cet endroit peut la rendre impossible à démarrer ; le cours Arch Linux installe un chargeur d'amorçage dans une machine virtuelle.

## Sur le terrain : une chaîne de confiance

Chaque étape démarre la suivante, donc celui qui contrôle une étape précoce contrôle tout ce qui vient après. C'est pourquoi Secure Boot existe, et pourquoi ceux qui évaluent un système regardent le chemin de démarrage : qui peut écrire dans `/boot` et dans l'ESP, ce que contient la ligne de commande du noyau, et si l'initramfs est bien celui que la distribution a fabriqué. Ajoutez à votre `machine-card.txt` : votre mode de démarrage, la sortie de `cat /proc/cmdline`, et le propriétaire et les permissions de `/boot` d'après `ls -ld /boot`. N'utilisez que votre propre machine ou machine virtuelle.

## À retenir : le démarrage

- Les étapes sont le micrologiciel, le chargeur d'amorçage, le noyau avec l'initramfs, puis init comme PID 1 et les targets.
- UEFI remplace le BIOS ; il démarre depuis la partition système EFI (FAT) et fonctionne avec GPT ; Secure Boot vérifie les signatures.
- Le chargeur d'amorçage charge le noyau et l'initramfs et transmet la ligne de commande du noyau, visible dans `/proc/cmdline`.
- L'initramfs contient les pilotes et les outils nécessaires pour atteindre le vrai système de fichiers racine, puis le système change de racine.
- L'absence de `/sys/firmware/efi` suggère un mode BIOS (ou CSM).
- Chaque étape fait confiance à la précédente, ce qui fait du chemin de démarrage un sujet de sécurité.

```quiz
Quel ordre d'étapes est correct pour un démarrage normal de Linux ?
- [ ] Chargeur d'amorçage, micrologiciel, init, noyau
- [x] Micrologiciel, chargeur d'amorçage, noyau avec initramfs, init
- [ ] Noyau, micrologiciel, chargeur d'amorçage, init
> Le micrologiciel démarre en premier et passe la main à un chargeur d'amorçage, qui charge le noyau et l'initramfs ; le noyau démarre ensuite init comme PID 1.
```

```quiz
Pourquoi un initramfs est-il souvent nécessaire ?
- [ ] Pour stocker le répertoire personnel de l'utilisateur
- [x] Pour fournir les pilotes et les outils dont le noyau a besoin pour atteindre le vrai système de fichiers racine, par exemple sur du RAID, du LVM ou une partition chiffrée
- [ ] Pour remplacer le chargeur d'amorçage
> Le noyau ne peut souvent pas lire seul le vrai système de fichiers racine, donc une petite racine en mémoire le prépare, puis le système bascule sur la vraie racine.
```

```quiz
`cat /sys/firmware/efi/fw_platform_size` affiche « No such file or directory ». Qu'est-ce que cela suggère ?
- [ ] La machine a démarré en mode UEFI 64 bits
- [x] Le système a peut-être démarré en mode BIOS (ou CSM)
- [ ] Le disque utilise GPT
> Le fichier existe quand le système a démarré par UEFI et contient 64 ou 32. Sans lui, le système est peut-être en mode BIOS ou CSM.
```

```quiz
Que fait Secure Boot ?
- [ ] Il chiffre le système de fichiers racine
- [x] Il bloque les pilotes UEFI et les chargeurs d'amorçage qui n'ont pas de signature numérique acceptable
- [ ] Il empêche les utilisateurs de lancer sudo
> Secure Boot vérifie les signatures numériques de ce que charge le micrologiciel, ce qui protège les premières étapes du démarrage.
```

```flashcard
Qu'est-ce que la partition système EFI ?
---
La partition où une machine UEFI trouve les chargeurs d'amorçage et les autres applications UEFI. Elle est formatée en FAT, en général FAT32.
```

```flashcard
Quel processus démarre en premier dans l'espace utilisateur, et qui le démarre ?
---
init, toujours avec le PID 1, est démarré par le noyau. Sur la plupart des distributions, c'est systemd.
```

```explain
Avec vos propres mots : décrivez ce qui se passe entre l'appui sur le bouton d'alimentation et l'apparition d'une invite de connexion.
---
Le micrologiciel (BIOS ou UEFI) initialise le matériel et passe la main à un chargeur d'amorçage. Le chargeur d'amorçage charge en mémoire le noyau et un initramfs et transmet la ligne de commande du noyau. Le noyau démarre, et l'initramfs trouve et prépare le vrai système de fichiers racine, puis le système change de racine. Le noyau démarre init comme PID 1, en général systemd, qui monte les systèmes de fichiers restants et démarre les services nécessaires pour atteindre la target par défaut, puis l'invite de connexion apparaît.
```

```resources
- title: bootup(7), system bootup process
  url: https://man7.org/linux/man-pages/man7/bootup.7.html
  source: manpage
  kind: reference
  why: Les étapes d'un démarrage systemd dans l'ordre, la façon dont l'initrd passe la main au gestionnaire du système, et l'ordre de sysinit.target, basic.target et des targets par défaut. (En anglais.)
  checked: 2026-12-14
- title: Booting process of Linux
  url: https://en.wikipedia.org/wiki/Linux_boot_process
  source: wikipedia
  kind: tutorial
  why: Le même chemin raconté du micrologiciel à init, y compris le côté BIOS et MBR et le rôle de l'initramfs comme espace utilisateur précoce. (En anglais.)
  checked: 2026-12-14
- title: Initial ramdisk
  url: https://en.wikipedia.org/wiki/Initial_ramdisk
  source: wikipedia
  kind: reference
  why: Pourquoi une racine temporaire en mémoire est nécessaire (modules, RAID, LVM, chiffrement) et en quoi initrd et initramfs diffèrent dans le passage de relais. (En anglais.)
  checked: 2026-12-14
- title: UEFI
  url: https://en.wikipedia.org/wiki/Extensible_Firmware_Interface
  source: wikipedia
  kind: reference
  why: Ce qu'UEFI remplace, la partition système EFI, Secure Boot et le lien avec GPT. Lisez les premières sections. (En anglais.)
  checked: 2026-12-14
- title: LinuxBoot
  url: https://en.wikipedia.org/wiki/LinuxBoot
  source: wikipedia
  kind: detour
  why: Un projet qui remplace l'essentiel de l'étape des pilotes d'un micrologiciel UEFI par un noyau Linux, de sorte que le premier code exécuté est Linux. Il est né chez Google et est devenu un projet de la Linux Foundation en 2018. (En anglais.)
  checked: 2026-12-14
```
