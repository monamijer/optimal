# Démarrer : initramfs, chargeur d'amorçage et premier redémarrage

> Objectifs : dire ce qu'est un initramfs et quand le reconstruire, définir le mot de passe root, expliquer ce qu'un chargeur d'amorçage doit faire sur une machine UEFI, installer GRUB et générer sa configuration depuis le chroot, et reconnaître les deux invites de GRUB que vous voyez quand quelque chose ne va pas.
>
> Instantané : écrit d'après le guide d'installation de l'ArchWiki, révision 886382 (dernière modification le 28 septembre 2026), la page GRUB de l'ArchWiki (dernière modification le 20 novembre 2026) et les pages de manuel de mkinitcpio et grub-install telles qu'elles ont été lues aux dates indiquées dans les ressources. Les pages en ligne ont toujours raison : elles donnent les commandes exactes, qui ne sont pas recopiées ici parce qu'elles changent.

Le chapitre 5 vous a laissé dans le chroot avec un système configuré mais qui ne peut pas démarrer. Trois choses restent à faire avant le premier redémarrage : l'image de démarrage précoce (l'initramfs), un moyen de se connecter, et un programme que le firmware peut lancer et qui trouvera le noyau. Le cours Linux a expliqué la chaîne au chapitre 9 : firmware, chargeur d'amorçage, noyau avec initramfs, init. Vous construisez maintenant le milieu de cette chaîne.

## L'initramfs : un petit système qui lance le grand

Le noyau doit atteindre votre système de fichiers racine, et l'atteindre peut exiger des pilotes ou des outils qui se trouvent sur ce système de fichiers même : un module de système de fichiers, RAID, LVM ou un déchiffrement. L'**initramfs** (initial RAM filesystem, système de fichiers initial en mémoire) résout ce problème. Le manuel de `mkinitcpio` le décrit comme la création d'un environnement de disque mémoire initial pour démarrer le noyau Linux : pour l'essentiel, un très petit environnement d'espace utilisateur précoce qui charge des modules du noyau et prépare les choses avant de passer la main à init. Le manuel cite des fonctionnalités que cela rend possibles, comme les systèmes de fichiers racine chiffrés et la racine sur RAID logiciel.

Sur Arch, vous le construisez rarement à la main à l'installation. Le guide dit que créer un nouvel initramfs n'est généralement pas nécessaire, parce que `mkinitcpio` a déjà tourné quand le paquet du noyau a été installé par `pacstrap`. Vous le reconstruisez quand sa configuration change :

- pour **LVM, le chiffrement du système ou RAID**, vous modifiez `mkinitcpio.conf(5)` et recréez l'image ;
- si vous avez **changé la disposition par défaut du clavier de la console** (le `/etc/vconsole.conf` du chapitre 5), il suffit de recréer l'image.

La recréer tient en une commande, `mkinitcpio -P` : le manuel dit que `-P` (`--allpresets`) traite tous les préréglages de `/etc/mkinitcpio.d`. Un **préréglage** (preset) dit quel noyau et quelle image construire. C'est une étape de construction dont le résultat est un fichier que le chargeur d'amorçage chargera.

## Le mot de passe root

L'étape suivante du guide consiste à définir un mot de passe pour `root` afin de pouvoir effectuer des actions d'administration après le redémarrage. Il en demande un sûr. Le chapitre 7 crée un utilisateur ordinaire et utilise `sudo` pour que vous ne travailliez pas en root toute la journée ; d'ici là, c'est le seul compte.

## Ce qu'un chargeur d'amorçage doit faire sur une machine UEFI

Le chapitre 4 vous a donné une partition système EFI, et le chapitre 3 a vérifié le mode de démarrage. Le chargeur d'amorçage est le programme, stocké sur cette partition, que le firmware démarre. Son travail, en une phrase : trouver le noyau et l'initramfs, les charger, passer au noyau sa ligne de commande, et démarrer le noyau.

Le guide dit de choisir un chargeur d'amorçage adapté à votre schéma de partitionnement et de comparer les options dans la page *Arch boot process*. Ce cours utilise **GRUB**, qui a sa propre page détaillée sur l'ArchWiki. D'autres chargeurs d'amorçage existent, et le choix n'est pas définitif : la page GRUB a même une section de suppression pour le remplacer.

Deux faits de la page GRUB déterminent l'installation :

1. **Démarrez le support d'installation en mode UEFI**, comme le chapitre 3 l'a vérifié. Sinon `efibootmgr`, l'outil qui écrit l'entrée de démarrage dans le stockage de variables du firmware (la **NVRAM**), ne peut pas ajouter l'entrée GRUB. L'installation sur le chemin de démarrage de secours fonctionne quand même en mode BIOS, parce qu'elle ne touche pas à la NVRAM.
2. **Lancez l'installation depuis le système qui contiendra GRUB.** Si vous avez démarré depuis l'environnement live, cela signifie être dans le chroot. La page dit aussi que si `grub-mkconfig` échoue dans un chroot avec une erreur `grub-probe` à propos d'un chemin canonique, il faut utiliser `arch-chroot`.

