# Ce qu'est Linux, et ce qu'il n'est pas

> Objectifs : distinguer le noyau du reste du système, expliquer ce qu'ajoute une distribution, et identifier le noyau, la distribution et l'architecture d'une machine.

## Noyau, système et distribution

Un **noyau** (*kernel*) est la partie d'un système d'exploitation qui dialogue avec le matériel. Il répartit le processeur, la mémoire et les périphériques entre les programmes, et il décide de ce que chaque programme a le droit de faire. Un programme ne touche jamais directement le disque : il le demande au noyau, par un **appel système**, et le noyau répond.

**Linux**, au sens strict, est un noyau. Un système réellement utilisable demande beaucoup plus autour de lui : une bibliothèque C, un shell, les outils de base en ligne de commande (`ls`, `cp`, `grep`), un programme qui démarre et supervise les services, un moyen d'installer des logiciels, et en général un bureau graphique. Des projets différents écrivent ces éléments. C'est pourquoi une machine sous Linux peut ressembler beaucoup à une autre, ou très peu.

## Un bref historique

- **1969.** Unix naît aux Bell Labs, d'abord sur un PDP-7. Ses idées (de petits programmes, des fichiers, des tubes) façonnent tout ce qui suit.
- **Le projet GNU** construit des versions libres de presque toutes les parties d'un tel système, sauf le noyau : son propre noyau, le Hurd, était encore en développement.
- **25 août 1991.** Linus Torvalds annonce son projet dans le groupe de discussion `comp.os.minix`. Il le présente comme un passe-temps qui ne sera pas « gros et professionnel comme GNU », et admet que le code est propre aux processeurs Intel x86.
- **Septembre 1991.** Un ami dépose la première version sur un serveur FTP et la nomme Linux. Torvalds avait préféré « Freax ».
- **Début 1992.** Le noyau passe d'une licence que Torvalds avait écrite lui-même à la Licence publique générale GNU (GPL), une licence **copyleft** : quiconque distribue une version modifiée doit aussi en rendre le code source disponible.
- **1994.** Linux 1.0.

Réunir le noyau Linux et les outils de GNU a donné un système libre complet. Richard Stallman a défendu le nom « GNU/Linux » pour reconnaître les deux apports. Quel que soit le nom que vous préférez, le constat reste : les pièces de ce que l'on appelle « Linux » viennent de nombreux projets.

## Ce qu'ajoute une distribution

Une **distribution** (*distro*) est un système prêt à l'emploi construit autour du noyau. En plus du noyau, elle choisit :

- les **logiciels** inclus, et leurs versions ;
- un **gestionnaire de paquets** et le format de ses paquets, pour installer, mettre à jour et supprimer des logiciels ;
- les **réglages par défaut** : configuration, bureau, paramètres de sécurité ;
- une **politique de publication** : des versions fixes tous les quelques mois ou quelques années, ou une **publication continue** (*rolling release*) qui se met à jour sans cesse.

Debian, Fedora, Ubuntu et Arch Linux sont des distributions. Elles utilisent la même famille de noyaux, si bien que les commandes de ce cours fonctionnent sur toutes. Quand la distribution compte (pour installer des logiciels, par exemple), le cours le dit. Le deuxième cours de cette série installe Arch Linux à la main.

Les distributions diffèrent aussi par ce qu'elles vous demandent. La Debian Reference se présente comme un guide d'utilisation après installation, qui couvre l'administration système à travers des exemples de commandes shell pour des non-développeurs : une distribution documentée dans son ensemble. Gentoo se trouve à l'autre extrémité : elle compile les logiciels localement, ce qui donne un contrôle fin sur ce qui est installé (le chapitre 7 y revient). Aucune n'est meilleure en général ; elles répondent à la question de savoir combien vous voulez décider vous-même.

D'autres familles ont des institutions différentes derrière elles. Le projet Fedora a été formé en 2003 comme un partenariat entre Red Hat et des bénévoles, et Red Hat se décrit comme son principal sponsor industriel. openSUSE publie une documentation « pour les administrateurs système comme pour les utilisateurs de bureau », avec des guides distincts pour le démarrage, la référence, la sécurité et le réglage. Savoir qui maintient une distribution vous indique d'où viennent sa documentation et ses mises à jour de sécurité.

