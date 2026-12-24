# Dotfiles, XDG et Git : une configuration que l'on peut rejouer

> Objectifs : dire ce que sont les dotfiles et où la spécification XDG Base Directory place les fichiers de l'utilisateur ; classer un programme comme pris en charge, partiel ou codé en dur et appliquer le contournement que donne le wiki ; suivre une configuration avec un dépôt Git nu et la rejouer sur un répertoire personnel vierge ; et gérer les différences propres à chaque machine ainsi que les secrets.
>
> Instantané : écrit d'après la page dotfiles de l'ArchWiki (dernière modification le 20 août 2026), la page XDG Base Directory (6 décembre 2026) et la spécification XDG elle-même (version 0.8, publiée le 8 mai 2021), telles qu'elles ont été lues aux dates indiquées dans les ressources. Les étapes Git ont été exécutées avec Git 2.43.0 dans des répertoires personnels jetables. Le wiki signale lui-même que ses tableaux de prise en charge sont périmés et à compléter : prenez donc les lignes par programme comme des indices ; les pages en ligne ont toujours raison.

Le chapitre 12 s'est terminé sur un bureau que vous avez configuré. Toute cette configuration est faite de fichiers dans votre répertoire personnel, et une réinstallation, une mise à jour qui casse ou une deuxième machine obligent à tout refaire si vous ne pouvez pas la rejouer. Ce chapitre traite de l'endroit où ces fichiers devraient se trouver, des programmes qui ignorent la règle, et de la façon de les placer sous gestion de versions pour que restaurer une installation tienne en quelques commandes.

## Ce qu'est un dotfile

La description du wiki : la configuration des applications propre à un utilisateur est traditionnellement stockée dans des **dotfiles**, des fichiers dont le nom commence par un point. `ls` les cache et `ls -A` les montre (le cours Les bases de Linux a traité les fichiers cachés). Chaque programme a choisi son propre nom : `~/.bashrc`, `~/.tmux.conf`, `~/.xinitrc`, et votre répertoire personnel se remplit.

Le fait de les cacher est un accident de l'histoire, pas un choix de conception : voyez la digression dans les ressources. L'encombrement est le problème que la section suivante traite.

## La spécification XDG Base Directory

La page du wiki dit qu'elle résume la spécification, dont la version 0.8 est celle liée dans les ressources, et vous demande de lire le texte complet. Elle définit où un programme doit mettre ce qu'il écrit pour un utilisateur :

| Variable | Ce qui s'y trouve | Valeur par défaut | L'équivalent à l'échelle du système |
| --- | --- | --- | --- |
| `XDG_CONFIG_HOME` | la configuration propre à l'utilisateur | `$HOME/.config` | `/etc` |
| `XDG_DATA_HOME` | les fichiers de données propres à l'utilisateur | `$HOME/.local/share` | `/usr/share` |
| `XDG_STATE_HOME` | l'état qui doit persister d'un redémarrage à l'autre, comme l'historique ou les fichiers ouverts | `$HOME/.local/state` | `/var/lib` |
| `XDG_CACHE_HOME` | les données en cache non essentielles | `$HOME/.cache` | `/var/cache` |
| `XDG_RUNTIME_DIR` | sockets, tubes et autres fichiers qui durent le temps d'une connexion | aucune ; `pam_systemd` fixe `/run/user/$UID` | aucun |

Les règles à retenir, tirées de la spécification :

- Si une variable n'est pas définie ou est vide, un programme utilise la valeur par défaut. Les chemins doivent être absolus ; un chemin relatif est invalide et doit être ignoré.
- Si un programme doit créer l'un de ces répertoires, il devrait utiliser le mode `0700`.
- Le répertoire d'exécution vous appartient, n'est accessible que par vous (mode `0700`), est lié à votre session de connexion et peut être un système de fichiers en mémoire : il n'est donc pas fait pour de gros fichiers.
- Deux listes, `XDG_DATA_DIRS` (par défaut `/usr/local/share/:/usr/share/`) et `XDG_CONFIG_DIRS` (par défaut `/etc/xdg`), fonctionnent comme `PATH` : séparées par des deux-points, la première étant la plus importante, et votre propre répertoire personnel l'emporte sur toutes.

