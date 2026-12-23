# Le système de base : l'installer, mémoriser les montages, entrer dedans, nommer la machine

> Objectifs : dire ce que `pacstrap` met sur le nouveau disque et ce qu'il vous reste à choisir, expliquer pourquoi `genfstab` écrit des UUID dans `/etc/fstab`, utiliser `arch-chroot` et savoir pourquoi certains outils n'y fonctionnent pas, et régler le fuseau horaire, la locale et le nom d'hôte en modifiant des fichiers.
>
> Instantané : écrit d'après le guide d'installation de l'ArchWiki, révision 886382 (dernière modification le 28 septembre 2026), et les pages de manuel de pacstrap, genfstab et arch-chroot telles qu'elles ont été lues aux dates indiquées dans les ressources. Le guide en ligne a toujours raison : il donne les commandes exactes, qui ne sont pas recopiées ici parce qu'elles changent.

À la fin du chapitre 4, vous aviez un disque partitionné avec vos systèmes de fichiers montés sous `/mnt`. C'est une maison vide. Ce chapitre dresse les murs : les premiers paquets, le fichier qui se souvient de ce qui est monté où, et les premiers réglages qui rendent la machine vôtre. Il s'arrête avant que la machine puisse démarrer ; c'est le chapitre 6.

## Ce que pacstrap installe

`pacstrap` crée une nouvelle installation de système à partir de rien dans le répertoire que vous lui donnez, ici `/mnt`. Si vous ne nommez aucun paquet, il installe `base`. L'exemple du guide ajoute un noyau et des firmwares : `base`, `linux` et `linux-firmware`. Son manuel liste les options ; l'une d'elles mérite d'être connue, `-K`, qui initialise un trousseau de clés pacman vide dans le nouveau système, afin que les signatures de paquets puissent y être vérifiées (le chapitre 7 revient sur les signatures).

Deux choses surprennent les débutants.