## Pratique : regarder son propre système

Lancez ceci sur une machine virtuelle, une clé USB *live* ou toute machine Linux qui vous appartient. Les commandes ne font que lire des informations.

```text
$ uname -sr
Linux 6.x.y
$ uname -m
x86_64
$ cat /etc/os-release
NAME="..."
PRETTY_NAME="..."
$ echo "$SHELL"
/bin/bash
```

Votre affichage sera différent. `uname -sr` affiche le nom et la version du noyau, `uname -m` l'architecture du processeur, `/etc/os-release` décrit la **distribution**, et `$SHELL` contient le chemin de votre shell de connexion. Notez les quatre réponses.

Erreur fréquente : croire que `uname` donne le nom de la distribution. Il ne décrit que le noyau ; deux distributions différentes peuvent afficher la même version de noyau.

## Où va ce cours

De nombreux sites enseignent les commandes Linux. Ce cours a un but : vous donner les bases sur lesquelles reposent l'administration système, l'ingénierie de la sécurité, l'investigation numérique (*forensics*) et les tests d'intrusion. Ces métiers diffèrent, mais ils partagent les mêmes premières compétences : savoir ce qu'est une machine, où se trouvent les choses, lire du texte vite, et trouver des réponses dans la documentation. Nous ne promettons pas un titre de poste ; aucun cours ne le peut. Nous promettons que chaque chapitre se termine par une section **Sur le terrain** qui montre où sa compétence sert dans ce genre de travail, avec un exercice que vous pouvez faire sur votre propre machine.

Une règle l'accompagne dès la première page : exercez-vous uniquement sur des systèmes qui vous appartiennent, ou sur des plateformes conçues pour s'entraîner, et jamais sur la machine de quelqu'un d'autre sans autorisation écrite.

## Sur le terrain : identifier la machine

Quiconque examine un ordinateur, qu'il soit administrateur, intervenant sur incident ou testeur autorisé, commence par demander ce que c'est. La version du noyau, la distribution et l'architecture déterminent quelles commandes, quels chemins et quelles mises à jour s'appliquent. Construisez une « fiche machine » pour votre propre système :

```text
$ uname -sr
$ uname -m
$ grep PRETTY_NAME /etc/os-release
```

Écrivez les trois réponses dans un fichier appelé `machine-card.txt`. Vous le complèterez dans les chapitres suivants.

## À retenir : ce qu'est Linux

- Linux est un noyau ; une distribution construit un système complet autour de lui.
- Beaucoup d'outils de base viennent du projet GNU, d'où l'existence du nom « GNU/Linux ».
- La GPL oblige les versions modifiées à garder leur code source disponible.
- Les distributions diffèrent par les logiciels, le gestionnaire de paquets, les réglages par défaut et la politique de publication, pas par le rôle du noyau.
- `uname` renseigne sur le noyau et la machine ; `/etc/os-release` renseigne sur la distribution.
- Enquêter sur un système commence par l'identifier : noyau, distribution, architecture.

```quiz
Au sens strict, à quoi renvoie le nom « Linux » ?
- [ ] Au système d'exploitation complet, avec son bureau et ses applications
- [x] Au noyau
- [ ] À une distribution particulière comme Debian ou Arch
> Linux est le noyau. Une distribution ajoute autour de lui la bibliothèque C, les outils, le gestionnaire de paquets et les réglages par défaut.
```

```quiz
Comment Linus Torvalds a-t-il décrit son projet en l'annonçant en août 1991 ?
- [ ] Comme un remplaçant commercial d'Unix
- [x] Comme un passe-temps, qui n'était pas destiné à être gros et professionnel comme GNU
- [ ] Comme le noyau officiel du projet GNU
> Il l'a présenté comme un passe-temps, et a dit que son code, écrit pour des processeurs Intel x86, n'était pas portable.
```