Le wiki ajoute que seule `XDG_RUNTIME_DIR` est définie par défaut, par `pam_systemd(8)`, et que vous définissez vous-même les autres si vous voulez qu'elles existent comme variables (sa page Environment variables dit où ; elle n'a pas été lue pour ce chapitre). Puisque « non définie » veut dire « utiliser la valeur par défaut », les scripts ne doivent pas supposer que la variable est définie. L'idiome qui gère les deux cas :

```text
$ echo "${XDG_CONFIG_HOME:-$HOME/.config}"
/root/.config
```

(Cette sortie vient de l'environnement de test jetable, où la variable n'était pas définie et où l'utilisateur était root.)

Pourquoi quatre répertoires au lieu d'un ? La séparation vous dit quoi faire de chaque sorte de fichier. Notre règle empirique, pas celle du wiki : **suivre la configuration, sauvegarder les données, ignorer le cache**, et traiter l'état comme un historique que vous voudrez peut-être garder mais ne jamais modifier à la main. Un programme qui suit la règle rend cela facile ; celui qui ne la suit pas éparpille les quatre sortes dans des dotfiles.

## Qui la suit : pris en charge, partiel, codé en dur

La spécification date de 2003 (les mots du wiki). Le wiki tient un catalogue, avec trois groupes :

- **Pris en charge** : le programme lit lui-même les chemins XDG.
- **Partiel** : on peut l'y amener, avec une variable d'environnement, une option ou un alias.
- **Codé en dur** : aucun contournement n'existe qui évite de modifier le source, d'évaluer du code dans une variable ou de passer par des options de compilation. La règle du wiki sur ce qui compte comme contournement est voulue : la configuration doit rester portable d'un système à l'autre.

Quelques lignes, à la date de rédaction :

| Programme | Statut | Ce que dit le wiki |
| --- | --- | --- |
| Git | Pris en charge | `XDG_CONFIG_HOME/git/config`, `ignore`, `attributes`, `credentials` |
| tmux | Pris en charge | `~/.config/tmux/tmux.conf` depuis la 3.1 ; la forme `XDG_CONFIG_HOME` depuis la 3.2 |
| sway | Pris en charge | `XDG_CONFIG_HOME/sway/config` |
| nano, htop | Pris en charge | sous `XDG_CONFIG_HOME/nano` et `XDG_CONFIG_HOME/htop/htoprc` |
| zsh | Partiel | `ZDOTDIR=$XDG_CONFIG_HOME/zsh` ; le fichier qui la définit doit rester à l'emplacement par défaut, sauf si le système la définit plus tôt |
| GnuPG, Docker, wget, readline, xinit | Partiel | `GNUPGHOME`, `DOCKER_CONFIG`, `WGETRC`, `INPUTRC`, `XINITRC` et `XSERVERRC` |
| Bash | Codé en dur | `~/.bashrc` et ses compagnons restent ; le conseil du wiki est de ne déplacer que l'historique, avec `HISTFILE="$XDG_STATE_HOME"/bash/history` |

Trois leçons de la lecture de tout le catalogue :

1. **Le chemin hérité peut l'emporter.** Plusieurs programmes pris en charge continuent d'utiliser l'ancien emplacement s'il existe. Le wiki le note pour Emacs (les chemins hérités ont la priorité et Emacs ne crée jamais le répertoire XDG), pour Firefox (l'ancien `~/.mozilla/firefox` est utilisé s'il est présent) et pour d'autres. Migrer, c'est écarter l'ancien fichier, pas seulement créer le nouveau.
2. **Les contournements exigent que la variable soit définie avant le démarrage du programme.** La ligne zsh est le paradoxe de l'amorçage en miniature : la variable qui déplace les fichiers de zsh doit être définie dans un fichier que zsh trouve sans elle.
3. **Certains ne bougeront jamais.** Le groupe codé en dur comprend des entrées marquées « will not fix ». Choisissez vos batailles : déplacez ce qui est facile, suivez ce qui existe.

Pour trouver les fautifs, le wiki nomme `xdg-ninja` (AUR), qui détecte dans votre répertoire personnel les fichiers indésirables qui pourraient être déplacés, et `boxxy`, qui enveloppe un programme et redirige ce qu'il écrit. Ce sont tous deux des paquets extérieurs aux dépôts officiels dans la liste du wiki : le chapitre 8 s'applique avant de les installer.

Un idiome, testé, pour le conseil sur l'historique de Bash : la forme du wiki exige que `XDG_STATE_HOME` soit définie, et la forme qui connaît la valeur par défaut, non.

```text
d="${XDG_STATE_HOME:-$HOME/.local/state}/bash"
mkdir -p "$d"
HISTFILE="$d/history"
```

## Suivre la configuration avec Git

Le wiki dit que c'est une pratique courante de suivre ses dotfiles avec un système de gestion de versions, pour voir les changements et synchroniser les machines. Il liste deux familles d'approches : suivre les fichiers **directement** dans le répertoire personnel, ou les garder dans un sous-répertoire et les **lier par des liens symboliques, les copier ou les générer** avec un script ou un outil dédié. Nous commençons par l'approche directe, qui n'exige que Git et aucun lien symbolique.

### Méthode 1 : un dépôt dans votre répertoire personnel, qui ignore tout

Lancez `git init` dans `~` et mettez un seul `*` dans `.gitignore`, puis ajoutez les fichiers de force. Le wiki nomme deux inconvénients, et le second se vérifie facilement : après `echo x > newfile`, `git status -s` n'a rien affiché, donc vous ne voyez plus quels fichiers ne sont pas suivis. Le premier inconvénient est qu'un dépôt dans votre répertoire personnel vous trompe sur celui dans lequel vous êtes, chaque fois que vous oubliez d'en initialiser un dans un projet.

### Méthode 2 : un dépôt nu et un alias

L'alternative du wiki, qui dit qu'elle a été popularisée sur Hacker News, tient en trois commandes :

```text
$ git init --bare ~/.dotfiles
$ alias dotfiles='/usr/bin/git --git-dir="$HOME/.dotfiles/" --work-tree="$HOME"'
$ dotfiles config status.showUntrackedFiles no
```

Lisez-la morceau par morceau. Un dépôt **nu** (bare) ne contient que l'historique, sans fichiers extraits. `--git-dir` dit où est l'historique et `--work-tree` dit où vivent les fichiers : l'alias fait donc traiter par Git votre répertoire personnel comme l'arbre de travail d'un dépôt stocké ailleurs. La dernière ligne empêche `dotfiles status` de lister tout le reste de `~`. Dès lors, `dotfiles add`, `dotfiles commit`, `dotfiles log` et `dotfiles push` se comportent comme d'habitude, et un simple `git` dans vos autres projets n'est pas affecté. Un alias tapé dans un terminal ne dure que pour ce shell ; mettez la ligne dans `~/.bashrc` (et suivez `~/.bashrc` lui-même) pour qu'il survive.

Sur un nouveau système, la relecture du wiki tient en quatre commandes :

```text
$ git clone --bare <git-repo-url> $HOME/.dotfiles
$ alias dotfiles='/usr/bin/git --git-dir="$HOME/.dotfiles/" --work-tree="$HOME"'
$ dotfiles checkout
$ dotfiles config --local status.showUntrackedFiles no
```

Elle s'arrêtera en général à la troisième, parce qu'un compte neuf a déjà un `.bashrc` d'origine. Sortie réelle du test (Git 2.43.0 ; la formulation du wiki diffère un peu, car le texte des messages de Git change d'une version à l'autre) :

```text
error: The following untracked working tree files would be overwritten by checkout:
	.bashrc
Please move or remove them before you switch branches.
Aborting
```

Vous avez deux issues. `dotfiles checkout -f` écrase les fichiers existants, c'est la destructrice. L'approche plus sûre du wiki est un court script qui déplace d'abord chaque fichier en conflit dans `.dotfiles-backup/`, puis fait l'extraction. Dans le test, le script a mis de côté le `.bashrc` d'origine et le `checkout` suivant a réussi, en laissant en place le contenu suivi.

Sans aucun dépôt distant, le wiki montre qu'un **bundle** transporte l'historique dans un seul fichier : `dotfiles bundle create --progress dotfiles.bundle --all` sur la machine source et `git clone --bare dotfiles.bundle $HOME/.dotfiles` sur la cible. Le test a cloné depuis un bundle et listé correctement les fichiers suivis.

### Deux choses à surveiller : les permissions et les secrets

- **Permissions.** Le wiki note que Git ne stocke pas les permissions des fichiers. Dans le test, un fichier suivi en mode `600` est revenu en `644` après la relecture, comme l'autre fichier suivi. (Connaissance générale, pas tirée de la page : Git n'enregistre que le fait qu'un fichier soit exécutable ou non.) Un fichier qui doit rester privé doit être corrigé avec `chmod` après l'extraction, ou ne pas être suivi du tout.
- **Secrets.** Un fichier suivi est une copie dans l'historique pour toujours : le supprimer plus tard ne l'enlève pas des commits précédents. Le conseil du wiki renvoie à sa page Git pour filtrer les informations confidentielles, qui n'a pas été lue pour ce chapitre. Notre règle : gardez le dépôt **privé** tant que vous n'avez pas listé tous les fichiers suivis avec `dotfiles ls-files` et lu chacun d'eux.

Un détail rejoint le tableau ci-dessus : Git lui-même lit `XDG_CONFIG_HOME/git/config`. Dans le test, quand seul `~/.config/git/config` existait et qu'il n'y avait pas de `~/.gitconfig`, `git config --global` modifiait le fichier XDG : vos réglages Git peuvent donc vivre dans l'arborescence de configuration suivie, comme tout le reste.

## Configuration propre à chaque machine

Un portable et un fixe veulent rarement des fichiers identiques. Le wiki donne deux réponses avant de suggérer un outil :

- **Les branches.** Gardez une branche `master` pour tout ce qui est partagé, et une branche par machine ; validez les changements propres à une machine sur sa branche, et rebasez chaque branche de machine sur master chaque fois que la configuration partagée change.
- **Des conditions dans le fichier.** Pour la configuration du shell, testez le nom de la machine. Voici l'exemple du wiki, qui a affiché `other` sur une machine qui ne s'appelait pas `archlaptop` :

```text
if [[ "$(hostname)" == "archlaptop" ]]; then
    # commandes propres au portable ici
else
    # commandes pour un fixe ou un serveur
fi
```

Le wiki dit que la même idée marche pour `.Xresources`. Si le rebasage est trop pénible, il liste des outils qui regroupent les fichiers en profils ou les traitent comme des modèles. Une sélection, à la date de rédaction, avec la provenance de chacun :

| Outil | Dans les dépôts ? | Regroupement | Traitement |
| --- | --- | --- | --- |
| GNU Stow | officiel (`stow`) | par répertoire | aucun |
| chezmoi | officiel | par répertoire | modèles Go |
| yadm | officiel | par classe, système, distribution, nom d'hôte ou utilisateur | modèles intégrés, Jinja2 ou ESH, facultatifs |
| vcsh | officiel | un dépôt par groupe | aucun |
| dotbot | AUR | un fichier de configuration | aucun |

Plusieurs d'entre eux enveloppent Git pour ceux qui préfèrent ne pas y toucher (la liste « tools wrapping Git » du wiki). Notre conseil : commencez par le dépôt nu, puisqu'il n'exige rien d'installé, et passez à un outil seulement quand les différences entre machines commencent à gêner.

Le wiki tient aussi un tableau de dépôts de dotfiles publiés par des utilisateurs d'Arch, avec leur shell, leur gestionnaire de fenêtres, leur éditeur et leur terminal. C'est le meilleur endroit pour voir comment d'autres configurent sway, i3, tmux ou Neovim. Il avertit aussi que rien n'y est vérifié par l'équipe d'Arch. Traitez-le comme le chapitre 8 traite l'AUR : lisez avant d'exécuter, car une configuration de shell s'exécute chaque fois qu'un shell démarre.

## Pratique : suivre, rejouer et restaurer un répertoire personnel

Faites ceci dans la VM, après un **instantané**. Les étapes Git ci-dessous ont été exécutées dans des répertoires personnels jetables ; les parties propres à Arch (votre vrai répertoire personnel, le déplacement de l'historique) ne l'ont pas été.

```text
Préparer :  cd ~
            echo 'alias ll="ls -l"' >> ~/.bashrc
            mkdir -p ~/.config/demo && echo 'greeting = hello' > ~/.config/demo/demo.conf
Suivre :    git init --bare ~/.dotfiles
            alias dotfiles='/usr/bin/git --git-dir="$HOME/.dotfiles/" --work-tree="$HOME"'
            dotfiles config status.showUntrackedFiles no
            dotfiles add .bashrc .config/demo/demo.conf
            dotfiles commit -m "first"
            dotfiles ls-files
Rejouer :   mkdir /tmp/newhome && echo stock > /tmp/newhome/.bashrc
            git clone --bare ~/.dotfiles /tmp/newhome/.dotfiles
            alias newdot='/usr/bin/git --git-dir=/tmp/newhome/.dotfiles --work-tree=/tmp/newhome'
            newdot checkout                     (attendez-vous à l'erreur ci-dessus)
            mkdir /tmp/newhome/backup && mv /tmp/newhome/.bashrc /tmp/newhome/backup/
            newdot checkout && cat /tmp/newhome/.bashrc
Mode :      chmod 600 sur un fichier suivi, le valider, rejouer, puis stat -c '%a %n' sur les deux copies
XDG :       echo "${XDG_CONFIG_HOME:-$HOME/.config}"
            ls -A ~ | head -30                  (classez chacun selon les trois groupes du wiki)
            déplacez l'historique de Bash comme dans l'idiome ci-dessus
Restaurer : modifiez ~/.bashrc, lancez dotfiles diff, puis dotfiles checkout -- .bashrc
```

Notez : la sortie de `dotfiles ls-files` ; le texte exact de l'erreur de `checkout` sur votre version de Git ; le mode avant et après la relecture ; et, pour votre propre répertoire personnel, quels dotfiles tombent dans quel groupe. Attendu d'après le test : l'erreur nomme `.bashrc`, la voie de la sauvegarde permet au second `checkout` de réussir, le mode `600` revient en `644`, et `dotfiles checkout -- .bashrc` remet en place la version validée.

Si quelque chose échoue, restaurez l'instantané. Erreurs courantes : oublier `status.showUntrackedFiles no`, de sorte que `dotfiles status` déborde de tous les fichiers du répertoire personnel ; utiliser `checkout -f` sur une vraie configuration ; lancer `dotfiles add .` (qui ajoute tout ce qui se trouve sous votre répertoire personnel, secrets et caches compris) ; un alias qui existe dans un shell et pas dans le suivant ; et pousser vers un dépôt distant public avant d'avoir lu chaque fichier suivi.

## Sur le terrain : rejouable, vérifiable et facile à divulguer

- **Administration système.** Une configuration que l'on peut rejouer est une machine que l'on peut reconstruire, et l'historique Git est un journal de qui a changé quoi et quand, avec la dernière version qui marchait à un `checkout` de distance. C'est exactement le secours de la casse volontaire du chapitre 12. (Placer la configuration d'un serveur sous gestion de versions suit la même idée ; c'est une pratique générale, que ces pages ne couvrent pas.)
- **Ingénierie de la sécurité.** Le dépôt est le risque : les fichiers de configuration contiennent des jetons et des identifiants, et le catalogue du wiki lui-même cite le fichier d'identifiants de Git et le répertoire personnel de GnuPG parmi les endroits où les programmes écrivent. Un dépôt distant privé, une relecture de `dotfiles ls-files` et une liste d'exclusion pour les secrets sont les contrôles. L'autre moitié est la confiance : les dotfiles de quelqu'un d'autre sont du code qui s'exécute comme vous.
- **Forensique.** L'endroit où un programme garde ses fichiers vous dit où chercher. Si l'historique de Bash a été déplacé, comme le suggère le wiki, il se trouve sous `XDG_STATE_HOME/bash/history` et plus dans `~/.bash_history` : vérifiez donc les deux, et vérifiez aussi le chemin hérité d'un programme pris en charge, car c'est peut-être celui qui sert. `git log` sur un fichier suivi est une chronologie des changements qui l'ont touché.
- **Tests d'intrusion.** Un répertoire personnel est une carte de ce qu'un utilisateur exécute et de ce à quoi il se connecte. Le lister et lire ce qui s'y trouve en clair vous apprend ce qu'un attaquant pourrait lire, et ce qu'il ne faut jamais y laisser. Ne vous exercez que sur votre propre VM.

Sur votre propre VM, en lecture seule, ajoutez à `machine-card.txt` : le nombre de dotfiles dans votre répertoire personnel (`ls -A ~ | grep -c '^\.'`), ceux que les tableaux du wiki marquent comme codés en dur, l'endroit où votre historique Bash est écrit (`echo "$HISTFILE"`), et le résultat de `dotfiles ls-files | grep -i -e cred -e token -e secret -e key`. Cette dernière commande ne repère que des **noms de fichiers**, pas des contenus ; c'est un premier regard, pas une analyse. Ne changez rien, et n'examinez que des systèmes qui vous appartiennent ou pour lesquels vous avez une autorisation écrite.

## Points clés : dotfiles, XDG et Git

- Les dotfiles sont de la configuration propre à l'utilisateur dont le nom commence par un point ; `ls -A` les montre.
- La spécification XDG sépare configuration, données, état, cache et fichiers d'exécution, avec des valeurs par défaut dans `~/.config`, `~/.local/share`, `~/.local/state` et `~/.cache`. « Non définie » veut dire la valeur par défaut, et les chemins doivent être absolus.
- Les programmes sont pris en charge, partiels ou codés en dur. Les chemins hérités peuvent l'emporter sur les nouveaux, les variables de contournement doivent être définies avant le démarrage du programme, et certains ne bougeront jamais.
- Un dépôt nu plus un alias suit votre répertoire personnel sans liens symboliques ; `status.showUntrackedFiles no` garde son état lisible ; un bundle le rejoue sans dépôt distant.
- La relecture s'arrête quand des fichiers d'origine gênent : déplacez-les dans une sauvegarde avant `checkout`, et évitez `checkout -f` sur une vraie configuration.
- Git ne transporte pas les permissions, et les secrets validés restent dans l'historique. Gardez le dépôt privé tant que vous n'avez pas lu chaque fichier suivi.
- Les différences entre machines se gèrent avec des branches, des conditions dans les fichiers ou un outil ; commencez sans outil.

```quiz
Quelle variable contient les fichiers de configuration propres à l'utilisateur, et quelle est sa valeur par défaut ?
- [ ] XDG_DATA_HOME, par défaut $HOME/.local/share
- [x] XDG_CONFIG_HOME, par défaut $HOME/.config
- [ ] XDG_CACHE_HOME, par défaut $HOME/.cache
> La spécification nomme XDG_CONFIG_HOME pour la configuration, avec $HOME/.config par défaut quand la variable n'est pas définie ou est vide. Les données, l'état et le cache ont leurs propres variables.
```

```quiz
Un programme écrit son historique de commandes. Dans quel répertoire XDG la spécification dit-elle que l'état, comme l'historique, doit se trouver ?
- [ ] XDG_CACHE_HOME, parce que l'historique peut être reconstruit
- [ ] XDG_RUNTIME_DIR, parce qu'il est créé à la connexion
- [x] XDG_STATE_HOME, qui sert à l'état persistant d'un redémarrage à l'autre, comme l'historique
> La spécification donne l'historique et les fichiers ouverts comme exemples d'état, avec $HOME/.local/state par défaut. Le conseil du wiki pour Bash place HISTFILE sous XDG_STATE_HOME.
```

```quiz
Que fait `dotfiles config status.showUntrackedFiles no` dans la méthode du dépôt nu ?
- [ ] Elle empêche Git de suivre les fichiers qui ne sont pas déjà listés
- [x] Elle empêche dotfiles status de lister tous les fichiers non suivis du répertoire personnel
- [ ] Elle fait ignorer à Git les permissions des fichiers suivis
> L'arbre de travail est tout votre répertoire personnel : sans ce réglage, l'état listerait tout ce qui n'est pas suivi. Cacher les fichiers non suivis garde l'état lisible ; vous ajoutez toujours les fichiers explicitement.
```

```quiz
Sur une nouvelle machine, dotfiles checkout s'arrête avec « untracked working tree files would be overwritten ». Quelle est l'issue la plus sûre ?
- [ ] Lancer dotfiles checkout -f pour écraser les fichiers d'origine
- [x] Déplacer les fichiers en conflit dans un répertoire de sauvegarde, puis relancer l'extraction
- [ ] Supprimer le répertoire .dotfiles et cloner de nouveau
> L'option checkout -f écrase définitivement les fichiers existants. L'approche plus sûre du wiki déplace d'abord chaque fichier en conflit dans un répertoire de sauvegarde, ce que le test a reproduit.
```

```flashcard
Citez les quatre variables XDG courantes et leurs valeurs par défaut.
---
XDG_CONFIG_HOME, $HOME/.config ; XDG_DATA_HOME, $HOME/.local/share ; XDG_STATE_HOME, $HOME/.local/state ; XDG_CACHE_HOME, $HOME/.cache. Une cinquième, XDG_RUNTIME_DIR, n'a pas de valeur par défaut et est fixée à chaque connexion à /run/user/$UID.
```

```flashcard
Pourquoi un dépôt de dotfiles rejoué peut-il revenir avec de mauvais modes de fichiers, et que faire ?
---
Git ne stocke pas les permissions (il enregistre seulement si un fichier est exécutable) : un fichier en mode 600 revient donc avec le mode par défaut, par exemple 644. Corrigez avec chmod après l'extraction, ou ne suivez pas les fichiers qui doivent rester privés.
```

```explain
Avec vos propres mots : pourquoi suit-on la configuration mais pas le cache, et qu'est-ce qui pourrait mal tourner si vous validiez tout votre répertoire ~/.config dans un dépôt public ?
---
La configuration est ce que j'ai choisi et que je ne peux pas reconstruire automatiquement, alors que le cache est jetable et recréé par le programme : le suivre n'ajoute que du bruit et du volume. Un répertoire de configuration entier peut contenir des jetons, des identifiants ou des clés que des programmes y rangent, et une fois validés ils restent dans l'historique même si je supprime le fichier. Je relirais chaque fichier suivi, garderais le dépôt privé jusque-là, et mettrais les secrets dans une liste d'exclusion.
```

```resources
- title: dotfiles, ArchWiki
  url: https://wiki.archlinux.org/title/Dotfiles
  source: archwiki
  kind: reference
  why: La méthode du dépôt nu et de l'alias avec ses commandes de relecture et de sauvegarde, les bundles, la configuration par machine, un tableau d'outils avec leurs paquets et une liste de dépôts de dotfiles. Les tableaux changent ; la page l'emporte. (En anglais.)
  checked: 2026-12-19
- title: XDG Base Directory, ArchWiki
  url: https://wiki.archlinux.org/title/XDG_Base_Directory
  source: archwiki
  kind: reference
  why: Un résumé de la spécification et un long catalogue de programmes classés en pris en charge, partiels et codés en dur, avec contournements. La page signale elle-même des parties périmées ; à utiliser programme par programme. (En anglais.)
  checked: 2026-12-19
- title: XDG Base Directory Specification
  url: https://specifications.freedesktop.org/basedir/latest/
  source: other
  kind: reference
  why: La spécification elle-même : les variables de répertoires et leurs valeurs par défaut, les règles sur les chemins absolus et les modes de répertoires, le répertoire d'exécution et l'ordre de recherche des listes système. Assez courte pour être lue en entier. (En anglais.)
  checked: 2026-12-19
- title: A question about ls(1), TUHS mailing list
  url: https://www.tuhs.org/pipermail/tuhs/2019-April/017765.html
  source: other
  kind: detour
  why: Facultatif. Des historiens d'Unix se demandent pourquoi les premières versions de ls cachaient tout nom commençant par un point, et la réponse : sans doute une erreur de programmation, passée inaperçue parce qu'il existait très peu de dotfiles. (En anglais.)
  checked: 2026-12-18
```
