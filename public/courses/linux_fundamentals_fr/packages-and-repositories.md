# Installer des logiciels de façon gérée

> Objectifs : expliquer ce qu'est un paquet, un dépôt et une dépendance, traduire une tâche entre apt, dnf et pacman, et dire pourquoi les signatures des paquets comptent.

## Pourquoi les paquets existent

Sous Linux, un logiciel est un ensemble de fichiers répartis dans l'arborescence : les programmes à un endroit, la configuration dans `/etc`, la documentation ailleurs, plus les autres logiciels dont il a besoin pour fonctionner. Un **paquet** regroupe ces fichiers avec des métadonnées : un nom, une version et une liste de **dépendances**, les autres paquets dont il a besoin. Un **gestionnaire de paquets** installe les paquets, les met à jour, les supprime, et tient une base de données qui dit quels fichiers appartiennent à quel paquet. Le manuel de pacman le dit simplement : il « tracks installed packages on a Linux system » (suit les paquets installés sur un système Linux).

Cette base de données est ce qui sépare un système géré d'un tas de fichiers. Elle permet de répondre à « quel paquet possède ce fichier ? », « qu'est-ce qui est installé ? » et « qu'est-ce qui doit être mis à jour ? », et de supprimer un logiciel sans en laisser les morceaux derrière soi.

## Les dépôts

Les paquets viennent de **dépôts** : des serveurs qui détiennent les paquets avec un index qui les liste. Vous indiquez à votre gestionnaire de paquets quels dépôts utiliser :

- **apt** (Debian, Ubuntu) lit ses sources comme décrit dans `sources.list(5)`.
- **dnf** (Fedora et ses apparentées) lit les définitions de dépôts dans `/etc/yum.repos.d/`, avec ses réglages principaux dans `/etc/dnf/dnf.conf`.
- **pacman** (Arch Linux) lit `/etc/pacman.conf`. Sa section `[options]` contient les réglages globaux et chacune des autres sections est un dépôt, avec une ligne `Server` qui donne l'URL où se trouvent la base de données, les paquets et les signatures.

Comme le gestionnaire travaille à partir d'une copie locale de chaque index, la première étape de tout changement est de **rafraîchir** l'index. C'est là que les trois outils diffèrent le plus par leur vocabulaire, comme le montre le tableau.

## La même tâche dans trois outils

