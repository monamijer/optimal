# Maintenance et récupération : rester à jour, reprendre la main

> Objectifs : faire une mise à jour complète comme une routine (lire, mettre à jour, fusionner, vérifier, redémarrer), traiter les fichiers `.pacnew` et `.pacsave` en comprenant comment pacman décide, trouver les orphelins et les paquets venus de l'extérieur des dépôts, et suivre le schéma de récupération (démarrer l'image live, monter, chroot, réparer) pour les pannes habituelles.
>
> Instantané : écrit d'après la page System maintenance de l'ArchWiki (dernière modification le 14 novembre 2026), la page Pacman/Pacnew and Pacsave (dernière modification le 15 mars 2026), la section de dépannage de la page pacman (dernière modification le 17 décembre 2026) et la page de manuel pacdiff(8) telles qu'elles ont été lues à la date indiquée dans les ressources. Les pages en ligne ont toujours raison. Le wiki signale que deux des sections de récupération sont à compléter ou périmées, et ce chapitre le dit là où il les utilise.

Un système Arch ne s'installe pas une fois pour être oublié. La première phrase du wiki sur le sujet dit qu'une maintenance régulière est nécessaire au bon fonctionnement d'Arch dans la durée, et que beaucoup d'utilisateurs prennent l'habitude de la faire à temps. Ce chapitre est cette habitude, puis ce qu'il faut faire le jour où elle n'a pas suffi.

## La routine de mise à jour

Le wiki recommande des mises à jour complètes **régulières**, pour les corrections de bogues et de sécurité, et aussi pour éviter de gérer trop de mises à jour qui demandent une intervention manuelle en même temps. Il ajoute que lorsque vous demandez de l'aide à la communauté, on supposera généralement que votre système est à jour. La routine, dans l'ordre :

1. **Lire d'abord.** Avant de mettre à jour, on attend des utilisateurs qu'ils consultent les actualités d'Arch (la page d'accueil, le flux RSS ou la liste de diffusion arch-announce) ; une mise à jour qui demande plus que les propres instructions de pacman a droit à un article d'actualité. Avant de mettre à jour des logiciels fondamentaux (le noyau, Xorg, systemd, glibc), regardez sur le forum s'il y a des problèmes signalés. Ne mettez pas à jour un système stable juste avant une tâche importante ; attendez d'avoir le temps de réparer ce qui casse.
2. **Avoir un moyen de revenir.** Gardez l'image d'installation ou une autre clé USB live à portée de main, pour qu'une mise à jour défaillante puisse être secourue. Le wiki dit aux utilisateurs en production de tester d'abord les changements sur un double non critique.
3. **Mettre à jour complètement.** `pacman -Syu`, et lisez ce que dit pacman. Si vous avez des paquets de l'AUR, mettez-les aussi à jour avec soin (chapitre 8).
4. **Agir sur les alertes.** La page demande de traiter tout de suite toute action que pacman affiche, et de chercher dans les actualités ou les forums si une alerte vous déroute.
5. **Fusionner les fichiers de configuration** (section suivante).
6. **Redémarrer ce qui en a besoin.** Les mises à jour ne s'appliquent généralement pas aux processus déjà en cours : redémarrez-les pour appliquer la mise à jour. Le noyau est le cas difficile. Le wiki dit qu'un redémarrage est toujours l'option la plus sûre, et ne mentionne le patch à chaud que pour les cas où un redémarrage est très gênant.
7. **Vérifier.** `systemctl --failed` liste les services systemd en échec (ajoutez `--user` pour les services utilisateur), et `journalctl -b` montre les messages du démarrage en cours ; regardez aussi dans `/var/log/`.

### Les commandes que le wiki dit d'éviter

