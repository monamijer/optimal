# Premier démarrage et pacman : installer, mettre à jour, supprimer, interroger

> Objectifs : lire une commande pacman comme une opération plus des options, expliquer pourquoi Arch ne prend en charge que les mises à jour complètes et ce qui tourne mal avec un simple rafraîchissement, interroger les bases de paquets sans rien modifier, et dire où pacman garde son cache, son verrou et sa configuration.
>
> Instantané : écrit d'après la page pacman de l'ArchWiki (dernière modification le 17 décembre 2026), la page de manuel pacman(8) telle qu'elle a été lue à la date indiquée dans les ressources, et le guide d'installation, révision 886382. Les pages en ligne ont toujours raison : elles donnent les commandes exactes et les étapes de dépannage, qui changent.

La machine démarre. Vous regardez une invite de connexion sur un système que vous avez construit, et tout ce qui s'y trouve est arrivé par un seul programme. Ce chapitre porte sur ce programme, car désormais chaque modification des logiciels de cette machine passe par lui.

## Le premier démarrage, et un utilisateur qui n'est pas root

Connectez-vous en `root` avec le mot de passe du chapitre 6. La section *Post-installation* du guide renvoie aux recommandations générales pour les tâches qui suivent, dont la création d'un **compte utilisateur sans privilèges**. Le chapitre 5 du cours Linux en a expliqué la raison : travailler en root toute la journée signifie que chaque faute de frappe peut abîmer tout le système, donc vous créez un utilisateur ordinaire et utilisez `sudo` pour les quelques commandes qui demandent plus. Faites-le maintenant, en suivant le guide en ligne, puis travaillez avec cet utilisateur.

Deux choses à vérifier avant tout, car le système installé démarre sans rien de configuré que vous n'ayez configuré : le réseau (le chapitre 5 vous a laissé installer et activer un outil réseau ; si vous ne l'avez pas fait, aucun paquet ne peut être téléchargé) et un éditeur de texte (celui que vous avez choisi au chapitre 5).

## Ce qu'est un paquet

Un paquet, selon les mots de l'ArchWiki, est une archive qui contient tous les fichiers compilés d'une application, des métadonnées à son sujet (nom, version, dépendances, etc.), ainsi que des fichiers et des directives d'installation pour pacman. La page liste trois avantages à installer les programmes ainsi plutôt que de les compiler soi-même :

- **mise à jour facile** : pacman met à jour les paquets installés quand des mises à jour sont disponibles ;
- **vérification des dépendances** : vous nommez le programme et pacman installe tout le reste dont il a besoin ;
- **suppression propre** : pacman a la liste de chaque fichier d'un paquet, donc la suppression ne laisse rien derrière elle par inadvertance.

pacman maintient le système à jour en synchronisant les listes de paquets avec le serveur maître. C'est un modèle **serveur et client** : les listes vivent sur des **miroirs** (la liste de miroirs du chapitre 5), et votre machine détient une copie locale des listes, les **bases de synchronisation**, que la page dit se trouver normalement sous `/var/lib/pacman/sync`, un fichier par dépôt nommé dans `/etc/pacman.conf`.

## Une opération, puis des options

Une commande pacman a une lettre majuscule qui choisit l'**opération**, suivie d'options en minuscules. Le manuel `pacman(8)` liste les opérations :

| Lettre | Opération | Dans les mots du manuel (en anglais) |
| --- | --- | --- |
| `-S` | synchroniser | "Synchronize packages." |
| `-R` | supprimer | "Remove package(s) from the system." |
| `-Q` | interroger | "Query the package database." |
| `-F` | fichiers | "Query the files database." |
| `-U` | mettre à niveau | "Upgrade or add package(s) to the system and install the required dependencies from sync repositories." |
| `-D` | base de données | "Operate on the package database." |