| Tâche | apt (Debian, Ubuntu) | dnf (famille Fedora) | pacman (Arch) |
|---|---|---|---|
| Rafraîchir les informations sur les paquets | `apt update` | `dnf makecache` | `pacman -Sy` |
| Mettre à jour tous les paquets installés | `apt upgrade` | `dnf upgrade` | `pacman -Su` |
| Installer un paquet | `apt install pkg` | `dnf install pkg` | `pacman -S pkg` |
| Supprimer un paquet | `apt remove pkg` | `dnf remove pkg` | `pacman -R pkg` |
| Supprimer aussi les dépendances dont plus personne n'a besoin | `apt autoremove` | `dnf autoremove` | `pacman -Rs pkg` |
| Chercher | `apt search word` | `dnf search word` | `pacman -Ss word` |
| Afficher les détails | `apt show pkg` | `dnf info pkg` | `pacman -Si pkg` (dépôt) ou `pacman -Qi pkg` (installé) |
| Lister ce qui est installé | `apt list --installed` | `dnf list --installed` | `pacman -Q` |
| Quel paquet fournit un fichier | | `dnf provides /path` | `pacman -F /path` (ou `pacman -Qo /path` s'il est installé) |

Lisez-le avec ces précautions :

- **Les noms sont des pièges.** Dans apt, `update` ne fait que télécharger les informations sur les paquets, et `upgrade` s'en sert pour installer les mises à jour disponibles. `apt upgrade` ne supprime jamais un paquet installé ; `apt full-upgrade` peut le faire, quand c'est nécessaire pour mettre à jour tout le système.
- **pacman utilise des opérations.** `-S` (sync) installe depuis les dépôts, `-R` supprime, `-Q` interroge ce qui est installé, `-U` installe un fichier de paquet, `-F` interroge la base de données des fichiers. Les lettres minuscules après l'opération la précisent. Le manuel dit que `-y` « should typically be used each time you use `-u` » (devrait en général être utilisé chaque fois que vous utilisez `-u`), ce qui explique pourquoi les utilisateurs d'Arch lancent `pacman -Syu` : rafraîchir et mettre à jour en une étape.
- **La suppression diffère.** `apt remove` conserve les petits fichiers de configuration et `apt purge` les supprime. `dnf remove` supprime aussi les paquets qui dépendent de celui que vous supprimez. `pacman -R` sauvegarde les fichiers de configuration modifiés avec l'extension `.pacsave`.
- **Interactif ou scripts.** Le manuel d'apt dit que `apt` est destiné aux utilisateurs finaux et « may change behavior between versions » (peut changer de comportement entre les versions) ; pour les scripts, il recommande `apt-get` et `apt-cache`.

## Compiler depuis les sources

Toutes les distributions ne fournissent pas de binaires. Gentoo repose sur le système de paquets Portage et compile les logiciels localement « according to the user's preferences » (selon les préférences de l'utilisateur) : les fonctionnalités facultatives se choisissent par paquet ou globalement avec les **drapeaux USE**, et une seule commande `emerge` peut télécharger, compiler et installer un paquet avec ses dépendances. Le coût est le temps et le bénéfice est le contrôle, c'est pourquoi Gentoo vise les utilisateurs qui veulent décider de ce qui est installé. Linux From Scratch va un pas plus loin : c'est un livre d'instructions pas à pas pour construire son propre système entièrement à partir des sources. Ses raisons affichées sont d'apprendre comment fonctionne un système Linux de l'intérieur et de pouvoir auditer tout ce que l'on compile. Le lire, même sans le faire, montre ce que cache chaque gestionnaire de paquets.

Certaines distributions repensent le paquetage lui-même. Alpine Linux se décrit comme « a security-oriented, lightweight Linux distribution based on musl libc and busybox » (une distribution Linux légère, orientée sécurité, fondée sur musl libc et busybox), avec son propre gestionnaire de paquets appelé `apk` et le système d'init OpenRC. NixOS repose sur le gestionnaire de paquets Nix, que son manuel qualifie de purement fonctionnel ; son manuel a un chapitre sur la gestion déclarative des paquets et un autre sur le retour en arrière des changements de configuration. Les deux montrent qu'« installer un paquet » peut signifier quelque chose de très différent des trois outils ci-dessus.

## Les signatures : faire confiance à ce que l'on installe

Installer un paquet se fait généralement avec les privilèges d'administrateur, donc installer un paquet, c'est faire confiance à son éditeur. Les gestionnaires de paquets vérifient donc des **signatures**. pacman vérifie les signatures des paquets avec GnuPG, à partir d'un répertoire de clés de confiance (par défaut `/etc/pacman.d/gnupg`), et son réglage par défaut est `SigLevel = Required TrustedOnly` : les signatures sont exigées sur tous les paquets et toutes les bases de données. Le manuel de dnf documente une option, `--nogpgcheck`, qui saute la vérification des signatures GPG.

Ne désactivez pas la vérification pour faire passer une installation. Une erreur de signature veut dire « cela ne vient pas d'une clé en laquelle j'ai confiance », ce qui est exactement la situation pour laquelle la vérification existe. La même logique s'applique à un téléchargement envoyé directement dans un shell (`curl ... | sh`) : il exécute du code que vous n'avez pas lu, avec vos privilèges.

## Pratique : un inventaire des paquets

Lancez la ligne qui correspond à votre distribution, sur votre propre machine ou machine virtuelle. Les sorties varient, aucune n'est donc montrée.

```text
$ apt show coreutils | head -n 6        # Debian, Ubuntu
$ dnf info coreutils | head -n 8        # famille Fedora
$ pacman -Qi coreutils | head -n 8      # Arch
```

Repérez dans la sortie : la version, les dépendances et la description. Puis comptez vos paquets avec `apt list --installed 2>/dev/null | wc -l`, `dnf list --installed | wc -l` ou `pacman -Q | wc -l`.