- **`pacman -Sy`**, comme le chapitre 7 l'a expliqué. La page ajoute deux précisions : `-Syuw` comporte le même risque, parce qu'il met à jour la base de synchronisation sans installer les paquets plus récents ; et si `-Syu` échoue dans sa partie mise à jour, l'erreur doit être résolue et la mise à jour terminée **avant toute autre opération sur les paquets**, puisque la partie `-Sy` a déjà réussi. `checkupdates` (de `pacman-contrib`) vérifie les mises à jour sans mettre à jour le système ; son option `-d` télécharge les mises à jour en attente dans le cache sans synchroniser la base.
- **`--overwrite`**, qui fait que pacman ignore les vérifications de conflits de fichiers pour les fichiers qui correspondent à un motif. Le wiki dit que sur un système correctement maintenu, il ne doit être utilisé que lorsque les développeurs d'Arch le recommandent explicitement, normalement dans un article d'actualité.
- **`-d` (comme dans `-Rdd`)**, qui saute les vérifications de dépendances à la suppression, de sorte qu'un paquet qui fournit une dépendance critique peut être supprimé et le système cassé.

Si une mise à jour partielle a déjà eu lieu et que des binaires ne trouvent plus leurs bibliothèques, la page dit de ne pas la « réparer » avec des liens symboliques. Les bibliothèques reçoivent un nouveau **soname** quand elles ne sont plus rétrocompatibles, donc un lien symbolique de l'ancien nom vers la nouvelle bibliothèque fait pointer un programme vers quelque chose pour quoi il n'a pas été construit. Un simple `pacman -Syu` vers un miroir correctement synchronisé résout le problème, tant que pacman lui-même fonctionne encore.

## .pacnew et .pacsave : comment pacman décide

Quand un paquet fournit un fichier de configuration, une mise à jour doit savoir s'il faut remplacer le vôtre. La recette du paquet liste ses **fichiers de sauvegarde** : la page Pacnew montre que la recette du paquet pulseaudio contient une ligne `backup=(...)`, et `pacman -Qii package_name` montre cette liste pour un paquet installé.

Pour chacun de ces fichiers, pacman compare trois sommes de contrôle (la page dit MD5) : le fichier installé à l'origine par le paquet (**original**), le fichier actuellement sur le disque (**current**) et le fichier du nouveau paquet (**new**). Ensuite :

| original | current | new | Ce que fait pacman |
| --- | --- | --- | --- |
| X | X | X | Écrase, en silence (contenu identique ; cela met à jour les dates et les permissions) |
| X | X | Y | Écrase avec le nouveau fichier, en silence : vous ne l'avez jamais modifié, donc la nouvelle version peut contenir des correctifs. C'est la seule fusion automatique que fait pacman |
| X | Y | X | Garde le vôtre et écarte le nouveau fichier, en silence |
| X | Y | Y | Écrase, en silence (contenu identique) |
| X | Y | Z | Garde le vôtre, installe le nouveau sous le nom `.pacnew` **et vous avertit** : la fusion est votre travail |

La ligne `.pacnew` est celle qui compte. Deux précisions de la page : cela peut arriver même pour des fichiers que vous n'avez pas modifiés, car l'installation d'un paquet peut changer des fichiers appartenant à un autre paquet ; et l'avertissement s'affiche pendant la mise à jour, donc lisez la sortie.

`.pacsave` est le pendant à la suppression : quand un paquet est supprimé et que vous aviez modifié un de ses fichiers de sauvegarde, ce fichier est renommé avec cette extension et reste après la disparition du reste du paquet. `pacman -Rn` supprime tout, donc aucun `.pacsave` n'est créé.

**Pacman ne gère pas ces fichiers à votre place.** Pour les trouver, la page donne `find /etc -name '*.pacnew' -o -name '*.pacsave'` (remplacez `/etc` par `/` pour tout le disque), ou `locate` après `updatedb`, ou le journal de pacman : `grep '\.pacnew\|\.pacsave' /var/log/pacman.log`. Le journal liste chaque fichier de ce type qui a jamais existé, pas seulement ceux qui sont encore sur le disque.

