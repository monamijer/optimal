# Aller plus loin : installateurs, instantanés, conteneurs et la route devant vous

> Objectifs : expliquer ce qu'archinstall automatise et ce qu'il vous laisse encore ; utiliser les instantanés à copie sur écriture de Btrfs et dire pourquoi un instantané n'est pas une sauvegarde ; décrire un conteneur comme un ensemble d'espaces de noms du noyau et comparer Docker et Podman sans privilèges root ; choisir où contribuer et garder vos connaissances à jour
>
> Instantané : écrit d'après les pages de l'ArchWiki Archinstall (dernière modification le 26 septembre 2026), Btrfs (11 octobre 2026), Snapper (29 mars 2026), Podman (7 septembre 2026) et Docker (15 octobre 2026), lues dans une copie enregistrée du wiki le 19 décembre 2026. Les parties Btrfs et espaces de noms ont été exécutées sur une machine de type Debian, dans un fichier de 256 Mo et dans des espaces de noms jetables. Archinstall, Snapper, Podman et le démon Docker n'y étaient pas disponibles : ces sections ont donc été lues, pas exécutées. La liste des contributions vient d'une copie plus ancienne de la page « Getting involved » de l'ArchWiki, parce que la page en ligne n'a pas pu être ouverte depuis la machine de test.

Il y a dix-huit chapitres, vous avez installé Arch à la main. La raison n'a jamais été que la méthode manuelle est meilleure. C'était que tout ce que vous automatiserez ensuite, vous le comprenez maintenant assez bien pour le déboguer. Ce dernier chapitre est une carte de ce qui se trouve au-delà de l'installation manuelle : l'installateur qui l'automatise, la fonction du système de fichiers qui rend l'expérimentation sûre, les outils de conteneurs que vous rencontrerez dans tous les métiers, et les moyens de continuer à apprendre et de rendre ce que vous avez reçu. Il boucle aussi sur les objectifs du cours : l'administration, la sécurité, l'investigation numérique et la discipline de ne s'exercer que sur des systèmes qui sont les vôtres.

## archinstall : l'installation manuelle, mise en script

`archinstall` est un installateur guidé inclus sur le support live d'Arch. Vous démarrez l'ISO, lancez `archinstall`, et répondez à des questions sur les étapes que vous avez faites à la main aux chapitres 3 à 6 : disques, chargeur de démarrage, comptes utilisateurs, réseau et paquets. Le wiki dit qu'une version plus récente que celle du support mensuel peut exister, et que la mettre à jour d'abord avec `pacman -Sy archinstall` est généralement sans danger sur une ISO live, même s'il s'agit d'une mise à jour partielle.

Quatre points du wiki comptent plus que les écrans.

1. **Des valeurs par défaut différentes.** L'installateur ne fait pas exactement ce que fait le guide d'installation. Si vous demandez de l'aide pour un système qu'il a installé, dites-le, et joignez `/var/log/archinstall/install.log`.
2. **Les profils ne sont pas pris en charge par les mainteneurs de paquets.** archinstall peut ajouter un profil de bureau ou de serveur, c'est-à-dire un ensemble de paquets et d'options. L'avertissement du wiki est que ces profils sont propres à l'installateur : lisez ce que l'un d'eux contient avant de l'utiliser.
3. **Le partitionnement manuel n'a pas de filet de sécurité.** Le wiki dit qu'il ne protège pas contre des partitions qui se chevauchent, mal alignées, ou une dernière partition qui chevauche l'en-tête GPT de sauvegarde. Le chapitre 4 (les disques) est la partie qui vous protège ici.
4. **Un mot de passe root vide désactive root.** C'est le même piège de verrouillage que le chapitre 18 : sudo devient le seul moyen d'administrer la machine, et une erreur dans sa configuration vous laisse dehors. Le wiki renvoie à la page sudo pour les détails.