Ainsi `pacman -S name` installe un paquet depuis les dépôts, et `-Syu` est l'opération de synchronisation avec deux options : `-y` rafraîchit les bases de données et `-u` met à jour chaque paquet périmé. Le manuel dit que `-u` liste les paquets à mettre à jour et attend la confirmation ; la page ajoute que pacman liste toujours ce qu'il va installer ou supprimer et demande la permission avant d'agir. L'opération `-U` installe un **fichier** de paquet que vous avez déjà, par exemple un que vous avez construit vous-même (chapitre 8).

## Mises à jour complètes uniquement

C'est l'idée qui sépare Arch des systèmes que vous connaissez peut-être. La page le dit deux fois, dans des avertissements : Arch **ne prend en charge que les mises à jour complètes du système**, et quand vous installez un paquet, vous devez éviter de rafraîchir la liste des paquets sans mettre à jour le système. En pratique : ne lancez pas `pacman -Sy package_name` quand vous voulez dire `pacman -Syu package_name`, car la première « could lead to dependency issues » (pourrait entraîner des problèmes de dépendances).

Pourquoi ? Arch est une **rolling release** : les mises à jour arrivent en continu et remplacent les versions précédentes, au lieu d'arriver dans des versions numérotées. Wikipédia décrit Arch comme un exemple, où des changements importants peuvent survenir à tout moment. Un paquet est construit avec les versions de ses dépendances qui étaient courantes à sa construction. Si vous rafraîchissez les listes (pacman connaît alors des versions plus récentes) puis installez un seul paquet, celui-ci peut avoir besoin de bibliothèques plus récentes que celles installées, alors que le reste du système reste ancien. Un rafraîchissement suivi d'une installation partielle est une **mise à jour partielle**, et la page renvoie vers les consignes qui disent qu'elle n'est pas prise en charge. La même logique explique pourquoi la page vous met en garde sur `IgnorePkg` et `IgnoreGroup`, qui sautent des paquets pendant les mises à jour.

La page dit aussi que les utilisateurs sont censés suivre les consignes de maintenance pour mettre à jour régulièrement et ne pas lancer la commande de mise à jour à l'aveugle. Le chapitre 1 vous a donné l'habitude : lisez les actualités avant de mettre à jour.

## Poser des questions sans rien changer

Les opérations d'interrogation sont sûres, et c'est ainsi que vous apprenez ce qu'il y a sur votre propre machine. La page les liste par option : `-Q` interroge la base locale, `-S` (avec des sous-options comme `-s` et `-i`) la base de synchronisation, `-F` la base des fichiers.

| Pour savoir | Commande |
| --- | --- |
| un paquet par nom ou description dans les dépôts | `pacman -Ss string` |
| la même chose parmi les paquets installés | `pacman -Qs string` |
| les détails d'un paquet du dépôt (dépendances, tailles) | `pacman -Si name` |
| les détails d'un paquet installé | `pacman -Qi name` |
| les fichiers qu'un paquet installé a placés sur le disque | `pacman -Ql name` |
| quel paquet possède un fichier | `pacman -Qo /path/to/file` |
| quel paquet **distant** contient un fichier | `pacman -F /path/to/file` (synchronisez d'abord la base des fichiers avec `pacman -Fy`) |
| si les fichiers d'un paquet installé sont tous présents | `pacman -Qk name` |
| les paquets installés qui ne sont plus requis comme dépendances | `pacman -Qdt` |

`pacman -Qo` est celle à retenir : elle relie n'importe quel fichier du disque au paquet qui l'y a mis. La page note aussi qu'un `-i` doublé (`-Qii`) montre les fichiers de sauvegarde du paquet et l'état de leurs modifications.

## Pourquoi un paquet est installé : explicite ou dépendance

pacman enregistre une **raison d'installation** pour chaque paquet : **installé explicitement** (vous l'avez nommé dans une commande d'installation) ou **dépendance** (installé parce qu'autre chose en avait besoin). Quand vous supprimez un programme, `-Rs` supprime aussi ses dépendances dont rien d'autre n'a besoin, et `-Qdt` liste celles qui sont devenues orphelines par d'autres voies. Les dépendances optionnelles sont le cas délicat : la page recommande de les installer avec `--asdeps`, pour que la suppression ultérieure des orphelins les supprime aussi. Vous pouvez changer la raison d'un paquet ensuite avec l'opération `-D` (`--asdeps` ou `--asexplicit`).