Pour les traiter, la page présente `pacdiff` de `pacman-contrib`. Son manuel dit qu'il cherche les fichiers `.pacorig`, `.pacnew` et `.pacsave` à partir des entrées de sauvegarde de la base de pacman locale (`--pacmandb`, la valeur par défaut ; `--find` et `--locate` sont les recherches plus approfondies), puis vous propose une action. L'outil de comparaison par défaut est `vim -d` ; définissez `DIFFPROG` pour en utiliser un autre. L'avertissement de la page est ferme : même si vous n'avez pas modifié un fichier, **n'écrasez pas aveuglément un fichier en service avec son `.pacnew`**. Comparez et fusionnez.

## Ce qui reste derrière

Après une mise à jour, regardez ce que pacman ne nettoie pas pour vous :

- **Les orphelins.** `pacman -Qtd` liste les paquets installés comme dépendances dont plus rien n'a besoin (les mêmes options que le `-Qdt` du chapitre 7). Si l'un d'eux est encore nécessaire, changez sa raison d'installation en explicite ; sinon, supprimez-le.
- **Les paquets étrangers.** `pacman -Qm` liste les paquets qui ne sont plus dans un dépôt, ce qui comprend ceux que vous avez installés à la main depuis l'AUR. Après une mise à jour, `rebuild-detector` identifie les paquets non officiels qui doivent être reconstruits. Le wiki conseille de limiter le nombre de paquets non officiels et de vérifier périodiquement lesquels sont vraiment utilisés.
- **La liste des miroirs.** La qualité des miroirs varie avec le temps et certains tombent en panne ; la page dit de la mettre à jour.
- **Les firmwares.** Les mises à jour logicielles ne suffisent pas : `fwupd` est le mécanisme complet de mise à jour des firmwares pour Linux.
- **L'espace disque.** Le cache des paquets (chapitre 7), les paquets inutilisés, et l'ancienne configuration dans `~/.config`, `~/.cache` et `~/.local/share`. Les liens symboliques cassés peuvent être listés avec une commande `find` qui écarte `/dev`, `/proc`, `/run` et `/sys` et affiche `-xtype l` ; la page dit d'examiner la liste et de ne pas tout supprimer aveuglément, car certains ont une utilité.

## Sauvegardes, et le noyau que vous gardez en réserve

Le wiki le dit sans détour : les erreurs de traitement corrompent les données avec le temps, et les supports tombent en panne. Ses conseils, par ordre de coût : **sauvegardez avant de modifier** un fichier de configuration (certains éditeurs peuvent le faire pour vous) ; **gardez une liste des paquets installés** pour qu'une réinstallation puisse recréer l'environnement ; gardez une copie de la **base de données de pacman** ; suivez vos **dotfiles** (la configuration du répertoire personnel) avec Git ; et surtout, **automatisez les sauvegardes et testez la restauration**, car une sauvegarde que vous n'avez jamais restaurée est un espoir.

Une assurance bon marché contre une mauvaise mise à jour du noyau est un second noyau. Le wiki suggère `linux-lts`, un noyau alternatif à support amont de longue durée, disponible dans le dépôt `core`, utile comme solution de repli si une nouvelle version du noyau pose problème. Pour le démarrer, le chargeur d'amorçage a besoin d'une entrée pour `vmlinuz-linux-lts` et `initramfs-linux-lts.img`. Avec le GRUB du chapitre 6, c'est encore la seconde tâche : `grub-mkconfig` ajoute une entrée pour chaque noyau installé, donc après avoir installé le paquet, vous le relancez.

## Récupération : démarrer l'image live, monter, chroot, réparer

Toute récupération de cette page suit la même séquence, et vous en connaissez déjà chaque partie :