archinstall n'a pas été lancé pour ce chapitre. Il lui faut le support live et un disque, et la façon sûre de l'essayer est une machine virtuelle. Une fois terminé, comparez ce qu'il a produit à votre système construit à la main : table de partitions, entrées du chargeur de démarrage, unités activées, paquets installés. Chaque différence est une décision que l'installateur a prise pour vous, et les trouver est le meilleur examen de la première moitié de ce cours.

## Instantanés : rendre les erreurs bon marché

Les chapitres 17 et 18 ont ajouté des protections. Un autre genre de sécurité est la possibilité d'annuler. **Btrfs** est un système de fichiers à copie sur écriture (copy-on-write) : quand un fichier change, les nouvelles données vont dans de nouveaux blocs et les anciens blocs restent tant que plus rien n'y fait référence. Un **sous-volume** est une partie du système de fichiers qui se comporte comme un répertoire mais peut être pris en instantané et monté séparément. Un **instantané** (snapshot) est un sous-volume qui commence par partager tous ses blocs avec sa source.

### Ce que le test monté sur un périphérique de boucle a montré

Le test a utilisé un fichier de 256 Mo formaté avec `mkfs.btrfs`, attaché à un périphérique de boucle et monté dans un répertoire jetable. Aucun vrai disque n'a été touché.

- `btrfs subvolume create` a créé `@home`, et une note et un fichier aléatoire de 20 Mio y ont été écrits.
- `btrfs subvolume snapshot -r` a créé un instantané en **lecture seule** appelé `home-1`. La note a ensuite été modifiée et le gros fichier supprimé dans `@home`. La note vivante affichait `v2 notes` tandis que l'instantané affichait toujours `v1 notes` et listait toujours `big.bin`.
- Écrire dans l'instantané a échoué avec `Read-only file system`, et `btrfs property get` a affiché `ro=true`.
- `btrfs filesystem du -s`, juste après un instantané d'un second sous-volume, montrait 20,00 Mio dans chacun, avec `Exclusive` à 0 et `Set shared` à 20,00 Mio. Rien n'avait été copié. Après la suppression des données d'origine de `@home`, l'instantané montrait les 20 Mio comme ses propres données `Exclusive` : l'espace ne revient que lorsque le dernier instantané qui le retient est supprimé.
- Pour **restaurer**, un instantané inscriptible a été créé à partir de celui en lecture seule. Le nouveau sous-volume avait l'ancienne note et l'ancienne liste de fichiers, et on pouvait y créer un fichier.
- `cp --reflink=always` a fait une copie d'un fichier de 20 Mio instantanément, et `filesystem du` a alors montré 40 Mio au total et 20 Mio partagés : deux noms pour les mêmes blocs jusqu'à ce que l'un change.
- `btrfs filesystem show` a indiqué `Total devices 1`.

Tout ce que l'instantané protège se trouve sur le même périphérique que l'original. Perdez ce disque et les instantanés partent avec lui. Un instantané vous protège de vos propres erreurs et des mauvaises mises à jour. Ce n'est pas une sauvegarde, et cette phrase a sa place dans tous les guides qui parlent d'instantanés. Une sauvegarde est une copie sur un autre périphérique, idéalement dans un autre lieu.

### Snapper, et une mise en garde sur le wiki

Snapper est un outil de gestion des instantanés de sous-volumes Btrfs. Selon le wiki, vous créez une configuration pour un sous-volume avec `snapper -c config create-config /path`, qui écrit un fichier sous `/etc/snapper/configs/`, crée un sous-volume `.snapshots` et enregistre la configuration. Une chronologie peut prendre un instantané toutes les heures et nettoyer les anciens une fois par jour, selon les variables `TIMELINE_*`. `snapper -c config create --description desc` prend un instantané manuel conservé jusqu'à ce que vous le supprimiez. Le paquet `snap-pac` utilise des hooks pacman pour prendre une paire d'instantanés autour de chaque transaction de paquets, et `grub-btrfs` ajoute les instantanés au menu de GRUB.