La suppression a des niveaux, et la page les classe par risque. `-R` supprime le paquet et garde ses dépendances ; `-Rs` ajoute les dépendances inutiles ; `-Rsc` supprime aussi les paquets qui dépendent de la cible, et la page avertit que c'est récursif et que cela peut supprimer beaucoup de paquets nécessaires ; `-Rdd` supprime un paquet même si un autre en a besoin, et la page dit que cela peut casser un système et qu'il faut l'éviter.

## Où pacman range ses affaires

- **Configuration** : `/etc/pacman.conf`. Outre la section `[options]`, chaque autre section nomme un **dépôt** ; la page dit que l'ordre compte, parce qu'un dépôt listé en premier l'emporte quand deux ont un paquet du même nom. Les miroirs officiels sont inclus depuis `/etc/pacman.d/mirrorlist`. `ParallelDownloads` fixe combien de paquets sont téléchargés à la fois, et la page dit que le fichier fourni avec pacman le règle à 5.
- **Cache** : les paquets téléchargés restent dans `/var/cache/pacman/pkg/`, et pacman ne supprime pas automatiquement les versions anciennes ou désinstallées. Cela permet de revenir en arrière sans retélécharger, mais le répertoire grossit, donc vous devez le nettoyer volontairement, par exemple avec `paccache` de `pacman-contrib` (par défaut il garde les trois versions les plus récentes). `pacman -Scc` supprime tout et la page déconseille de supprimer toutes les versions passées sauf si vous manquez désespérément de place. Ne faites pas de lien symbolique du répertoire de cache vers ailleurs : la page dit que pacman se comporte alors mal, surtout quand il se met à jour lui-même.
- **Verrou** : pendant que pacman modifie la base de données, il crée `/var/lib/pacman/db.lck`, pour que deux instances ne la modifient pas en même temps. Si pacman est interrompu, le verrou peut rester. La page dit de ne le supprimer que si vous êtes certain qu'aucun pacman ne tourne, et suggère `fuser` pour le vérifier.
- **Signatures** : par défaut, pacman vérifie les signatures des paquets (`SigLevel = Required DatabaseOptional`). Le chapitre 2 a montré ce qu'une vérification de signature prouve ; c'est la même idée appliquée à chaque paquet.

## Fichiers de configuration et .pacnew