```quiz
Deux machines utilisent la même version du noyau mais des distributions différentes. Qu'est-ce qui a le plus de chances de différer ?
- [x] Les logiciels inclus, le gestionnaire de paquets, les réglages par défaut et la politique de publication
- [ ] La façon dont le noyau ordonnance les programmes
- [ ] L'existence de l'arborescence de fichiers
> Le noyau est partagé ; la distribution est le choix de tout ce qui l'entoure.
```

```quiz
Quelle commande affiche le nom de la distribution plutôt que celui du noyau ?
- [ ] `uname -r`
- [x] `cat /etc/os-release`
- [ ] `uname -m`
> `uname -r` affiche la version du noyau et `uname -m` l'architecture ; `/etc/os-release` décrit la distribution.
```

```flashcard
Citez trois choses qu'une distribution ajoute au noyau.
---
Une sélection de logiciels (bibliothèque C, shell, outils, bureau), un gestionnaire de paquets, ainsi que ses propres réglages par défaut et sa politique de publication.
```

```flashcard
Pourquoi certains écrivent-ils « GNU/Linux » ?
---
Parce que le projet GNU a fourni l'essentiel du reste du système autour du noyau, et que Richard Stallman a défendu ce nom pour reconnaître les deux apports.
```

```explain
Avec vos propres mots : quelle est la différence entre Linux, une distribution Linux et « le système d'exploitation Linux » tel qu'on le dit d'habitude ?
---
Linux n'est que le noyau. Une distribution assemble ce noyau avec une bibliothèque C, des outils, un gestionnaire de paquets, des réglages par défaut et une politique de publication pour faire un système utilisable. « Le système d'exploitation Linux » est le nom courant de cet ensemble, ce qui est pratique mais cache que ses éléments viennent de projets différents.
```

```resources
- title: Linux at 25: why it flourished while others fizzled
  url: https://spectrum.ieee.org/linux-at-25-why-it-flourished-while-others-fizzled
  source: other
  kind: reference
  why: L'histoire du noyau, des outils GNU et de la licence racontée dans un seul article ; lisez-le pour voir comment les pièces se sont assemblées. (En anglais.)
  checked: 2026-12-14
- title: Linux is 34 years old today: Torvalds meekly announced this free new OS in the comp.os.minix newsgroup
  url: https://www.tomshardware.com/software/linux/linux-is-34-years-old-today-linus-torvalds-meekly-announced-this-free-new-os-in-the-comp-os-minix-newsgroup-on-this-day-in-1991
  source: other
  kind: reference
  why: Raconte l'annonce de 1991 et ce que Torvalds en a dit, y compris que le code n'était pas portable. (En anglais.)
  checked: 2026-12-14
- title: Debian Reference
  url: https://www.debian.org/doc/manuals/debian-reference/index.en.html
  source: other
  kind: reference
  why: Un guide libre, de la taille d'un livre, pour faire tourner un système Debian depuis le shell, du système de fichiers et de la gestion des paquets au réseau et aux scripts shell. Utile sur toute distribution pour les parties qui ne sont pas propres à Debian. (En anglais.)
  checked: 2026-12-15
- title: Fedora Project: open source evolved
  url: https://www.redhat.com/en/open-source/articles/fedora-project-open-source-evolved
  source: other
  kind: reference
  why: Le récit de Red Hat sur le projet Fedora, formé en 2003 avec des bénévoles, et sur ses relations avec les projets en amont. Il est écrit par le sponsor : lisez-le comme un seul côté de l'histoire. (En anglais.)
  checked: 2026-12-16
- title: openSUSE documentation
  url: https://doc.opensuse.org/
  source: other
  kind: reference
  why: Le portail des guides d'openSUSE Leap, d'un guide de démarrage et d'un guide de référence jusqu'à la sécurité, le réglage et la virtualisation, pour les administrateurs et les utilisateurs de bureau. (En anglais.)
  checked: 2026-12-16
- title: The Evolution of the Unix Time-sharing System
  url: https://www.nokia.com/bell-labs/about/dennis-m-ritchie/hist.html
  source: other
  kind: detour
  why: Dennis Ritchie raconte comment Unix a commencé sur un PDP-7 et comment les tubes sont arrivés en 1972. Ce cours n'en a pas besoin, mais cela explique pourquoi les outils ont cette forme. (En anglais.)
  checked: 2026-12-14
```