La section de restauration du wiki est signalée comme ayant une exactitude factuelle contestée à plusieurs endroits, et une note sur la disposition dit que la disposition suggérée n'est pas prévue pour être utilisée avec `snapper rollback`. Ne copiez donc pas une procédure de restauration de cette page sans la comprendre. Le test ci-dessus montre le principe : une restauration est un instantané inscriptible d'un ancien état, et le sous-volume cassé est mis de côté, pas supprimé. La disposition suggérée du wiki donne à chaque chose son propre sous-volume : `@` pour `/`, `@home` pour `/home`, `@snapshots` pour `/.snapshots` et `@var_log` pour `/var/log`. Garder les journaux et les données des utilisateurs dans des sous-volumes séparés signifie qu'un retour en arrière du système n'efface ni vos fichiers ni les preuves de ce qui a mal tourné.

Une mise en garde de plus tirée de la page Btrfs : désactiver la copie sur écriture pour des fichiers avec `nodatacow` désactive aussi les sommes de contrôle, de sorte que Btrfs ne peut plus détecter la corruption dans ces fichiers. Ne l'utilisez pas comme un réglage de performance général.

Rien de Snapper n'a été exécuté, puisqu'il n'est pas installé sur la machine de test. Exercez-vous-y dans une machine virtuelle.

## Conteneurs : quelques fonctions du noyau dans un trench-coat

Un conteneur n'est pas une petite machine virtuelle. C'est un processus ordinaire à qui le noyau a été prié de ne montrer qu'une vue limitée du système. Deux fonctions du noyau font le travail : les **espaces de noms** (namespaces), qui donnent à un processus sa propre vue des identifiants de processus, des noms d'hôte, des interfaces réseau, des montages ou des utilisateurs, et les **cgroups**, qui limitent la quantité de processeur et de mémoire qu'il peut utiliser. L'article de Wikipedia liste huit types d'espaces de noms (cgroup, IPC, mount, network, PID, time, user et UTS) et appelle les espaces de noms, avec les cgroups, le fondement de Docker, Kubernetes, LXC et Podman.

### Les espaces de noms à la main

Le client en ligne de commande de Docker était installé sur la machine de test, mais aucun démon ne répondait : aucun conteneur n'a donc été démarré. Les fonctions du noyau ont été exercées directement avec `unshare` :

- `unshare --pid --fork --mount-proc ps -e` a listé un seul processus, `ps` lui-même, avec le PID 1. Dans un nouvel espace de noms PID, les processus de l'hôte sont invisibles.
- `unshare --uts` a permis à un processus de changer le nom d'hôte en `lab-container` tandis que le nom de l'hôte restait `vm`.
- En tant qu'utilisateur sans privilèges `nobody` (UID 65534), `unshare --user --map-root-user` a fait afficher `0` à `id -u`, et `/proc/self/uid_map` indiquait `0 65534 1`. Cette ligne signifie : l'UID 0 à l'intérieur de l'espace de noms est l'UID 65534 à l'extérieur, sur une plage d'un seul identifiant. Le processus se sent root, et le noyau le traite toujours comme `nobody`.
- Le sysctl `user.max_user_namespaces` valait 32004 sur cette machine : des utilisateurs sans privilèges peuvent donc en créer beaucoup.

Ce dernier résultat est l'idée derrière les conteneurs **sans root** (rootless). Il montre aussi pourquoi la page Podman porte une note disant que les espaces de noms utilisateur sans privilèges augmentent la surface d'attaque du noyau : une fonction qui laisse les utilisateurs ordinaires créer de nouvelles vues du système est une fonction que le noyau doit réussir à la perfection.

### Docker et Podman, d'après le wiki

Docker exécute un démon, `docker.service` ou `docker.socket`, et la commande `docker` lui parle. Le wiki donne deux avertissements que tout administrateur devrait connaître. Quiconque est dans le groupe `docker` est **équivalent à root**, puisqu'il peut démarrer un conteneur privilégié. Et l'API de Docker n'est ni chiffrée ni authentifiée par défaut : l'ouvrir en TCP équivaut à un accès root distant non sécurisé, à moins de la protéger par SSH ou TLS.