Quand un paquet fournit un fichier de configuration que vous avez modifié, une mise à jour ne doit pas écraser vos modifications et ne doit pas non plus vous laisser avec une valeur par défaut périmée. La page décrit le compromis dans les étapes de sa transaction : les fichiers marqués comme fichiers de configuration sont conservés quand l'ancienne version est supprimée, et un nouveau fichier qui écraserait un fichier modifié est enregistré sous un nouveau nom, `.pacnew`. À la suppression, les fichiers de configuration importants sont sauvegardés avec l'extension `.pacsave` (`-n` l'empêche). L'habitude qui en découle : après une mise à jour, cherchez les fichiers `.pacnew` et fusionnez à la main ce qui compte. La page a un article séparé pour cela ; le chapitre 9 y revient.

## Pratique : installer, interroger, mettre à jour

Dans la VM, avec la page pacman en ligne ouverte à *Usage*, travaillez dans cet ordre et notez ce que vous voyez :

```text
1. Plan:     which package will I add?  (choose one small tool you can name)
2. Upgrade:  full upgrade first (-Syu), read the list before answering
3. Install:  the package, then check it with the queries below
4. Ask:      -Qi name, -Ql name, -Qo of one of its files, -Qdt
5. Remove:   -Rs name, then -Qdt again
```

Comparez les deux sorties de `-Qdt` : supprimer avec `-Rs` ne devrait laisser aucun nouvel orphelin. Répondez ensuite à partir du système, pas de mémoire : quel paquet possède `/etc/pacman.conf` ? Quel paquet a fourni la commande que vous avez installée ?

Erreurs courantes : `-Sy` suivi d'une installation ; répondre « oui » à une liste de mise à jour sans la lire ; supprimer avec `-Rdd` pour faire taire une erreur de dépendance ; supprimer `db.lck` alors que pacman tourne encore ; vider le cache juste pour se sentir en ordre.

## Sur le terrain : la base de paquets est une référence

Parce que pacman enregistre chaque fichier de chaque paquet, il peut répondre à une question d'intégrité : le fichier sur le disque est-il celui que le paquet a livré ? La page montre deux commandes pour cela : `pacman -Qk` signale les fichiers manquants, et `-Qkk` vérifie aussi la corruption des fichiers, avec l'avertissement qu'il y aura des faux positifs, surtout dans `/etc`, où les fichiers sont faits pour être modifiés. Les administrateurs s'en servent pour repérer des dégâts accidentels, et la même idée, comparer un système à un enregistrement connu comme bon, sert en investigation numérique et en réponse aux incidents.

Sur votre propre machine, en lecture seule : ajoutez à `machine-card.txt` le nombre de paquets installés explicitement (`pacman -Qe` avec `wc -l`) et la sortie de `pacman -Qk` pour un paquet de votre choix. Ne changez rien, et ne lancez pas de vérifications d'intégrité sur des systèmes qui ne vous appartiennent pas.

## Points clés : premier démarrage et pacman

- Créez un utilisateur ordinaire et utilisez `sudo` ; ne travaillez en root que si nécessaire.
- Une commande pacman est une opération (`-S`, `-R`, `-Q`, `-F`, `-U`, `-D`) plus des options ; `-Syu` rafraîchit les bases de données et met tout à jour.
- Arch ne prend en charge que les mises à jour complètes : rafraîchir puis installer un seul paquet peut laisser le système partiellement mis à jour.
- Lisez les actualités d'Arch avant de mettre à jour.
- Les commandes d'interrogation (`-Q`, `-Ss`, `-Si`, `-F`) ne changent rien ; `-Qo` associe un fichier à son paquet.
- Les paquets sont installés explicitement ou comme dépendances ; supprimez avec `-Rs`, et évitez `-Rdd`.
- Le cache grossit tant que vous ne le nettoyez pas ; le fichier de verrou ne se supprime que si aucun pacman ne tourne ; les fichiers `.pacnew` contiennent les nouvelles valeurs par défaut des fichiers de configuration que vous avez modifiés.

```quiz
Vous lancez « pacman -Sy foo » pour installer un seul paquet. Quel problème l'ArchWiki signale-t-il ?
- [ ] Aucun : -Sy est la façon normale d'installer
- [x] Cela rafraîchit les listes de paquets sans mettre à jour le système, ce qui pourrait entraîner des problèmes de dépendances
- [ ] Cela supprime le cache des paquets
> La page met en garde contre le rafraîchissement de la liste des paquets sans mise à jour, et dit de lancer plutôt pacman -Syu package_name. Arch ne prend en charge que les mises à jour complètes du système.
```

```quiz
Quelle commande vous dit à quel paquet installé appartient un fichier du disque ?
- [ ] pacman -Qs /etc/pacman.conf
- [x] pacman -Qo /etc/pacman.conf
- [ ] pacman -Si /etc/pacman.conf
> -Qo interroge la base locale pour trouver le propriétaire d'un fichier. -Qs cherche dans les noms et descriptions des paquets, et -Si affiche les détails d'un paquet du dépôt.
```

```quiz
Après avoir supprimé un programme avec « pacman -R name », certaines de ses dépendances sont toujours installées. Quelle commande supprime le programme et ses dépendances dont rien d'autre n'a besoin ?
- [ ] pacman -Rdd name
- [x] pacman -Rs name
- [ ] pacman -Scc
> -Rs supprime le paquet et les dépendances qu'aucun autre paquet installé ne requiert. -Rdd ignore les dépendances et peut casser le système, et -Scc vide le cache.
```

```quiz
Vous avez modifié un fichier de configuration, et la mise à jour d'un paquet fournit une nouvelle valeur par défaut pour lui. Où la nouvelle version apparaît-elle ?
- [ ] Elle remplace silencieusement votre fichier
- [ ] La mise à jour échoue
- [x] Elle est enregistrée à côté du vôtre avec l'extension .pacnew
> pacman conserve les fichiers marqués comme fichiers de configuration et enregistre la nouvelle version d'un fichier modifié sous un nouveau nom, .pacnew, pour que vous puissiez fusionner à la main.
```

```flashcard
Que signifient les lettres de « pacman -Syu » ?
---
-S est l'opération de synchronisation. -y rafraîchit les bases de données de paquets depuis les miroirs. -u met à jour tous les paquets périmés, après avoir montré la liste et demandé confirmation.
```

```flashcard
Pourquoi ne faut-il pas lancer « pacman -Sy » puis installer un seul paquet ?
---
Rafraîchir les listes sans mettre à jour le système peut vous laisser avec un paquet qui a besoin de bibliothèques plus récentes que celles installées. Arch ne prend en charge que les mises à jour complètes du système : utilisez donc -Syu.
```

```explain
Avec vos propres mots : pourquoi Arch vous demande-t-il de mettre à jour tout le système ensemble, et quelle habitude cela crée-t-il avant une mise à jour ?
---
Arch est une rolling release, donc les paquets sont construits avec les versions courantes de leurs dépendances et changent en continu. Ne mettre à jour qu'une partie du système peut laisser un paquet qui a besoin de bibliothèques plus récentes que celles installées, ce qui explique pourquoi les mises à jour partielles ne sont pas prises en charge. L'habitude est de lire d'abord les actualités d'Arch, puis de lancer une seule mise à jour complète, de lire la liste avant de confirmer, et de chercher les fichiers .pacnew ensuite.
```

```resources
- title: pacman, ArchWiki
  url: https://wiki.archlinux.org/title/Pacman
  source: archwiki
  kind: reference
  why: La section d'usage (installer, supprimer, mettre à jour, interroger), le cache, le fichier de verrou, la configuration et la liste de dépannage que ce chapitre résume. Elle change souvent ; elle l'emporte sur ce chapitre. (En anglais.)
  checked: 2026-12-17
- title: pacman(8), package manager
  url: https://man.archlinux.org/man/pacman.8
  source: manpage
  kind: reference
  why: La liste de référence des opérations et des options, y compris ce que font -y et -u et ce que signifie les doubler. (En anglais.)
  checked: 2026-12-17
- title: Arch Linux news
  url: https://archlinux.org/news/
  source: other
  kind: reference
  why: À lire avant une mise à jour complète. Les étapes manuelles d'une mise à jour y sont annoncées. (En anglais.)
  checked: 2026-12-16
- title: Rolling release
  url: https://en.wikipedia.org/wiki/Rolling_release
  source: wikipedia
  kind: detour
  why: Le modèle de publication derrière la règle d'Arch des mises à jour complètes uniquement : ce que signifie livrer les mises à jour en continu plutôt que par versions numérotées, et en quoi cela diffère du modèle par versions que la plupart des autres distributions utilisent. (En anglais.)
  checked: 2026-09-04
```
