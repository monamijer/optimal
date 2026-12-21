# Obtenir de l'aide de son système

> Objectifs : savoir ce que fait une commande sans quitter le terminal, choisir la bonne section du manuel, et lire une ligne d'utilisation.

## Le système se documente lui-même

Presque toute commande vient avec sa propre documentation. Apprendre à la lire vaut mieux que mémoriser des options, car vous rencontrerez des commandes que vous n'avez jamais vues.

Parcourez ces sources, de la plus rapide à la plus complète :

1. **`command --help`** affiche un court résumé d'utilisation. La plupart des programmes GNU le gèrent.
2. **`man command`** ouvre la **page de manuel**, le document de référence de cette commande, dans un afficheur de pages.
3. **`help command`** documente les **commandes internes du shell** (*builtins*) comme `cd`, qui font partie du shell et n'ont pas de programme séparé.
4. **`type command`** vous dit ce qu'un nom est vraiment : une commande interne, un alias, une fonction, ou un programme et où il se trouve.
5. Le **manuel propre au projet**, souvent accessible avec `info` ou sur le web, va plus loin pour les gros outils ; les manuels de GNU Coreutils et de Bash en sont des exemples.

## Lire une page de manuel

`man` confie la page à un afficheur, `less` par défaut, donc les touches apprises au chapitre précédent fonctionnent : Espace et `b` pour tourner les pages, `/mot` pour chercher, `q` pour quitter. La variable `MANPAGER` remplace l'afficheur (elle a priorité sur `PAGER`), et l'option `-P` remplace les deux.