## Sur le terrain : qu'est-ce qui est installé, et d'où ?

Quand une vulnérabilité est annoncée, la première question est de savoir quelles versions du logiciel concerné tourne sur une machine. Un gestionnaire de paquets y répond en une commande, et c'est pourquoi ceux qui défendent ou évaluent des systèmes partent de la liste des paquets. Une seconde question suit : quels paquets *ne* viennent *pas* des dépôts que j'ai configurés ? Sous Arch, `pacman -Qm` liste les paquets **étrangers** : ceux qui ne sont pas dans les bases de synchronisation. Chacun d'eux est une décision de confiance que quelqu'un a prise.

Ajoutez à votre `machine-card.txt` le nom de votre gestionnaire de paquets, le nombre de paquets installés et, sous Arch, la sortie de `pacman -Qm`. À titre de comparaison, `pacman -Qdt` liste les dépendances dont plus rien n'a besoin, qui sont des candidates à la suppression.

## À retenir : les paquets

- Un paquet contient des fichiers plus des métadonnées et des dépendances ; le gestionnaire de paquets tient une base de données de ce qui est installé et de quel paquet possède quel fichier.
- Les dépôts sont des serveurs avec un index ; le gestionnaire travaille sur une copie locale, vous la rafraîchissez donc avant de mettre à jour.
- apt `update` rafraîchit, `upgrade` installe les mises à jour sans rien supprimer, et `full-upgrade` peut supprimer des paquets ; pacman rafraîchit et met à jour avec `-Syu`.
- La suppression se comporte différemment dans chaque outil : purge, dépendants, `.pacsave`.
- Les signatures prouvent qu'un paquet vient d'une clé de confiance ; ne désactivez jamais la vérification pour forcer une installation.
- Savoir ce qui est installé, dans quelle version et de quelle source est une compétence de sécurité de base.

```quiz
Sous Debian ou Ubuntu, quelle commande ne fait que télécharger les nouvelles informations sur les paquets, sans rien installer ?
- [ ] `apt upgrade`
- [x] `apt update`
- [ ] `apt full-upgrade`
> `update` télécharge les informations sur les paquets depuis les sources configurées. `upgrade` et `full-upgrade` s'en servent pour installer de nouvelles versions.
```

```quiz
Quelle est la différence entre `apt upgrade` et `apt full-upgrade` ?
- [ ] `full-upgrade` ne fait que télécharger, `upgrade` installe
- [x] `upgrade` ne supprime jamais de paquets installés (il saute une mise à jour qui l'exigerait), alors que `full-upgrade` peut supprimer des paquets pour mettre à jour tout le système
- [ ] Il n'y a aucune différence ; ce sont des alias
> `upgrade` installe de nouvelles versions et de nouvelles dépendances mais ne supprime jamais un paquet. `full-upgrade` peut supprimer des paquets quand c'est nécessaire.
```

```quiz
Quelle commande pacman trouve le paquet installé qui possède le fichier /usr/bin/ls ?
- [ ] `pacman -Ss /usr/bin/ls`
- [x] `pacman -Qo /usr/bin/ls`
- [ ] `pacman -Rs /usr/bin/ls`
> `-Q` interroge les paquets installés, et `-o` trouve le paquet qui possède un fichier. `-Ss` cherche dans les dépôts et `-Rs` supprime des paquets.
```

```quiz
Une installation de paquet échoue avec une erreur de signature. Quelle est la bonne réaction ?
- [ ] Désactiver la vérification des signatures et réessayer
- [x] La traiter comme un avertissement que le paquet ou sa clé n'est pas de confiance, et chercher pourquoi avant d'installer
- [ ] Réinstaller le gestionnaire de paquets
> La vérification existe pour arrêter les paquets non fiables, qui tournent avec les privilèges d'administrateur une fois installés. La désactiver supprime la protection.
```

```flashcard
Que font les opérations pacman -S, -R et -Q ?
---
`-S` installe depuis les dépôts (avec les dépendances), `-R` supprime des paquets, et `-Q` interroge les paquets installés.
```