Podman offre une ligne de commande similaire sans démon obligatoire, et il prend en charge les conteneurs **sans root**. Pour qu'un utilisateur puisse en lancer, le wiki dit qu'une entrée pour cet utilisateur doit exister dans `/etc/subuid` et `/etc/subgid`, qui attribuent une plage d'identifiants subordonnés. L'argument du wiki en faveur du mode sans root est le même que celui du chapitre 18 : un attaquant qui s'échappe d'un conteneur sans root n'a pas root sur le système. Le paquet `podman-docker` fournit une commande `docker` qui appelle Podman, de sorte que les scripts écrits pour Docker continuent de fonctionner.

Aucun des deux outils n'a été lancé. Si vous les essayez, faites-le dans une machine virtuelle et, pour Docker, réfléchissez à qui est dans le groupe `docker` avant de vous y ajouter.

## Arch pour la sécurité et l'investigation numérique

Les objectifs que vous vous étiez fixés au début peuvent maintenant être reliés à ce que vous avez construit.

- **Administration.** Les versions en continu et une courte liste de paquets donnent un système que l'on peut décrire complètement. Votre dépôt de dotfiles, votre liste de paquets et vos drop-in de configuration sont une recette pour le reconstruire.
- **Ingénierie de la sécurité.** Une installation minimale expose peu. L'équipe de sécurité d'Arch publie des avis et un suivi des vulnérabilités dans les paquets, et la page « Getting involved » du wiki cite l'aide à ce suivi comme une façon de contribuer. Les chapitres 17 et 18 sont le squelette d'une base de durcissement.
- **Tests d'intrusion.** Ce qui décide de votre utilité est l'habitude que les chapitres 14 et 18 ont construite : savoir ce qui tourne, où cela écoute et comment cela authentifie. Ne testez que des systèmes que vous possédez ou pour lesquels vous avez une autorisation écrite.
- **Investigation numérique.** Vous avez déjà rencontré les briques : lire un journal depuis un disque monté (chapitre 18), l'en-tête LUKS et ce à quoi un TPM se lie (chapitre 17), et maintenant les instantanés en lecture seule, qui préservent un état d'un sous-volume qui ne peut pas être modifié à travers cet instantané. Dans le test, l'instantané en lecture seule a gardé son ancien contenu tandis que les données vivantes changeaient. Pour un travail de preuve, pourtant, le bon outil est une image du disque prise avec un bloqueur d'écriture, pas un instantané sur le système suspect. Consignez toujours ce que vous avez changé.

## Garder le savoir vivant, et rendre ce que l'on a reçu

Arch change, et tout ce que contient ce cours aussi. La méthode qui survit à n'importe quel chapitre est celle que vous avez utilisée : lire la page en ligne, vérifier sa date de dernière modification, tester dans un endroit jetable, noter ce que vous avez fait, et faire plus confiance au comportement observé qu'à celui dont on se souvient. Plusieurs chapitres ici portent des instantanés datés parce que le wiki va plus vite qu'un cours ne le peut.

Une copie plus ancienne de la page « Getting involved » du wiki liste les façons officielles de contribuer, et la liste n'est pas exhaustive : aider sur les forums, modifier l'ArchWiki, rejoindre le canal IRC, envoyer des statistiques anonymes de paquets avec `pkgstats`, signaler et corriger des bogues avec le suivi de bogues, aider l'équipe de sécurité à suivre les vulnérabilités, tester des paquets avant qu'ils atteignent les dépôts principaux, créer et adopter des paquets dans l'AUR, et contribuer aux logiciels propres d'Arch. Elle ajoute que devenir développeur ou utilisateur de confiance (trusted user) fait généralement suite à un historique de contributions utiles. Comme cette liste vient d'une copie plus ancienne, lisez la page actuelle avant d'agir sur l'un de ses éléments.