1. **Démarrer l'image live** (chapitre 3), parce que le système installé ne peut pas se réparer lui-même.
2. **Monter le système** (chapitre 4) : le système de fichiers racine sur `/mnt`, puis la partition système EFI là où votre disposition la met (sur `/mnt/boot` dans ce cours).
3. **`arch-chroot` dedans** (chapitre 5), pour que les commandes agissent sur le système installé.
4. **Réparer**, puis `exit`, démonter et redémarrer.

Le wiki donne ces cas :

- **Une mise à jour interrompue** (coupure de courant, kernel panic, panne matérielle) fait généralement peu de dégâts mais laisse probablement le système impossible à démarrer. Après avoir monté et fait le chroot, cherchez dans `/var/log/pacman.log` les paquets qui ont été mis à jour dans la transaction qui a échoué et lancez `pacman -Syu` avec cette liste, pour qu'il les réinstalle et reprenne la mise à jour. Le wiki dit qu'il faut reproduire exactement la mise à jour pour que les bons scriptlets et hooks s'exécutent. (Il marque aussi cette section comme à compléter.)
- **« Unable to find root device » après un redémarrage.** Le plus probable est que l'initramfs a été corrompu pendant une mise à jour du noyau ; le wiki dit qu'un mauvais usage de `--overwrite` peut en être une cause. Essayez d'abord l'entrée de démarrage **fallback**, qui utilise `initramfs-linux-fallback.img`, puis reconstruisez l'image avec `mkinitcpio` (chapitre 6). Si cela échoue, faites la séquence de l'image live et réinstallez `mkinitcpio`, `systemd` et `linux` avec pacman ; réinstaller le paquet du noyau régénère l'initramfs, donc vous n'avez pas à le faire séparément.
- **pacman lui-même plante pendant une mise à jour.** Depuis l'image live, avec le système monté et ses systèmes de fichiers d'API montés aussi, lancez la mise à jour depuis l'image live sur le système monté (la page utilise `--root` avec `--cachedir`, et mentionne `--sysroot`). Un **pacman lié statiquement**, `pacman-static`, existe pour le cas où les bibliothèques du système sont trop cassées pour lancer le pacman normal ; notez qu'il vient de l'AUR (chapitre 8), et la page dit qu'un système peut être trop cassé pour le construire, donc la décision de le préparer avant le jour où vous en aurez besoin est à prendre tôt. La section sur les paquets invalides ou corrompus est signalée par le wiki comme périmée, donc consultez la page en ligne pour ce qui s'applique à la version de pacman que vous utilisez.
- **GRUB ne démarre pas le système :** les deux shells du chapitre 6 et leurs causes habituelles.

Votre compétence dans une mauvaise heure n'est pas de vous souvenir d'une commande ; c'est de connaître la séquence et de l'avoir répétée une fois.

## Pratique : une routine, une panne contrôlée

Dans la VM, depuis le gestionnaire de VM, prenez d'abord un **instantané** (snapshot), pour que l'exercice ne puisse jamais coûter plus qu'une réinitialisation. Puis :

```text
Routine:   read the news -> pacman -Syu -> find .pacnew/.pacsave (or pacdiff)
           -> pacman -Qtd and pacman -Qm -> systemctl --failed -> journalctl -b
           -> reboot if the kernel was upgraded
Break:     boot the live image, mount root and the ESP, arch-chroot,
           move /boot/grub/grub.cfg aside, exit, unmount, reboot
Observe:   what does GRUB show? which prompt is it?
Repair:    live image again -> mount -> arch-chroot -> regenerate grub.cfg -> reboot
```

Notez les commandes que vous avez utilisées pour chaque étape et l'invite que GRUB a affichée. La page GRUB cite un `grub.cfg` manquant parmi les causes d'arrivée dans un shell, donc attendez-vous à en voir un, et comparez avec ce que vous voyez. Si la réparation ne marche pas, restaurez l'instantané et recommencez ; l'important est la séquence.

Erreurs courantes : mettre à jour sans support live à portée de main ; ignorer les avertissements `.pacnew` jusqu'à la mise à jour suivante ; écraser une configuration en service avec son `.pacnew` ; supprimer des fichiers `.pacsave` sans les regarder ; et répéter une panne sur une machine sans instantané.