## Installer GRUB : deux tâches différentes

GRUB a besoin de deux paquets : `grub` lui-même et `efibootmgr`. Puis deux tâches distinctes, et l'avertissement de la page concerne leur confusion :

**Première tâche : installer le programme.** Avec l'ESP montée (dans ce cours sur `/boot`, donc partout où la page écrit `esp`, vous écrivez `/boot`), `grub-install` copie l'application EFI `grubx64.efi` dans un répertoire nommé d'après un **identifiant de chargeur d'amorçage** sous `EFI/` sur l'ESP, et installe ses modules dans `/boot/grub/x86_64-efi/`. L'identifiant, `GRUB` dans l'exemple de la page, est aussi le nom qui apparaît dans le menu de démarrage du firmware. Le manuel de `grub-install` décrit les options que vous verrez dans la page en ligne : `--target` (la plateforme, `x86_64-efi` est sa valeur par défaut), `--efi-directory` (la racine de l'ESP), `--bootloader-id`, et `--removable` (le périphérique d'installation est amovible). La page ajoute une règle pratique : certaines cartes mères ne gèrent pas un identifiant qui contient des espaces.

**Seconde tâche : générer la configuration.** `grub-mkconfig` écrit `/boot/grub/grub.cfg`, le fichier que GRUB lit à chaque démarrage. L'avertissement de la page est net : pensez à générer le fichier de configuration principal après avoir finalisé la configuration, **sinon votre système ne sera pas dans le menu de GRUB.** Il construit le fichier à partir de `/etc/default/grub` et des scripts de `/etc/grub.d/`, et il détecte le système de fichiers racine du système sur lequel vous avez démarré ou dans lequel vous êtes en chroot, ce qui explique la règle du chroot ci-dessus. Par défaut, il ajoute une entrée de menu pour chaque noyau Arch installé.

Deux habitudes en découlent :

- **Relancez `grub-mkconfig` chaque fois que les noyaux ou les réglages changent** : après avoir installé ou supprimé un noyau, et après avoir modifié `/etc/default/grub`.
- **Connaissez la solution de secours.** `grub-install` essaie aussi de créer une entrée dans le gestionnaire de démarrage du firmware. La page dit que cela peut échouer si les entrées de démarrage sont pleines, ou si le firmware empêche de modifier l'ordre de démarrage (certains firmwares de ThinkPad ont un réglage « Boot Order Lock »). Son option `--removable` installe GRUB sur le chemin par défaut du firmware (`EFI/BOOT/BOOTX64.EFI`), ce que certaines cartes de bureau exigent et qui survit à une mise à jour du firmware qui efface les entrées.

## Redémarrer, et ce que vous voyez en cas d'échec

Les dernières étapes du guide : quitter le chroot avec `exit` ou Ctrl+d, éventuellement démonter tout ce qui est sous `/mnt` avec `umount -R /mnt` (un message « busy » vous dit quelle partition est encore utilisée), puis `reboot`, retirer le support d'installation et se connecter en `root`.

Si GRUB démarre mais ne peut pas terminer, il vous laisse dans un shell au lieu d'un menu, et **l'invite** que vous obtenez dit la gravité du problème :

- `grub>` est le shell normal. GRUB a trouvé le disque mais a eu un problème pour lire le menu.
- `grub rescue>` est le shell de secours, un sous-ensemble restreint avec bien moins de fonctionnalités. La page dit d'essayer de charger le module `normal` et de démarrer le shell normal, et donne une suite de trois commandes pour cela. Elle cite aussi deux causes habituelles d'arrivée ici sans message d'erreur : un `grub.cfg` manquant ou mal placé, ou une partition de démarrage qui a changé après l'installation de GRUB.

La page liste plusieurs causes d'un message déroutant, `unknown filesystem`. L'une d'elles est une fonctionnalité de système de fichiers que GRUB ne prend pas en charge : l'avertissement de la page est que les systèmes de fichiers peuvent recevoir de nouvelles fonctionnalités que GRUB ne gère pas encore, ce qui les rend inadaptés à `/boot` sauf si ces fonctionnalités sont désactivées ; une partition `/boot` séparée avec un système de fichiers universellement pris en charge comme FAT32 l'évite. Votre disposition du chapitre 4 le fait déjà, puisque l'ESP est en FAT32.

## Pratique : terminer l'installation et lire le démarrage

Dans la VM, avec le guide en ligne à *Initramfs*, *Root password*, *Boot loader* et *Reboot*, et la page GRUB à *UEFI systems*, planifiez d'abord :

```text
Initramfs:   rebuild needed?  yes / no  (why)
Root:        password set    yes / no
Packages:    grub  efibootmgr
Identifier:  GRUB   (no spaces)
ESP mount:   /boot
After:       grub-install done  ->  grub-mkconfig done
```

Faites-le dans le chroot, puis redémarrez et connectez-vous. Relisez le démarrage au lieu de lui faire confiance :

```text
# cat /proc/cmdline
# ls /sys/firmware/efi
# findmnt /boot
# efibootmgr
```

Attendez-vous à la ligne de commande du noyau que GRUB a transmise, à un répertoire qui n'existe qu'après un démarrage UEFI, à votre ESP montée sur `/boot`, et à une entrée nommée d'après votre identifiant. Si vous atterrissez plutôt dans un shell GRUB, notez quelle invite c'est et laquelle des causes ci-dessus correspond, puis redémarrez l'image live pour réparer : le chapitre 9 en fait une routine.

Erreurs courantes : lancer `grub-install` hors du chroot ; sauter `grub-mkconfig` ; démarrer l'image live en mode BIOS et se demander pourquoi aucune entrée n'est écrite ; laisser le support d'installation attaché ; et oublier l'étape du mot de passe root.

## Sur le terrain : la première chose qui s'exécute est un choix que vous avez fait

Tout ce qui suit le chargeur d'amorçage lui fait confiance, ce qui explique pourquoi les sections Secure Boot du guide s'accompagnent d'avertissements. La page GRUB dit qu'une mauvaise configuration du Secure Boot peut rendre un système impossible à démarrer, et que charger des modules inutiles dans votre chargeur d'amorçage peut présenter un risque de sécurité. Les omettre est une habitude de sécurité, pas seulement de l'ordre.

La même chaîne est ce que vous inspectez de l'autre côté. Quand une machine ne démarre pas, ou que son intégrité est douteuse, vous travaillez depuis un système séparé et vous lisez l'ESP, `grub.cfg` et l'initramfs, au lieu de faire confiance au démarrage de la machine elle-même.

Sur votre propre machine, en lecture seule : ajoutez à `machine-card.txt` si `/sys/firmware/efi` existe, les entrées de chargeur d'amorçage que liste `efibootmgr` (lancez-le sans options), et le système de fichiers de `/boot`. Ne changez rien.

## Points clés : démarrer le nouveau système

- L'initramfs est une petite image d'espace utilisateur précoce qui permet au noyau d'atteindre le système de fichiers racine ; `mkinitcpio -P` reconstruit tous les préréglages.
- Reconstruisez-le après avoir modifié `mkinitcpio.conf` (LVM, chiffrement, RAID) ou la disposition du clavier de la console ; sinon, l'installation du noyau l'a déjà fait.
- Définissez le mot de passe root avant le redémarrage.
- En UEFI, démarrez le support live en mode UEFI, installez `grub` et `efibootmgr`, et lancez `grub-install` depuis le chroot.
- Installer GRUB et générer `grub.cfg` sont deux tâches distinctes ; sans `grub-mkconfig`, votre système n'est pas dans le menu. Relancez-le après un changement de noyau ou de réglages.
- `--removable` installe sur le chemin par défaut du firmware, une solution de secours quand les entrées ne tiennent pas.
- `grub>` et `grub rescue>` sont deux niveaux de gravité différents ; réparez depuis l'image live.

```quiz
Vous avez lancé grub-install avec succès mais sauté grub-mkconfig. Que prévient la page GRUB qu'il arrivera ?
- [ ] La machine ne s'allumera pas
- [x] Votre système d'exploitation ne sera pas dans le menu de GRUB
- [ ] Le firmware supprimera l'ESP
> L'avertissement de la page : pensez à générer le fichier de configuration principal après avoir finalisé la configuration, sinon votre système ne sera pas dans le menu de GRUB. Installer le programme et générer la configuration sont deux tâches distinctes.
```

```quiz
Pourquoi le guide dit-il de lancer grub-install et grub-mkconfig depuis le chroot ?
- [ ] Parce qu'ils n'existent que dans le nouveau système et pas dans le système live
- [x] Parce qu'ils doivent s'exécuter depuis le système où GRUB sera installé, et que grub-mkconfig détecte le système de fichiers racine du système dans lequel il s'exécute
- [ ] Parce que le chroot a plus d'espace disque
> La page GRUB dit de lancer l'installation depuis le système dans lequel GRUB sera le chargeur d'amorçage, et que la configuration générée s'appuie sur le système démarré ou dans lequel on est en chroot.
```

```quiz
Vous avez démarré par erreur le support live en mode BIOS. Que dit la page GRUB de l'installation pour l'UEFI ?
- [ ] Tout fonctionne pareil
- [x] efibootmgr ne peut pas ajouter l'entrée GRUB au firmware, mais l'installation sur le chemin de démarrage de secours fonctionne quand même
- [ ] GRUB refuse complètement de s'installer
> La page dit que démarrer en mode UEFI compte parce que sinon efibootmgr ne peut pas ajouter l'entrée. L'installation sur le chemin de secours fonctionne quand même en mode BIOS parce qu'elle ne touche pas à la NVRAM.
```

```quiz
Après le redémarrage, vous voyez « grub rescue> ». Qu'est-ce que cela signifie par rapport à « grub> » ?
- [ ] Les deux sont le même shell avec des couleurs différentes
- [ ] Le noyau a paniqué
- [x] Le shell de secours est un sous-ensemble restreint du shell normal, signe d'un problème plus grave comme un grub.cfg manquant
> La page décrit grub> comme le shell normal et grub rescue> comme un sous-ensemble restreint utilisé en cas de problème plus grave, par exemple quand GRUB ne trouve pas les fichiers requis.
```

```flashcard
Quelles sont les deux tâches distinctes d'une installation de GRUB en UEFI, et quel outil fait chacune ?
---
Installer le programme sur la partition système EFI (grub-install, qui essaie aussi d'ajouter une entrée de démarrage au firmware via efibootmgr), et générer sa configuration, /boot/grub/grub.cfg (grub-mkconfig). Sautez la seconde et votre système n'est pas dans le menu.
```

```flashcard
Quand reconstruisez-vous l'initramfs avec mkinitcpio -P ?
---
Quand mkinitcpio.conf change (LVM, chiffrement du système, RAID) ou quand la disposition du clavier de la console change. Sinon, il a déjà été construit à l'installation du paquet du noyau.
```

```explain
Avec vos propres mots : pourquoi « installer le chargeur d'amorçage » et « générer sa configuration » sont-ils deux étapes, et que vérifiez-vous après le redémarrage pour savoir que les deux ont fonctionné ?
---
Installer place le programme là où le firmware peut le démarrer et enregistre une entrée ; la configuration dit quel noyau et quel initramfs charger, donc sans elle GRUB démarre mais n'a rien dans son menu. Après le redémarrage, je lis /proc/cmdline pour voir ce que GRUB a passé au noyau, /sys/firmware/efi pour confirmer un démarrage UEFI, findmnt /boot pour voir l'ESP, et efibootmgr pour voir l'entrée, afin de savoir si le firmware l'a trouvée ou si seul le chemin de secours l'a fait.
```

```resources
- title: Installation guide, ArchWiki
  url: https://wiki.archlinux.org/title/Installation_guide
  source: archwiki
  kind: reference
  why: Les sections « Initramfs », « Root password », « Boot loader » et « Reboot » contiennent les étapes exactes et les notes résumées ici. Gardez-le ouvert dans une seconde fenêtre ; il l'emporte sur ce chapitre. (En anglais.)
  checked: 2026-12-14
- title: GRUB, ArchWiki
  url: https://wiki.archlinux.org/title/GRUB
  source: archwiki
  kind: reference
  why: Les étapes d'installation UEFI, l'avertissement sur la génération de la configuration, le chemin de démarrage de secours, les deux shells GRUB et les sections de dépannage. Ses sections sur le Secure Boot et /boot chiffré dépassent ce chapitre. (En anglais.)
  checked: 2026-12-17
- title: mkinitcpio(8), create an initial ramdisk environment
  url: https://man.archlinux.org/man/mkinitcpio.8.en
  source: manpage
  kind: reference
  why: Ce qu'est un disque mémoire initial dans les mots du manuel, et les options -P (tous les préréglages), -p (un préréglage), -k (un autre noyau) et -g (écrire une image dans un fichier). (En anglais.)
  checked: 2026-12-17
- title: grub-install(8), install GRUB on your drive
  url: https://man.archlinux.org/man/grub-install.8.en
  source: manpage
  kind: reference
  why: Les plateformes cibles, --efi-directory, --bootloader-id, --removable, --no-nvram et --boot-directory, chacune avec son sens en une ligne. (En anglais.)
  checked: 2026-11-21
- title: GRUB history, GNU GRUB manual
  url: https://www.gnu.org/savannah-checkouts/gnu/grub/manual/grub/html_node/History.html
  source: other
  kind: detour
  why: Pourquoi GRUB existe : il est né en 1995 pour démarrer GNU Hurd, a été conçu autour de la Multiboot Specification, et a été réécrit au début des années 2000 sous le nom de GRUB 2 quand la conception d'origine n'a plus suivi. (En anglais.)
  checked: 2026-12-17
```