```flashcard
Pourquoi les scripts utilisent-ils `apt-get` plutôt que `apt` ?
---
Le manuel d'apt dit que `apt` est destiné aux utilisateurs finaux et peut changer de comportement entre les versions, alors que `apt-get` et `apt-cache` gardent autant que possible la compatibilité ascendante.
```

```explain
Avec vos propres mots : pourquoi utiliser un gestionnaire de paquets plutôt que télécharger un programme et le copier à la main dans /usr/bin ?
---
Le gestionnaire de paquets résout et installe les dépendances, tient une base de données de quels fichiers appartiennent à quel paquet pour que le logiciel puisse être mis à jour ou supprimé proprement, et vérifie les signatures pour que je sache que le paquet vient d'un éditeur en qui mon système a confiance. Un programme copié à la main n'a rien de tout cela : je devrais suivre moi-même ses dépendances, ses mises à jour et sa fiabilité.
```

```resources
- title: pacman(8), the Arch package manager
  url: https://man.archlinux.org/man/pacman.8.en
  source: manpage
  kind: reference
  why: Toutes les opérations (-S, -R, -Q, -U, -D, -F) et les options utilisées dans ce chapitre, d'après le manuel de l'outil lui-même. (En anglais.)
  checked: 2026-12-14
- title: pacman.conf(5), pacman configuration
  url: https://man.archlinux.org/man/core/pacman/pacman.conf.5.en
  source: manpage
  kind: reference
  why: Comment s'écrivent les dépôts et le réglage de signature SigLevel ; lisez-la une fois pour voir à quoi ressemble une section de dépôt. (En anglais.)
  checked: 2026-12-14
- title: apt(8) in Debian bookworm
  url: https://manpages.debian.org/bookworm/apt/apt.8.en.html
  source: manpage
  kind: reference
  why: Le sens exact de update, upgrade, full-upgrade, remove, purge et autoremove, et la remarque sur l'usage d'apt-get dans les scripts. (En anglais.)
  checked: 2026-12-14
- title: dnf(8)
  url: https://man7.org/linux/man-pages/man8/dnf.8.html
  source: manpage
  kind: reference
  why: Les commandes dnf utilisées dans le tableau. Cette page décrit DNF 4 ; les versions récentes de Fedora livrent un dnf plus récent, vérifiez donc le manuel de votre système. (En anglais.)
  checked: 2026-12-14
- title: Gentoo Linux
  url: https://en.wikipedia.org/wiki/Gentoo_Linux
  source: wikipedia
  kind: reference
  why: Ce qu'est une distribution fondée sur les sources : Portage, compilation locale, drapeaux USE, les paquets binaires ajoutés en 2023 et le choix du système d'init. (En anglais.)
  checked: 2026-12-15
- title: Linux From Scratch
  url: https://linuxfromscratch.org/lfs/
  source: other
  kind: tutorial
  why: Un livre qui construit un système Linux personnalisé entièrement à partir des sources, pour apprendre son fonctionnement interne et l'auditer. Un long projet ; parcourez d'abord la table des matières. (En anglais.)
  checked: 2026-12-15
- title: About Alpine Linux
  url: https://alpinelinux.org/about
  source: other
  kind: reference
  why: Le résumé du projet lui-même : musl libc, BusyBox, le gestionnaire de paquets apk, OpenRC, et ses affirmations sur la taille et le durcissement. Une lecture courte. (En anglais.)
  checked: 2026-12-16
- title: NixOS Manual
  url: https://nixos.org/manual/nixos/stable/
  source: other
  kind: reference
  why: Comment installer, utiliser et étendre NixOS, construit sur le gestionnaire de paquets Nix. Parcourez les guides sur la syntaxe de configuration et la gestion déclarative des paquets. (En anglais.)
  checked: 2026-12-16
- title: Reproducible builds
  url: https://en.wikipedia.org/wiki/Reproducible_builds
  source: wikipedia
  kind: detour
  why: Comment le fait de compiler les mêmes sources en binaires identiques à l'octet près permet de vérifier qu'un paquet correspond à ses sources, et quelles distributions, dont Debian et Arch, y ont travaillé. (En anglais.)
  checked: 2026-12-14
```