**`base` n'est pas le système live.** Le guide le dit clairement : `base` n'inclut pas tous les outils de l'installation live, et **aucune configuration** de l'environnement live n'est reportée, sauf la liste des miroirs. La liste des miroirs est le fichier qui dit à pacman depuis quels serveurs télécharger ; le guide note que `pacstrap` la copie dans le nouveau système, elle vaut donc la peine d'être vérifiée avant de lancer la commande (le guide en ligne explique comment, y compris avec l'outil `reflector`).

**Vous choisissez le reste.** Le guide vous demande de passer cette liste en revue et d'installer ce dont vous avez besoin :

- un **noyau** de votre choix ;
- les mises à jour de **microcode** du processeur (`amd-ucode` ou `intel-ucode`), pour les correctifs de bogues matériels et de sécurité ;
- les **firmwares** des périphériques que `linux-firmware` ne couvre pas ;
- les utilitaires en espace utilisateur pour les **systèmes de fichiers** que vous utilisez (pour les créer et pour lancer `fsck`), et pour RAID ou LVM si vous les utilisez ;
- les logiciels de **réseau** : un gestionnaire de réseau ou un client DHCP, un logiciel d'authentification pour le Wi-Fi, ModemManager pour le haut débit mobile ;
- un **éditeur de texte en console**, par exemple `nano`, parce que vous modifierez des fichiers de configuration depuis la console ;
- les paquets pour lire la documentation : `man-db`, `man-pages` et `texinfo`.

Le guide ajoute une astuce : la première sélection n'a besoin de contenir que ce qui est nécessaire pour démarrer, et tout le reste peut être installé ou remplacé plus tard. Dans une machine virtuelle, le microcode et les firmwares peuvent être omis complètement ; dans un conteneur, même le noyau peut l'être. Pour la VM du chapitre 2, un noyau, un gestionnaire de réseau, un éditeur et les paquets de manuel forment une première liste raisonnable. La choisir vous-même est le but de l'exercice : chaque paquet que vous nommez est un paquet que vous savez expliquer.

## Mémoriser les montages : genfstab

Les montages que vous avez faits au chapitre 4 disparaissent au prochain démarrage. Un système a besoin d'un fichier qui dit quels systèmes de fichiers monter, où et comment : `/etc/fstab`. `genfstab` l'écrit pour vous. Son manuel dit qu'il affiche les systèmes de fichiers qu'il détecte sous un point de montage, au format fstab, sur la **sortie standard** ; il n'écrit rien lui-même. C'est pourquoi le guide redirige sa sortie vers le fichier du nouveau système, avec l'option `-U` pour nommer chaque système de fichiers par son **UUID**.

Pourquoi des UUID ? Un nom comme `/dev/sda2` dépend de l'ordre dans lequel le noyau trouve les disques, et cet ordre peut changer quand vous ajoutez un disque ou une clé USB. Un UUID est écrit dans le système de fichiers à sa création et le suit. Le guide appelle cela le nommage persistant des périphériques de type bloc.

Deux habitudes en découlent :

1. **Regardez le résultat.** Le guide dit de vérifier le fichier et de le corriger en cas d'erreur. Attendez-vous à une ligne par système de fichiers monté et une pour le swap, si vous l'avez activé.
2. **La redirection ajoute.** La commande du guide utilise `>>`, qui ajoute à la fin d'un fichier. La lancer deux fois écrit chaque ligne deux fois, car c'est ce que signifie ajouter. Si vous répétez l'étape, regardez d'abord le fichier.

## Entrer dedans : arch-chroot

Jusqu'ici, chaque commande s'exécutait dans le système live et visait `/mnt`. Pour travailler **en tant que** nouveau système, vous changez de racine pour y entrer. `chroot` fait qu'un répertoire ressemble à `/` pour un programme. `arch-chroot` l'enveloppe et, selon son manuel, s'assure que les fonctionnalités importantes sont disponibles : il monte `/dev`, `/proc` et les autres systèmes de fichiers d'API, et il expose le `resolv.conf` du système live pour que la résolution de noms fonctionne, sauf demande contraire. Le guide le lance avec `-S`, qui, d'après le manuel, démarre un service systemd transitoire et laisse le gestionnaire de services s'occuper de l'espace de noms et du chroot.

Gardez en tête où vous êtes : une commande tapée dans le chroot agit sur le nouveau système, et la même commande tapée dehors agit sur le système live. `exit` (ou Ctrl+d) vous ramène au système live.

Une note du guide explique une règle pour la section suivante : certains outils systemd, comme `hostnamectl`, `localectl` et `timedatectl`, **ne peuvent pas être utilisés dans un chroot**, parce qu'ils ont besoin d'une connexion active au bus système. C'est pourquoi le guide règle le fuseau horaire, la langue et le nom d'hôte en créant ou en modifiant des fichiers plutôt qu'en appelant ces outils.

## La configuration, ce sont des fichiers

Vous avez rencontré cette idée dans le cours Linux : l'état d'un système de type Unix est surtout fait de fichiers texte que vous pouvez lire. Régler la machine, c'est en écrire quelques-uns.

**L'heure.** Le fuseau horaire est un **lien symbolique** : `/etc/localtime` pointe vers un fichier sous `/usr/share/zoneinfo/`, nommé par région et lieu (le modèle du guide est `Area/Location`). Ensuite `hwclock --systohc` écrit l'heure du système dans l'horloge matérielle et génère `/etc/adjtime`. Le guide précise que cela suppose que l'horloge matérielle est réglée sur UTC. Pour garder l'horloge exacte dans le temps, mettez en place un client de temps réseau comme `systemd-timesyncd`.

**Langue et région.** Deux étapes. D'abord `/etc/locale.gen` : décommentez les locales UTF-8 que vous voulez et lancez `locale-gen` pour les construire. Une locale est un ensemble de règles pour les dates, la monnaie, les séparateurs décimaux et le texte. Ensuite `/etc/locale.conf`, qui définit la variable `LANG`. Si vous avez changé la disposition du clavier de la console au chapitre 3, rendez-la permanente dans `/etc/vconsole.conf` avec la variable `KEYMAP`.

**Le nom.** `/etc/hostname` contient le nom de la machine sur une ligne. Le guide renvoie à la RFC 1178 pour des conseils et à hostname(7) pour les règles : 1 à 63 caractères, des minuscules `a` à `z`, des chiffres et `-`, sans commencer par `-`. Choisissez un nom que vous savez taper : vous le verrez dans chaque invite.

**Le réseau.** Le guide vous demande de terminer la configuration réseau du nouveau système : installer un logiciel adapté, le configurer si besoin et activer son unité systemd pour qu'il démarre au boot. Le réseau de l'environnement live a disparu ; le système installé démarre sans réseau tant que vous n'en avez pas mis un en place. Le chapitre 7 réutilise cette connexion.

## Pratique : le système de base, puis relisez-le

Dans la VM, avec le guide en ligne ouvert à *Install essential packages* et *Configure the system*, écrivez vos choix avant de taper :

```text
Packages:  kernel ...   microcode ...   firmware ...
           network ...  editor ...      manuals ...
Time:      Area/Location ...
Locale:    LANG=...   (and the line you uncommented in locale.gen)
Hostname:  ...
```

Construisez-le en suivant le guide jusqu'à l'étape du réseau comprise, mais **arrêtez-vous avant** l'initramfs, le mot de passe root et le chargeur d'amorçage. Puis relisez chaque fichier au lieu de lui faire confiance :

```text
# cat /mnt/etc/fstab                   (from the live system)
# readlink /etc/localtime              (inside the chroot)
# grep -v '^#' /etc/locale.gen
# cat /etc/locale.conf /etc/hostname
```

Comparez avec votre plan : une ligne fstab par système de fichiers avec des UUID, un lien vers votre fuseau horaire, seules vos locales choisies décommentées, et votre nom d'hôte sur une ligne.

Erreurs courantes : lancer `genfstab` deux fois ; oublier `locale-gen` après avoir modifié `locale.gen` ; taper un nom d'hôte avec un tiret bas ou des majuscules ; et quitter le chroot trop tôt, puis modifier `/etc/...` du système live au lieu de `/mnt/etc/...`.

## Sur le terrain : les fichiers qui décrivent une machine

Trois petits fichiers que vous venez d'écrire en disent long sur un système : `/etc/hostname` son nom, `/etc/localtime` le fuseau horaire dans lequel son horloge est lue, et `/etc/fstab` la façon dont ses disques sont organisés. Un administrateur les lit pour savoir sur quoi il se connecte ; quiconque lit des horodatages a besoin du fuseau horaire pour les interpréter. La même habitude, lire la configuration d'un système avant d'y toucher, est le premier geste de l'administration, du travail de sécurité et de la réponse aux incidents.

Sur votre propre machine, en lecture seule : ajoutez à `machine-card.txt` le nom d'hôte, la cible de `/etc/localtime` et le nombre de lignes de `/etc/fstab` qui ne sont pas des commentaires. Ne changez rien, et ne faites de même sur les systèmes d'autres personnes que si vous en avez la permission.

## Points clés : le système de base

- `pacstrap` construit un système à partir de rien dans `/mnt` ; `base` seul est minimal, et vous choisissez le noyau, le microcode, les firmwares, les outils de systèmes de fichiers, le réseau, l'éditeur et les manuels.
- Rien de la configuration live ne se reporte, sauf la liste des miroirs.
- `genfstab` affiche ; c'est la redirection qui écrit. `-U` nomme les systèmes de fichiers par UUID, qui ne change pas quand l'ordre des disques change. Vérifiez le fichier et n'ajoutez pas deux fois.
- `arch-chroot` fait du nouveau système la racine de travail, avec `/dev`, `/proc` et la résolution de noms disponibles.
- Les outils qui ont besoin du bus système (`timedatectl`, `localectl`, `hostnamectl`) ne fonctionnent pas dans un chroot : ces réglages se font donc en modifiant des fichiers.
- Le fuseau horaire est un lien symbolique, une locale demande `locale-gen`, et un nom d'hôte obéit à des règles simples.
- Relisez chaque fichier avant de continuer.

```quiz
Pourquoi le guide lance-t-il genfstab avec l'option -U ?
- [ ] Pour raccourcir la sortie
- [x] Pour identifier les systèmes de fichiers par UUID, qui reste le même quand l'ordre des disques change
- [ ] Pour démonter les systèmes de fichiers après l'écriture du fichier
> Les noms de périphériques comme /dev/sda2 dépendent de l'ordre de détection. Un UUID est écrit dans le système de fichiers et le suit. Le guide décrit le résultat comme un nommage persistant des périphériques de type bloc.
```

```quiz
Vous avez lancé deux fois la commande genfstab avec >> par erreur. Quel est le résultat probable ?
- [ ] Rien : genfstab refuse d'écrire deux fois
- [ ] La seconde exécution écrase la première
- [x] Chaque ligne apparaît deux fois dans /mnt/etc/fstab, parce que >> ajoute
> genfstab se contente d'afficher. L'opérateur de redirection >> ajoute à la fin du fichier, donc répéter la commande répète les lignes. Lisez le fichier et supprimez les doublons.
```

```quiz
Pourquoi le guide règle-t-il le fuseau horaire, la locale et le nom d'hôte en modifiant des fichiers plutôt qu'avec timedatectl, localectl et hostnamectl ?
- [ ] Ces outils ne sont pas installés dans l'image live
- [ ] Les fichiers sont toujours plus rapides à modifier
- [x] Ces outils ont besoin d'une connexion active au bus système, qu'un chroot n'a pas
> La note du guide dit que certains outils systemd ne peuvent pas être utilisés dans un chroot pour cette raison. Les fichiers qu'ils modifieraient sont les mêmes que ceux que vous éditez à la main.
```

```quiz
En quoi consiste le réglage du fuseau horaire dans /etc/localtime ?
- [ ] Un fichier texte contenant le nom du fuseau horaire
- [x] Un lien symbolique vers un fichier sous /usr/share/zoneinfo/
- [ ] Une copie de l'horloge matérielle
> Le guide le crée avec ln -sf en pointant vers /usr/share/zoneinfo/Area/Location. Un lien symbolique signifie que les vraies données restent à un seul endroit et que le système les lit de là.
```

```flashcard
Qu'installe pacstrap quand on ne lui donne aucun nom de paquet, et qu'ajoute le guide dans son exemple ?
---
Il installe base. L'exemple du guide ajoute un noyau et des firmwares : base, linux et linux-firmware. Tout le reste (microcode, outils de systèmes de fichiers, réseau, éditeur, manuels) se choisit dans la liste du guide.
```

```flashcard
Quels trois fichiers contiennent le nom d'hôte, le fuseau horaire et les montages de disques d'un système installé ?
---
/etc/hostname (le nom), /etc/localtime (un lien symbolique vers /usr/share/zoneinfo) et /etc/fstab (quoi monter au démarrage, par UUID).
```

```explain
Avec vos propres mots : pourquoi relisez-vous /etc/fstab, /etc/localtime et les fichiers de locale après les avoir écrits, au lieu de supposer que les commandes ont fonctionné ?
---
Chaque étape modifie un fichier dont la machine dépendra au démarrage, et une erreur comme une ligne fstab dupliquée, un locale-gen oublié ou un lien vers le mauvais fuseau ne se voit pas tout de suite, quand elle est plus difficile à trouver. Relire le fichier immédiatement, pendant que je sais ce que je voulais faire, transforme une inquiétude vague en vérification rapide et garde l'erreur dans le chapitre où je l'ai faite.
```

```resources
- title: Installation guide, ArchWiki
  url: https://wiki.archlinux.org/title/Installation_guide
  source: archwiki
  kind: reference
  why: Les sections « Install essential packages » et « Configure the system » contiennent les commandes exactes, la liste de paquets et les notes citées dans ce chapitre. Gardez-le ouvert dans une seconde fenêtre ; il l'emporte sur ce chapitre. (En anglais.)
  checked: 2026-12-14
- title: pacstrap(8), install packages to the specified new root directory
  url: https://man.archlinux.org/man/pacstrap.8
  source: manpage
  kind: reference
  why: Ce que fait pacstrap, l'installation de base par défaut, et des options comme -K, -c, -G, -M et -i. (En anglais.)
  checked: 2026-12-17
- title: genfstab(8), generate output suitable for addition to an fstab file
  url: https://man.archlinux.org/man/genfstab.8
  source: manpage
  kind: reference
  why: Ce que genfstab affiche et les options pour nommer les systèmes de fichiers par UUID, étiquette ou identifiants de partition. (En anglais.)
  checked: 2026-12-17
- title: arch-chroot(8), enhanced chroot command
  url: https://man.archlinux.org/man/arch-chroot.8
  source: manpage
  kind: reference
  why: Ce qu'arch-chroot ajoute à chroot, et ce que font ses options -S, -N, -u et -r. (En anglais.)
  checked: 2026-12-17
- title: Chroot
  url: https://en.wikipedia.org/wiki/Chroot
  source: wikipedia
  kind: detour
  why: D'où vient chroot (il date de la Version 7 d'Unix, et une source dit qu'il a été ajouté pour tester le système d'installation et de construction), et pourquoi ce n'est pas une frontière de sécurité face à un utilisateur root déterminé. (En anglais.)
  checked: 2026-11-30
```