Une page a des parties standard : NAME (une ligne), SYNOPSIS (comment l'appeler), DESCRIPTION, OPTIONS et souvent EXAMPLES, SEE ALSO. Dans un synopsis, les crochets signifient par convention « facultatif » et `...` signifie « peut être répété ». Lisez d'abord SYNOPSIS, puis sautez avec `/` jusqu'à l'option dont vous avez besoin.

## Les sections

Un même nom peut exister dans plusieurs **sections** du manuel. La page man-pages(7) les énumère :

| Section | Contenu |
|---|---|
| 1 | commandes utilisateur |
| 2 | appels système |
| 3 | appels de bibliothèque |
| 4 | fichiers spéciaux (périphériques) |
| 5 | formats de fichiers et fichiers de configuration |
| 6 | jeux |
| 7 | vue d'ensemble, conventions et divers |
| 8 | commandes d'administration système |

Les noms s'écrivent avec leur section : `printf(3)` est la fonction de la bibliothèque C, alors que `printf(1)` est la commande. Quand un nom existe dans plusieurs sections, `man 5 passwd` choisit la section 5 (le format du fichier des mots de passe), tandis que `man passwd` seul affiche la première correspondance, normalement la commande.

## Chercher quand on ne connaît pas le nom

- `man -k mot` (identique à `apropos mot`) cherche un mot dans les lignes NAME de toutes les pages.
- `man -f nom` (identique à `whatis nom`) affiche la description en une ligne d'une page.
- Les bases de données derrière ces recherches doivent être construites ; si elles sont vides, le système ne les a peut-être pas encore générées.

Chercher est une compétence : essayez un verbe ou le nom que vous emploieriez (« copy », « partition »), puis affinez.

## Pratique : de l'aide, sans Internet

```text
$ ls --help | head -n 5
$ man ls                   # press / then type -a and Enter; press q to leave
$ type cd
cd is a shell builtin
$ help cd | head -n 2
cd: cd [-L|[-P [-e]] [-@]] [dir]
    Change the shell working directory.
$ man -k partition | head
$ man 5 passwd
```

La sortie de `type ls`, les options affichées par `help cd` et le résultat de `man -k` peuvent varier d'un système à l'autre. Une installation minimale peut ne pas inclure du tout le programme `man` ni les pages ; sous Arch Linux, vous les installez avec les paquets `man-db` et `man-pages`, et le deuxième cours y revient.

Exercice : trouvez, en n'utilisant que les manuels, quelle option de `ls` trie les fichiers par date de modification, et quelle option inverse l'ordre.

## Sur le terrain : lire le manuel, c'est le métier

Les outils de sécurité sont surtout documentés comme vous venez de l'apprendre : `--help`, pages de manuel et manuels de projet. Personne ne retient toutes les options ; ce qui distingue les gens, c'est la rapidité avec laquelle ils trouvent la bonne. C'est aussi la démarche affichée par le jeu d'entraînement **Bandit** d'OverTheWire, qui se décrit comme destiné aux débutants absolus et dit aux joueurs d'utiliser les pages `man`, `help` pour les commandes internes du shell et les moteurs de recherche. C'est un jeu conçu pour s'exercer : vous vous connectez par SSH à un serveur que les organisateurs font tourner à cet effet.

Deux autres plateformes proposent une pratique guidée de Linux. Le module *Linux Fundamentals* de Hack The Box Academy est classé « Fundamental », n'a aucun prérequis et couvre le shell, les fichiers et répertoires, les permissions, les services, la gestion des paquets, la configuration réseau et la mise en place d'un pare-feu, avec une évaluation pratique à la fin. *Linux Fundamentals Part 1* de TryHackMe est une salle facile d'environ 15 minutes avec une machine Ubuntu dans le navigateur. Les deux demandent un compte ; leurs pages ne disent pas clairement ce qui est gratuit et ce qui exige un abonnement payant, vérifiez donc avant de commencer.

picoCTF, créé et animé depuis 2013 par l'institut CyLab de l'université Carnegie Mellon, a commencé comme une compétition de type capture du drapeau et propose aussi picoGym, une plateforme d'apprentissage sans compétition. Carnegie Mellon la décrit comme ouverte à toute personne ayant un accès au web, sans besoin de formation en informatique. Son article n'indique pas de prix : vérifiez sur la plateforme elle-même.

Après ce chapitre, vous avez les compétences pour commencer n'importe laquelle d'entre elles. Règles de conduite : utilisez-les, ou votre propre machine virtuelle, pour vous exercer ; ne dirigez jamais un outil contre un système qui ne vous appartient pas ou que vous n'avez pas l'autorisation écrite de tester.

## À retenir : obtenir de l'aide

- `--help` est la réponse rapide, `man` la référence complète, `help` couvre les commandes internes du shell, et `type` montre ce qu'un nom est vraiment.
- `man` utilise un afficheur de pages (`less` par défaut) ; `/` cherche et `q` quitte.
- Sections : 1 commandes, 2 appels système, 3 appels de bibliothèque, 4 fichiers spéciaux, 5 formats de fichiers, 7 conventions, 8 administration.
- `man 5 passwd` et `man passwd` peuvent afficher des pages différentes ; le numéro choisit la section.
- `man -k` et `man -f` trouvent des pages par mot-clé ou par nom.
- Trouver vite la bonne option dans la documentation est une compétence professionnelle de base, et des plateformes d'entraînement existent pour cela.

```quiz
Quelle section du manuel décrit le format d'un fichier de configuration comme le fichier des mots de passe ?
- [ ] La section 1
- [x] La section 5
- [ ] La section 8
> La section 1 contient les commandes utilisateur, la section 5 les formats de fichiers et fichiers de configuration, et la section 8 les commandes d'administration système.
```

```quiz
`cd` est introuvable comme page de manuel sur votre système. Quelle en est la raison la plus probable ?
- [ ] cd a été supprimé du système
- [x] cd est une commande interne du shell, documentée avec `help cd` ou dans le manuel du shell
- [ ] cd ne fonctionne que pour l'administrateur
> Une commande interne fait partie du shell lui-même, elle n'a donc ni programme ni page séparés ; `type cd` la signale comme commande interne.
```

```quiz
Vous ne connaissez pas le nom de la commande qui fait ce que vous voulez. Qu'est-ce qui aide le plus ?
- [ ] `man --help`
- [x] `man -k mot-clé`
- [ ] `type mot-clé`
> `man -k` (apropos) cherche un mot-clé dans les descriptions en une ligne de toutes les pages de manuel. `type` ne décrit qu'un nom que vous connaissez déjà.
```

```quiz
Que signifie `printf(3)` dans une documentation ?
- [ ] La troisième version de la commande printf
- [x] La page nommée printf dans la section 3 du manuel (appels de bibliothèque)
- [ ] printf avec trois arguments
> Le nombre entre parenthèses est la section du manuel, ici la fonction de la bibliothèque C ; la commande s'écrirait `printf(1)`.
```

```flashcard
Comment lire la page d'un nom qui existe dans plusieurs sections ?
---
Donnez le numéro de section avant le nom, par exemple `man 5 passwd`. Sans numéro, `man` affiche la première correspondance.
```

```flashcard
Que font `man -k` et `man -f` ?
---
`man -k mot` (apropos) cherche un mot dans les descriptions de toutes les pages. `man -f nom` (whatis) affiche la description en une ligne d'une page.
```

```explain
Avec vos propres mots : comment découvririez-vous ce que fait une commande inconnue, et quelles options elle accepte, lorsque vous n'avez pas d'Internet ?
---
Je commencerais par `type` sur le nom pour voir si c'est une commande interne ou un programme. Puis je la lancerais avec `--help` pour un court résumé, et je lirais sa page de manuel avec `man`, en commençant par SYNOPSIS et en utilisant `/` pour chercher l'option. Pour une commande interne du shell, j'utiliserais `help`. Si je sais seulement ce que je veux faire, `man -k` avec un mot-clé trouve des pages candidates.
```

```resources
- title: man(1), the manual page viewer
  url: https://man7.org/linux/man-pages/man1/man.1.html
  source: manpage
  kind: reference
  why: Documente -k, -f, le choix d'une section, et la façon dont MANPAGER et PAGER choisissent l'afficheur ; ouvrez-la une fois pour voir une vraie page. (En anglais.)
  checked: 2026-12-14
- title: man-pages(7), conventions for writing and using manual pages
  url: https://www.man7.org/linux/man-pages/man7/man-pages.7.html
  source: manpage
  kind: reference
  why: Énumère les sections du manuel avec leur signification et les parties standard d'une page. (En anglais.)
  checked: 2026-12-14
- title: OverTheWire Bandit wargame
  url: https://overthewire.org/wargames/bandit/
  source: other
  kind: tutorial
  why: Un jeu gratuit pour débutants absolus qui enseigne en vous faisant lire des manuels et résoudre de petites tâches dans un vrai shell. Commencez-le après ce chapitre ; la page de chaque niveau vous dit comment atteindre le suivant. (En anglais.)
  checked: 2026-12-14
- title: Hack The Box Academy, Linux Fundamentals module
  url: https://academy.hackthebox.com/course/preview/linux-fundamentals
  source: other
  kind: tutorial
  why: Un module guidé avec des exercices pratiques, pour les personnes ayant peu ou pas d'expérience de Linux. Il couvre les premiers chapitres de ce cours et poursuit avec les services, les paquets et le pare-feu. Il faut s'inscrire ; vérifiez ce que contient l'offre gratuite. (En anglais.)
  checked: 2026-12-15
- title: TryHackMe, Linux Fundamentals Part 1
  url: https://tryhackme.com/room/linuxfundamentalspart1
  source: other
  kind: tutorial
  why: Une courte salle facile qui vous donne une machine Ubuntu dans le navigateur et fait pratiquer whoami, ls, cd, cat, find, grep et les opérateurs du shell. Une connexion est nécessaire. (En anglais.)
  checked: 2026-12-15
- title: picoCTF, cybersecurity education from Carnegie Mellon
  url: https://www.cmu.edu/news/stories/archives/2024/june/cmus-picoctf-seeks-to-make-cybersecurity-education-more-accessible
  source: other
  kind: reference
  why: L'histoire de picoCTF racontée par l'université : qui l'anime, à qui il s'adresse, et son picoGym sans compétition. C'est un article de presse sur la plateforme, pas la plateforme elle-même ; cherchez la plateforme à partir de là. (En anglais.)
  checked: 2026-12-16
- title: UNIX Programmer's Manual, First Edition (3 November 1971)
  url: https://www.nokia.com/bell-labs/about/dennis-m-ritchie/1stEdman.html
  source: other
  kind: detour
  why: Le manuel de la première édition d'Unix, daté de 1971, déjà organisé en sections pour les commandes, les appels système, les routines de bibliothèque, les fichiers spéciaux et les formats de fichiers. (En anglais.)
  checked: 2026-12-14
```