## Sur le terrain : journaux, chronologies et montage en lecture seule

La même séquence de l'image live est la façon dont un administrateur ou un enquêteur lit une machine **sans exécuter ses propres logiciels**. Monter le disque en lecture seule, ce qui est une précaution standard plutôt que quelque chose de ces pages du wiki, garde les preuves inchangées, et les journaux donnent une chronologie : `journalctl -b` pour le démarrage, `/var/log/pacman.log` pour ce qui a été installé ou mis à jour et quand.

Sur votre propre VM, en lecture seule : ajoutez à `machine-card.txt` la date de la dernière mise à jour complète (d'après `/var/log/pacman.log`), le nombre de fichiers `.pacnew` et `.pacsave`, la sortie de `pacman -Qtd`, et si `systemctl --failed` liste quelque chose. Ne changez rien, et n'examinez que des systèmes qui vous appartiennent ou que vous avez la permission écrite d'examiner.

## Points clés : maintenance et récupération

- Mettez à jour régulièrement et complètement : lisez les actualités, mettez à jour, agissez sur les alertes, fusionnez les fichiers `.pacnew`, redémarrez ou relancez, puis vérifiez les services en échec et le journal.
- Jamais `-Sy` seul ; si `-Syu` échoue dans sa partie mise à jour, réparez avant toute autre opération sur les paquets. Évitez `--overwrite` et `-d` sauf si les développeurs d'Arch le disent.
- pacman compare les sommes de contrôle original, current et new ; quand les trois diffèrent, il garde votre fichier et écrit `.pacnew`. Fusionnez à la main ; utilisez `pacdiff` ; n'écrasez jamais aveuglément.
- Après les mises à jour : orphelins (`-Qtd`), paquets étrangers (`-Qm`), reconstructions, miroirs, firmwares, espace disque.
- Sauvegardez avant de modifier, listez vos paquets, automatisez les sauvegardes et testez la restauration.
- Gardez un repli : l'image live, et le noyau `linux-lts` avec une entrée de démarrage.
- La récupération, c'est : démarrer le live, monter la racine puis l'ESP, `arch-chroot`, réparer, quitter. Répétez-la une fois dans une VM.

```quiz
`pacman -Syu` termine la synchronisation de la base mais échoue pendant la mise à jour elle-même. Que dit le wiki de faire ?
- [ ] Relancer pacman -Sy et installer les paquets un par un
- [x] Résoudre l'erreur et terminer la mise à jour avant toute autre opération sur les paquets, parce que la synchronisation a déjà réussi
- [ ] Supprimer les bases de synchronisation et recommencer avec pacman -S
> La note de la page : la partie -Sy a déjà réussi, donc une mise à jour à moitié terminée est un état de mise à jour partielle. L'erreur doit être résolue et la mise à jour terminée d'abord.
```

```quiz
Vous avez modifié un fichier de configuration. La mise à jour d'un paquet contient une nouvelle version différente, et la version d'origine livrée diffère aussi de la vôtre. Que fait pacman ?
- [ ] Écrase votre fichier avec le nouveau
- [ ] Garde silencieusement votre fichier et abandonne le nouveau
- [x] Garde votre fichier, installe le nouveau avec l'extension .pacnew et vous avertit
> Quand original, current et new diffèrent tous, pacman ne peut pas les fusionner : il laisse le fichier actuel, écrit la nouvelle version en .pacnew et attend que vous fusionniez.
```

```quiz
Quelle commande du wiki trouve les fichiers .pacnew et .pacsave sous /etc ?
- [ ] pacman -Qm /etc
- [x] find /etc -name '*.pacnew' -o -name '*.pacsave'
- [ ] pacman -Qo /etc/pacnew
> La page donne cette commande find (remplacez /etc par / pour tout le disque), et suggère aussi locate, grep sur /var/log/pacman.log, et pacdiff.
```

```quiz
Une mise à jour interrompue a laissé le système impossible à démarrer. Quel est le premier geste ?
- [ ] Réinstaller Arch de zéro
- [ ] Lancer pacman -Syu depuis le système cassé
- [x] Démarrer l'image live, monter le système de fichiers racine et l'ESP, et faire arch-chroot dans le système
> Le schéma de récupération est le même pour tous les cas : depuis l'image live, vous montez, faites le chroot, puis réparez, par exemple en rejouant les paquets mis à jour listés dans /var/log/pacman.log.
```

```flashcard
Quelle est la routine de maintenance après avoir lu les actualités ?
---
Lancer un pacman -Syu complet et lire ses alertes, fusionner les fichiers .pacnew et .pacsave, redémarrer les services ou la machine, puis vérifier systemctl --failed et journalctl -b, et chercher les orphelins et les paquets étrangers.
```

```flashcard
Quelles sont les quatre étapes d'une récupération depuis l'image live ?
---
Démarrer l'image live, monter le système de fichiers racine puis la partition système EFI, faire arch-chroot dedans, réparer, puis exit, démonter et redémarrer.
```

```explain
Avec vos propres mots : pourquoi pacman écrit-il un fichier .pacnew au lieu d'écraser votre configuration, et pourquoi est-il dangereux de copier le .pacnew sur le fichier en service sans comparer ?
---
Pacman ne peut pas savoir comment fusionner les changements que j'ai faits avec ceux du paquet, donc il garde mon fichier et enregistre le nouveau à côté. Copier le .pacnew sur le fichier en service jetterait mes modifications et pourrait casser le logiciel, et le nouveau fichier peut aussi contenir des changements dont le logiciel a maintenant besoin. La voie sûre est de comparer les deux, par exemple avec pacdiff, et de fusionner ce qui compte.
```

```resources
- title: System maintenance, ArchWiki
  url: https://wiki.archlinux.org/title/System_maintenance
  source: archwiki
  kind: reference
  why: La routine de ce chapitre en entier : lire les actualités, les commandes à éviter, les mises à jour partielles, le redémarrage après les mises à jour, les orphelins, les firmwares, le nettoyage, les sauvegardes et l'astuce linux-lts. Elle change ; elle l'emporte sur ce chapitre. (En anglais.)
  checked: 2026-12-18
- title: pacman/Pacnew and Pacsave, ArchWiki
  url: https://wiki.archlinux.org/title/Pacman/Pacnew_and_Pacsave
  source: archwiki
  kind: reference
  why: La comparaison de trois sommes de contrôle et ses cinq issues, comment trouver les fichiers .pac*, et les outils tiers pour fusionner. (En anglais.)
  checked: 2026-12-18
- title: pacman, ArchWiki (Troubleshooting section)
  url: https://wiki.archlinux.org/title/Pacman
  source: archwiki
  kind: reference
  why: Les cas de récupération utilisés ici : une mise à jour interrompue, « Unable to find root device », un pacman planté et le pacman statique. Deux de ses sections sont signalées comme périmées ou à compléter. (En anglais.)
  checked: 2026-12-17
- title: pacdiff(8), manage .pac* files
  url: https://man.archlinux.org/man/pacdiff.8
  source: manpage
  kind: reference
  why: Ce que cherche pacdiff, les recherches --pacmandb, --find et --locate, et comment choisir le programme de comparaison. (En anglais.)
  checked: 2026-12-18
- title: Soname
  url: https://en.wikipedia.org/wiki/Soname
  source: wikipedia
  kind: detour
  why: Ce qu'est un soname et pourquoi un nouveau numéro signale un changement incompatible : pourquoi une mise à jour de bibliothèque peut casser un programme, et pourquoi les mises à jour partielles ne sont pas prises en charge. (En anglais.)
  checked: 2026-09-04
```