La première contribution la plus facile est celle sur laquelle ce cours s'appuie : corriger une erreur dans une page du wiki que vous avez testée vous-même. Si une commande d'un chapitre d'ici ne se comporte pas comme écrit sur votre matériel, c'est une découverte. Signalez-la sur le dépôt d'Optimal, et là où le wiki se trompe, modifiez le wiki.

## Pratique : trois petites expériences et un plan

1. **Un instantané sur un fichier.** Sur n'importe quelle machine Linux avec `btrfs-progs` et root, créez un fichier de 256 Mo, formatez-le avec `mkfs.btrfs`, attachez-le avec `losetup --find --show`, montez-le dans un nouveau répertoire, et refaites l'expérience : un sous-volume, un instantané en lecture seule, une modification de l'original, et une vérification que l'instantané n'a pas bougé. Terminez par `umount` et `losetup -d`. Comparez `btrfs filesystem du` avant et après avoir supprimé les données d'origine.
2. **Restaurer par instantané.** À partir de l'instantané en lecture seule, faites-en un inscriptible, vérifiez son contenu, et écrivez en deux phrases pourquoi c'est plus sûr que de recopier les fichiers à la main.
3. **Un conteneur à la main.** Lancez `unshare --pid --fork --mount-proc ps -e`, puis changez le nom d'hôte dans `unshare --uts`, puis, en simple utilisateur, lancez `unshare --user --map-root-user id -u` et lisez `/proc/self/uid_map`. Expliquez chaque résultat en une ligne.
4. **Planifier une reconstruction.** Dans une machine virtuelle, lancez une fois `archinstall`, avec des choix raisonnables, et comparez son résultat à votre installation manuelle : partitions, entrées de démarrage, services activés et paquets. Gardez les différences dans une liste.
5. **Choisir votre prochain projet.** Écrivez une phrase pour chaque objectif qui vous importe (administration, ingénierie de la sécurité, tests d'intrusion, investigation numérique) en nommant la prochaine chose que vous construirez ou étudierez, et la machine sur laquelle vous le ferez.

## Sur le terrain : les mêmes quelques habitudes dans tous les métiers

Quel que soit le rôle vers lequel vous allez, le travail se ramène à une poignée d'habitudes que ce cours a répétées exprès. Savoir ce qu'il y a sur la machine et pourquoi. Réduire ce qui peut l'atteindre. Faire des changements que l'on peut annuler, et tester l'annulation. Garder des preuves de ce qui s'est passé, dans les journaux et dans des états que l'on pourra inspecter plus tard. Et noter ce que vous avez fait, pour que la personne suivante, qui peut être vous dans six mois, puisse le suivre. Les conteneurs, les instantanés et les installateurs changent la vitesse à laquelle vous pouvez faire ces choses. Ils ne remplacent pas la compréhension, et un système que vous ne pouvez pas expliquer est un système que vous ne pouvez pas défendre. Chaque exercice ici supposait vos propres machines. Respectez cette frontière, car les mêmes compétences utilisées sans autorisation sont un délit, et les personnes qui bâtissent une carrière dans ce domaine sont celles à qui leurs clients et leurs employeurs peuvent faire confiance.

## Points clés : automatisation, annulation et isolation

- archinstall automatise l'installation avec des valeurs par défaut différentes de celles du guide, fournit des profils que les mainteneurs de paquets ne prennent pas en charge, et n'a aucun filet de sécurité pour le partitionnement manuel. Un mot de passe root vide désactive root.
- Btrfs est à copie sur écriture. Un instantané partage d'abord tous ses blocs avec sa source, et l'espace ne revient que lorsque le dernier instantané qui retient les anciennes données est supprimé.
- Un instantané vit sur le même périphérique que l'original : il protège des erreurs, pas de la perte du disque. Ce n'est pas une sauvegarde.
- Restaurez en faisant un instantané inscriptible à partir d'un ancien et en mettant de côté le sous-volume cassé. La section de restauration de Snapper dans le wiki a des passages contestés : comprenez-la avant de l'utiliser.
- Désactiver la copie sur écriture avec `nodatacow` désactive aussi les sommes de contrôle.
- Un conteneur est un processus aux espaces de noms et cgroups limités. Un espace de noms utilisateur peut faire correspondre l'UID 0 à l'intérieur à un UID sans privilèges à l'extérieur, ce qui est la base des conteneurs sans root.
- Le groupe `docker` est équivalent à root, et l'API de Docker n'est pas authentifiée par défaut. Podman sans root demande des entrées `subuid` et `subgid` et évite de distribuer root.
- Lisez la page en ligne, vérifiez sa date, testez quelque part en sécurité et notez ce que vous avez fait. Ne vous exercez que sur des systèmes qui sont les vôtres ou que vous êtes autorisé à examiner.

```quiz
Dans le test Btrfs, vous avez supprimé le fichier de 20 Mio du sous-volume vivant après avoir pris un instantané en lecture seule. Qu'est-il arrivé à l'espace ?
- [ ] Il a été libéré aussitôt, parce que le fichier n'existait plus dans le sous-volume vivant
- [x] Il est resté utilisé, parce que l'instantané faisait toujours référence à ces blocs et les montrait comme ses propres données exclusives
- [ ] Il a été copié dans une seconde zone, si bien que le système de fichiers contenait deux copies complètes
> L'instantané partageait les blocs avec l'original. Une fois que l'original les a abandonnés, seul l'instantané y faisait référence, et ils restent jusqu'à sa suppression.
```

```quiz
Pourquoi un instantané Btrfs sur le même disque n'est-il pas une sauvegarde ?
- [ ] Parce que les instantanés sont toujours en lecture seule, et qu'une sauvegarde doit être inscriptible
- [ ] Parce que les instantanés copient les données deux fois, ce qui fait tomber le disque en panne plus tôt
- [x] Parce que l'instantané se trouve sur le même périphérique : une panne de disque détruit ensemble l'original et l'instantané
> Le test a montré Total devices 1. L'instantané protège des erreurs, alors qu'une sauvegarde demande une copie sur un autre périphérique.
```

```quiz
En tant qu'utilisateur nobody, vous avez lancé unshare --user --map-root-user et id -u a affiché 0, avec la ligne uid_map « 0 65534 1 ». Que signifie cette ligne ?
- [ ] Le processus est devenu vraiment root et peut désormais modifier n'importe quel fichier de l'hôte
- [x] L'UID 0 à l'intérieur de l'espace de noms correspond à l'UID 65534 à l'extérieur, sur une plage d'un identifiant
- [ ] Le noyau a copié le fichier de mots de passe dans l'espace de noms avec 65534 utilisateurs
> À l'intérieur, le processus ressemble à root. Le noyau le traite toujours comme l'utilisateur sans privilèges, et c'est ainsi que fonctionnent les conteneurs sans root.
```

```quiz
Un collègue ajoute tous les développeurs au groupe docker pour qu'ils n'aient pas besoin de sudo. Quel est le problème de sécurité ?
- [ ] Le groupe ne permet que de lire les journaux des conteneurs, donc rien n'est en danger
- [ ] Docker refuse alors de démarrer des conteneurs pour les membres de ce groupe
- [x] Les membres peuvent démarrer des conteneurs privilégiés, donc le groupe est équivalent à root
> Le wiki avertit que quiconque est dans le groupe docker est équivalent à root, parce qu'il peut utiliser docker run avec l'option privileged. Podman sans root est une alternative.
```

```flashcard
Quelles sont les deux fonctions du noyau dont un conteneur est fait, et que fait chacune ?
---
Les espaces de noms donnent à un processus sa propre vue du système, par exemple ses propres identifiants de processus, son nom d'hôte, ses interfaces réseau, ses montages ou ses utilisateurs. Les cgroups limitent les ressources qu'il peut utiliser, comme le processeur et la mémoire. Un conteneur est un processus ordinaire avec ces restrictions, pas une petite machine virtuelle.
```

```flashcard
Comment restaurer un sous-volume à partir d'un instantané en lecture seule, et que faire du sous-volume cassé ?
---
Faites un instantané inscriptible de celui en lecture seule, ce qui vous donne l'ancien état comme un sous-volume normal. Mettez le sous-volume cassé de côté au lieu de le supprimer, montez le sous-volume restauré à sa place, et ne supprimez l'ancien que lorsque vous êtes sûr.
```

```explain
Votre équipe veut « simplement utiliser des instantanés et des conteneurs » pour la sécurité d'un nouveau projet. Expliquez contre quoi chacun protège, contre quoi aucun ne protège, et ce que vous ajouteriez.
---
Les instantanés permettent d'annuler des changements sur le même disque : une mauvaise mise à jour ou une suppression accidentelle peut être annulée rapidement, et les anciens états peuvent être inspectés. Ils ne protègent pas de la perte du disque : une sauvegarde sur un autre périphérique reste donc nécessaire. Les conteneurs isolent la vue qu'un processus a du système et limitent ses ressources, ce qui réduit les dégâts d'un bogue ou d'un service compromis. Ils ne sont pas une frontière de sécurité complète, parce qu'ils partagent le noyau, et qu'un utilisateur du groupe docker est en pratique root. Fonctionner sans root, limiter ce que le conteneur peut atteindre, garder le pare-feu et l'accès par clés seules du chapitre sur le durcissement, et restaurer régulièrement depuis une sauvegarde compléteraient le tableau.
```

```resources
- title: Archinstall, ArchWiki
  url: https://wiki.archlinux.org/title/Archinstall
  source: archwiki
  kind: reference
  why: Ce que fait l'installateur guidé, comment le mettre à jour sur le support live, les profils et les avertissements sur les valeurs par défaut différentes et le partitionnement manuel. Courte : lisez-la avant la documentation officielle vers laquelle elle renvoie. (En anglais.)
  checked: 2026-12-20
- title: Btrfs, ArchWiki
  url: https://wiki.archlinux.org/title/Btrfs
  source: archwiki
  kind: reference
  why: Créer le système de fichiers, le configurer (copie sur écriture, nodatacow, compression), l'utiliser, problèmes connus, astuces et dépannage. Longue : commencez par les sections sur l'usage et les problèmes connus. (En anglais.)
  checked: 2026-12-20
- title: Snapper, ArchWiki
  url: https://wiki.archlinux.org/title/Snapper
  source: archwiki
  kind: tutorial
  why: Configurations, instantanés chronologiques et manuels, instantanés avant et après pacman avec snap-pac, grub-btrfs et une disposition suggérée. La section de restauration est signalée comme contestée : lisez-la d'un œil critique et testez dans une VM. (En anglais.)
  checked: 2026-12-20
- title: Podman, ArchWiki
  url: https://wiki.archlinux.org/title/Podman
  source: archwiki
  kind: reference
  why: Installer Podman, l'exécuter sans root avec subuid et subgid, le paquet de compatibilité docker et le réseau. Lisez-la à côté de la page Docker pour voir où le démon et root diffèrent. (En anglais.)
  checked: 2026-12-20
- title: Getting involved, ArchWiki
  url: https://wiki.archlinux.org/title/Get_involved
  source: archwiki
  kind: reference
  why: La liste officielle des façons de contribuer : forums, wiki, suivi de bogues, suivi de sécurité, tests et AUR. Ce chapitre a utilisé une copie plus ancienne parce que la page en ligne était bloquée depuis la machine de test : lisez la version actuelle. (En anglais.)
  checked: 2026-12-20
- title: Linux namespaces, Wikipedia
  url: https://en.wikipedia.org/wiki/Linux_namespaces
  source: wikipedia
  kind: detour
  why: Facultatif. Les huit types d'espaces de noms, et comment ils se combinent avec les cgroups pour faire des conteneurs. Il nomme les fonctions du noyau derrière les commandes unshare que vous avez lancées dans ce chapitre. (En anglais.)
  checked: 2026-11-30
```
