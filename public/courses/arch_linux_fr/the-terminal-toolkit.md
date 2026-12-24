# La boîte à outils du terminal : un shell, un multiplexeur et un éditeur

> Objectifs : dire quels fichiers de démarrage lit un shell et pourquoi l'ordre compte ; garder des programmes en marche après la fermeture d'un terminal avec tmux ; configurer Neovim à l'emplacement XDG et expliquer ce que sa configuration exécute
>
> Instantané : écrit d'après la page Zsh de l'ArchWiki (dernière modification le 23 juillet 2026), la page tmux (20 août 2026) et la page Neovim (22 août 2026), toutes lues le 19 décembre 2026. La page Bash n'a pas été lue : le comportement de Bash ci-dessous vient donc de l'exécution de Bash et de bash(1). Les commandes ont été exécutées avec zsh 5.9, tmux 3.4 et Neovim 0.9.5, en dehors d'Arch ; la page Neovim décrit la version 0.12, donc ce qui est plus récent que la 0.9.5 (le gestionnaire de greffons intégré, par exemple) n'a pas été exécuté. Les pages en ligne l'emportent.

Au chapitre 12, vous avez un bureau ; au chapitre 13, vous pouvez rejouer sa configuration. Pourtant, l'essentiel de la journée d'un utilisateur d'Arch se passe dans un terminal, et trois programmes le façonnent : le **shell** qui lit ce que vous tapez, un **multiplexeur** qui garde votre travail en vie, et un **éditeur** qui modifie vos fichiers. Les trois se configurent par de simples fichiers texte, ce qui explique pourquoi ils ont leur place dans le dépôt que vous avez construit au chapitre précédent.

Ce chapitre enseigne les idées qui survivent à n'importe quelle installation particulière : quand chaque fichier est lu, ce qui survit à quoi, et ce qu'une configuration a le droit d'exécuter. Il ne vous remet pas une configuration toute faite. Les pages du wiki portent de longues listes changeantes de conseils et de greffons, et ce sont elles qu'il faut parcourir pour cela.

## Trois programmes, trois fichiers de configuration

Un émulateur de terminal n'est qu'une fenêtre. À l'intérieur tourne un shell, qui lance des programmes. tmux se place entre les deux : l'émulateur parle à tmux, et tmux parle à votre shell. Neovim est simplement un programme de plus que le shell lance.

| Programme | Lit, par défaut | Passage à XDG |
| --- | --- | --- |
| Zsh | `~/.zshenv`, `~/.zprofile`, `~/.zshrc`, `~/.zlogin` | définir `ZDOTDIR` (les fichiers vivent alors dans ce répertoire) |
| tmux | `~/.tmux.conf` et `~/.config/tmux/tmux.conf` | utiliser le second chemin |
| Neovim | `~/.config/nvim/init.lua` ou `init.vim` | déjà là |

Ce tableau est la leçon du chapitre 13 appliquée : des trois, seul Neovim est parti de l'emplacement XDG, tmux accepte les deux, et Zsh a besoin d'une variable de contournement qui doit être définie avant que Zsh ne cherche ses fichiers. Le reste du chapitre explique chaque ligne.

## Choisir un shell

Il n'existe pas de meilleur shell. Bash est ce que vous avez après l'installation de base, Zsh est ce que l'image d'installation mensuelle utilise par défaut (le wiki le dit), et la page Fish du wiki, liée depuis la page Zsh, présente une troisième option avec coloration et suggestions intégrées. Choisissez selon ce que vous allez y faire.

Deux règles rendent le choix peu coûteux à changer. D'abord, écrivez les scripts pour un interpréteur précis sur une ligne `#!`, pour que votre shell interactif leur soit indifférent ; le cours sur les bases a traité les scripts. Ensuite, retenez ce que dit la page Zsh : Zsh n'est pas du `sh` POSIX par défaut, seulement après `emulate sh`, donc une habitude qui marche dans un shell peut ne pas marcher dans un autre.

Changer de shell de connexion est une étape qui a sa propre page de wiki, « Command-line shell#Changing your default shell », liée depuis la page Zsh ; lisez cette page plutôt qu'une copie ici, car une erreur à cette étape peut vous empêcher de vous connecter.

## Quels fichiers de démarrage s'exécutent, et quand

Un shell a deux propriétés indépendantes. Un **shell de connexion** (login shell) est le premier shell d'une session, comme celui que vous obtenez à la console ou par SSH. Un **shell interactif** est un shell qui lit vos commandes à une invite. Un shell peut être l'un, l'autre, les deux ou aucun, et les fichiers qu'il lit dépendent de la combinaison.

Bash, testé avec un répertoire personnel jetable :

- Un shell de connexion lit `~/.bash_profile` ; s'il n'existe pas, il se rabat sur `~/.profile`. Avec les deux présents, seul `~/.bash_profile` s'est exécuté.
- Un shell interactif qui n'est pas un shell de connexion lit `~/.bashrc`.
- Un arrangement courant, non testé ici, est que `~/.bash_profile` charge `~/.bashrc` avec `source`, pour qu'un shell de connexion ait les deux.

Zsh, d'après le wiki et confirmé en l'exécutant avec un `echo` dans chaque fichier :

| Commande | Fichiers lus, dans l'ordre |
| --- | --- |
| `zsh -c true` (ni connexion ni interactif) | `.zshenv` |
| `zsh -l -c true` (connexion) | `.zshenv`, `.zprofile`, `.zlogin` |
| `zsh -i -c true` (interactif) | `.zshenv`, `.zshrc` |
| `zsh -l -i -c true` (les deux) | `.zshenv`, `.zprofile`, `.zshrc`, `.zlogin` |

Les conseils du wiki découlent de cet ordre :

- `.zshenv` est lu par tous les Zsh, y compris celui d'un script : il ne doit donc rien afficher et ne supposer aucun terminal. C'est l'endroit des variables d'environnement, et de `ZDOTDIR`.
- `.zprofile` sert aux commandes de connexion et aux variables valables pour toute la session, et c'est là que le wiki dit de lancer automatiquement une session graphique.
- `.zshrc` sert à la mise en place interactive : invite, complétion, raccourcis clavier, historique.
- `.zlogin` s'exécute à la fin de la connexion. Le wiki dit de ne pas y démarrer de session graphique, parce qu'à ce stade la session peut contenir des réglages destinés seulement à un shell interactif.

Un avertissement propre à Arch, dans l'encadré du wiki : `/etc/zsh/zprofile` est livré avec une seule ligne qui charge `/etc/profile`, et la supprimer casse les scripts que d'autres paquets installent sous `/etc/profile.d/`. Les fichiers du système ne sont pas à vous pour les ranger.

### Le piège de ZDOTDIR

Pour garder les fichiers de Zsh hors du répertoire personnel, le wiki dit de définir `ZDOTDIR`. La question est : où ? Testé : avec `export ZDOTDIR=$HOME/.config/zsh` dans `~/.zshenv`, Zsh a ensuite lu `$ZDOTDIR/.zshrc`, mais **n'a pas** lu `$ZDOTDIR/.zshenv`, parce que `~/.zshenv` s'était déjà exécuté. `ZDOTDIR` doit donc être défini dans un fichier que Zsh lit avant de connaître le répertoire : `~/.zshenv`, ou le fichier système `/etc/zsh/zshenv`. Ce seul fichier reste dans votre répertoire personnel, et tout le reste se déplace.

## Zsh : ce que met en place le wiki

La page Zsh est surtout une liste d'options, et la bonne façon de la lire est par thème plutôt que de haut en bas.

**Historique.** Valeurs par défaut testées : `HISTSIZE` vaut 30 et `HISTFILE` est vide, donc l'historique est court, propre à chaque terminal et perdu à la sortie, exactement comme le dit le wiki. Pour le garder, il faut régler trois choses, et un fait de plus a surpris le test : avec seulement `HISTFILE` et `HISTSIZE` définis, rien n'a été écrit. Ajouter `SAVEHIST` a fait enregistrer. Zsh n'a pas non plus créé le répertoire du fichier d'historique, qui doit donc exister avant la fin de la première session.

Le wiki mentionne une option qui fait que l'historique saute les commandes commençant par une espace. Le texte de la page la nomme `HIST_IGNORE`, que Zsh 5.9 a rejetée (`no such option`). L'option qui existe, et qui a fonctionné, est `HIST_IGNORE_SPACE` ; avec elle, une commande tapée avec une espace en tête n'a pas été enregistrée. Vérifiez un nom d'option dans zshoptions(1) avant de vous y fier, et quand une page de wiki et le programme divergent, c'est le programme qui a raison.

**Le tableau `PATH`.** Zsh lie `PATH` à un tableau nommé `path`. Avec `typeset -U path PATH`, les doublons sont supprimés : un test qui ajoutait `/usr/bin` deux fois l'a laissé une seule fois. L'exemple du wiki met `~/.local/bin` en premier dans `~/.zshenv`.

**Complétion et raccourcis clavier.** La complétion est la fonction que le wiki appelle la plus convaincante : `autoload -Uz compinit` puis `compinit` l'activent. Zsh n'utilise pas readline, donc `~/.inputrc` n'a aucun effet ; il a son propre éditeur de ligne avec un mode Emacs et un mode vi. Celui que vous obtenez dépend de la présence de `vi` dans `VISUAL` ou `EDITOR`, sauf si vous le fixez avec `bindkey -e` ou `bindkey -v`.

**Un avertissement qui a sa place ici.** Le wiki montre un réglage qui permet aux scripts de complétion d'exécuter des commandes avec `sudo`, et avertit de ne pas l'activer si vous utilisez des scripts de complétion non fiables. Le code de complétion est du code.

**Frameworks et greffons.** Le wiki liste des frameworks et des gestionnaires de greffons et dit sans détour que les frameworks ajoutent de l'abstraction et peuvent introduire un comportement indéfini ; si le shell casse, la première étape de débogage est de revenir à un Zsh nu. Plusieurs des gestionnaires listés portent une étiquette `ABANDONED` sur la page. Pour la coloration syntaxique et les suggestions, il nomme deux paquets, et l'ordre des lignes `source` compte : la coloration en dernier. Le lien avec Arch qui vaut d'être connu est le gestionnaire de « command not found », qui utilise `pacman -F` pour dire quel paquet fournit une commande manquante ; sa base de fichiers est distincte et exige d'abord `pacman -Fy`.

## tmux : des sessions qui survivent au terminal

tmux a un **serveur**, des **clients**, et une hiérarchie de **sessions**, **fenêtres** et **panneaux**. L'idée à garder est que le serveur possède vos programmes. Un client n'est qu'une vue.

Testé : une session démarrée avec une commande longue à l'intérieur avait le serveur tmux pour processus parent de cette commande ; après la mort du client attaché, `tmux ls` listait encore la session. C'est pourquoi une connexion SSH interrompue ou un terminal fermé n'arrête pas votre travail. Le guide officiel de prise en main, dans les ressources, explique le serveur, les clients, et l'attachement et le détachement dans ses premières sections.

**Touches.** Les commandes commencent par le préfixe, `Ctrl+b` par défaut, puis une touche. Liste tirée de tmux 3.4 : `c` crée une fenêtre, `d` détache, `[` entre en mode copie, `%` sépare en panneaux côte à côte et `"` sépare en panneaux superposés. Le wiki liste aussi `n` et `p` pour la fenêtre suivante et précédente, `w` pour une liste de fenêtres et `q` pour numéroter les panneaux.

**Changer le préfixe.** Les trois lignes du wiki (`unbind C-b`, `set -g prefix C-a`, `bind C-a send-prefix`) ont fonctionné : `show -g prefix` a ensuite affiché `C-a`. `Ctrl+a` ramène au début de la ligne dans Bash et dans le mode Emacs de Zsh, ce à quoi sert `send-prefix` : appuyer deux fois sur le préfixe envoie la touche au programme.

**Où la configuration est lue.** Le wiki dit que tmux regarde `$XDG_CONFIG_HOME/tmux/tmux.conf` et `~/.config/tmux/tmux.conf` à partir de la 3.2. Sur la 3.4, il a lu à la fois ce fichier et `~/.tmux.conf`, l'un après l'autre. Avec la même option dans les deux, le fichier XDG l'a emporté. Gardez un seul fichier, sinon vous courrez après un réglage que quelque chose d'autre écrase. Deux autres faits testés : un serveur en marche ne remarque pas les modifications du fichier tant que vous n'exécutez pas `tmux source-file chemin`, et `tmux -f fichier` lit un autre fichier.

**La surprise du shell de connexion.** Le wiki dit que tmux démarre par défaut un shell de connexion, donc `~/.profile` s'exécute de nouveau dans chaque nouveau panneau. Testé : dans un panneau par défaut, `$0` valait `-bash`, le tiret initial qui signale un shell de connexion ; avec `set -g default-command "${SHELL}"`, c'était le chemin simple. Dans n'importe quel panneau, la variable `TMUX` est définie, ce qui est la façon habituelle pour un fichier de démarrage d'éviter de lancer tmux dans tmux.

**Mode copie et presse-papiers.** Le mode copie utilise les touches Emacs sauf si `VISUAL` ou `EDITOR` contient `vi`, comme le dit le wiki ; testé avec `EDITOR=vim`, `mode-keys` est devenu `vi`. Copier vers le presse-papiers du système, c'est là que les chapitres 10 et 11 reviennent : le wiki donne un jeu d'extraits qui utilisent `xsel` ou `xclip` sous Xorg et un autre qui utilise `wl-clipboard` sous Wayland, parce que le presse-papiers appartient au serveur d'affichage. Ces extraits n'ont pas été exécutés ici.

**Couleurs.** Le conseil du wiki est de régler `default-terminal` sur `tmux-256color` et de dire à tmux que votre terminal prend en charge les couleurs 24 bits avec `terminal-features`, en nommant le `$TERM` de votre terminal. Non testé ici, faute de terminal graphique.

**Démarrer au boot.** Le wiki propose plusieurs unités systemd, dont une unité utilisateur et un couple activé par socket. Elles valent la peine d'être lues quand vous serez à l'aise avec les fichiers d'unités systemd ; le détail qui compte pour la sécurité se trouve dans la section « sur le terrain » ci-dessous.

## Neovim : l'édition modale et sa configuration

Neovim est un fork de Vim, et le résumé du wiki en donne le but : une base de code plus propre, des API et des greffons plus faciles. Son idée, héritée de vi, ce sont les **modes** : en mode normal les touches sont des commandes, en mode insertion elles saisissent du texte, et on passe de l'un à l'autre avec `i` et `Esc`. Les commandes pour survivre à une première session sont `i` pour insérer, `Esc` pour sortir, `:wq` pour enregistrer et quitter et `:q!` pour quitter sans enregistrer. `:Tutor` existe dans Neovim 0.9.5 et sert à apprendre le reste ; la digression explique pourquoi les touches de déplacement sont `h`, `j`, `k` et `l`.

**Où va la configuration.** Le wiki dit que Neovim stocke ses fichiers aux emplacements XDG et lit `init.lua` ou `init.vim` dans `$XDG_CONFIG_HOME/nvim/`, un seul des deux. Testé sur la 0.9.5 :

- Sans `XDG_CONFIG_HOME`, le répertoire de configuration était `~/.config/nvim` ; définir `XDG_CONFIG_HOME` l'a déplacé.
- Avec `init.lua` et `init.vim` tous deux présents, Neovim a affiché `E5422: Conflicting configs` et a utilisé `init.lua`. N'en gardez qu'un.
- Copier un `~/.vimrc` vers `init.vim`, ou le lier par un lien symbolique comme le montre le wiki, a appliqué ses réglages (`set number` était en vigueur).
- `NVIM_APPNAME=foo` a fait passer le répertoire de configuration à `~/.config/foo` et le répertoire de données à `~/.local/share/foo`. C'est la méthode du wiki pour avoir plusieurs configurations isolées côte à côte.

**Greffons et nouveau gestionnaire intégré.** Le wiki dit que les greffons installés comme paquets sont trouvés automatiquement, et que la façon courante d'en ajouter d'autres est un gestionnaire de greffons comme lazy.nvim, qui ne marche que dans Neovim, ou vim-plug, qui marche dans les deux. Il ajoute que Neovim 0.12 a introduit `vim.pack`, un gestionnaire intégré qu'il qualifie d'expérimental mais assez stable pour un usage quotidien. C'est plus récent que la version testée ici.

**Prise en charge des langages.** Le wiki note un client intégré pour le Language Server Protocol, le greffon `nvim-lspconfig` fournissant les configurations courantes, et Tree-sitter pour analyser le code source, géré via `nvim-treesitter`. Le remède listé après une mise à jour du système est de synchroniser les greffons et de mettre à jour les analyseurs. Les deux illustrent le schéma de la page : une fonction du cœur plus un écosystème de greffons qui avance plus vite que la page.

**Presse-papiers, encore.** Le wiki dit que le presse-papiers du système peut exiger `xclip` sous X11 ou `wl-clipboard` sous Wayland, parce que Neovim le délègue à des fournisseurs externes. C'est la même dépendance que celle de tmux, pour la même raison.

**Une configuration est du code qui s'exécute comme vous.** La section LazyVim du wiki vous dit de faire un `git clone` d'un dépôt de démarrage dans votre répertoire de configuration et de supprimer son dossier `.git`. C'est une bonne façon de commencer, et c'est aussi exécuter le code de quelqu'un d'autre chaque fois que vous ouvrez un éditeur. Traitez-le comme vous avez traité l'AUR au chapitre 8 : lisez ce que vous adoptez, et préférez une petite configuration que vous comprenez à une grande que vous ne comprenez pas.

## Pratique : trois configurations, un seul dépôt

Faites ceci dans la VM, après un **instantané**. Tout ce qui suit a été exécuté dans un répertoire personnel jetable avec les versions nommées dans la ligne d'instantané ; l'installation des paquets, votre propre shell de connexion et votre vrai répertoire personnel ne l'ont pas été.

Installez les paquets, puis créez les fichiers un par un (collez chaque bloc tel quel) :

```text
sudo pacman -S zsh tmux neovim
```

```text
cat > ~/.zshenv << 'EOF'
export XDG_CONFIG_HOME="$HOME/.config"
export XDG_STATE_HOME="$HOME/.local/state"
export ZDOTDIR="$XDG_CONFIG_HOME/zsh"
EOF
mkdir -p ~/.config/zsh ~/.local/state/zsh
cat > ~/.config/zsh/.zshrc << 'EOF'
HISTFILE="$XDG_STATE_HOME/zsh/history"
HISTSIZE=5000
SAVEHIST=5000
setopt HIST_IGNORE_SPACE
autoload -Uz compinit && compinit -d "$XDG_STATE_HOME/zsh/zcompdump"
EOF
```

Lancez `zsh -i`, tapez une commande, puis une seconde commande qui commence par une espace, puis `exit`, et lisez `~/.local/state/zsh/history`.

```text
mkdir -p ~/.config/tmux
cat > ~/.config/tmux/tmux.conf << 'EOF'
unbind C-b
set -g prefix C-a
bind C-a send-prefix
set -g history-limit 10000
set -g default-command "${SHELL}"
bind r source-file ~/.config/tmux/tmux.conf \; display "reloaded"
EOF
```

Lancez `tmux new -s lab`, exécutez-y `sleep 600`, détachez avec `Ctrl+a` puis `d`, fermez la fenêtre du terminal, ouvrez-en une nouvelle, et lancez `tmux ls` puis `tmux attach -t lab`.

```text
mkdir -p ~/.config/nvim
printf 'vim.opt.number = true\nvim.opt.expandtab = true\n' > ~/.config/nvim/init.lua
nvim ~/.config/nvim/init.lua
```

Les numéros de ligne doivent s'afficher ; quittez avec `:q`. Puis suivez les quatre fichiers avec l'alias du chapitre 13 :

```text
dotfiles add .zshenv .config/zsh/.zshrc .config/tmux/tmux.conf .config/nvim/init.lua
dotfiles commit -m "terminal toolkit"
dotfiles ls-files
```

Notez : le contenu du fichier d'historique, et si la ligne qui commençait par une espace s'y trouve ; si votre commande tournait toujours après le rattachement ; la sortie de `echo $0` dans un panneau tmux avant et après `default-command` ; et les quatre chemins que liste `dotfiles ls-files`. Attendu d'après le test : le fichier d'historique contient vos commandes mais pas celle précédée d'une espace, la session survit à la fenêtre fermée, et `ls-files` affiche les quatre chemins.

Si quelque chose échoue, restaurez l'instantané. Erreurs courantes : omettre `SAVEHIST` et conclure que Zsh ne sait pas enregistrer l'historique ; oublier que le répertoire de l'historique doit exister ; modifier `tmux.conf` en s'attendant à ce qu'un serveur en marche le remarque (il ne le fera pas, tant que vous n'appuyez pas sur le préfixe puis `r`) ; et laisser à la fois `init.lua` et `init.vim` dans le répertoire de Neovim.

## Sur le terrain : sessions, historique et fichiers de démarrage

- **Administration système.** Une session tmux sur une machine distante est ce qui permet à une longue mise à jour ou à une restauration de survivre à une connexion coupée, ce qui est la raison pratique d'être de cet outil. Le coût est un processus qui continue de tourner avec vos privilèges après votre départ.
- **Ingénierie de la sécurité.** Une session tmux détachée en `root` est un shell root qui attend quiconque peut devenir cet utilisateur. Le socket de tmux vit dans un répertoire sous `/tmp` qui était en mode `0700` dans le test, avec le socket lui-même en mode `0660` : le répertoire le protège donc des autres utilisateurs, mais pas du compte qui le possède. Les fichiers d'historique du shell sont l'autre fuite : les commandes portent souvent des mots de passe ou des jetons en arguments, ce à quoi servent l'option de l'espace initiale et un fichier d'historique tenu hors d'un dépôt public. Le dépôt nu du chapitre 13 peut divulguer exactement cela.
- **Forensique.** Le fichier d'historique, où que pointe `HISTFILE`, est un enregistrement de ce qu'un utilisateur a tapé, mais seulement si le shell était configuré pour l'enregistrer : avec les valeurs par défaut de Zsh, il n'y a rien sur le disque. Un serveur tmux en marche apparaît comme un processus et un socket, et son historique de défilement garde la sortie récente en mémoire, jusqu'à `history-limit` lignes par panneau (2000 par défaut dans le test). Vérifiez les chemins hérités et les chemins XDG.
- **Tests d'intrusion.** Les fichiers qui s'exécutent au démarrage sont l'endroit où se cache la persistance : `.zshenv` s'est exécuté pour tous les Zsh du test, `zsh -c` compris, et `~/.bashrc`, `~/.config/tmux/tmux.conf` et `~/.config/nvim/init.lua` exécutent tous du code en tant qu'utilisateur. Savoir exactement quand chacun est lu vous dit où regarder sur un système que vous défendez, et ce que vous auriez le droit de modifier sur une VM de laboratoire qui vous appartient. Ne vous exercez que sur votre propre VM.

Sur votre propre VM, en lecture seule, ajoutez à `machine-card.txt` : votre shell de connexion (`echo $SHELL`), le chemin où s'écrit l'historique de votre shell, les versions de `tmux -V` et de `nvim --version | head -1`, et la sortie de `ls -ld /tmp/tmux-$(id -u)` pendant qu'une session tourne.

## Points clés : shell, tmux et Neovim

- Un shell est de connexion, interactif, les deux ou aucun, et cela décide des fichiers de démarrage qu'il lit. Zsh lit toujours `.zshenv`, qui doit donc rester silencieux ; `ZDOTDIR` doit y être défini.
- Zsh ne garde aucun historique par défaut : réglez `HISTFILE`, `HISTSIZE` et `SAVEHIST`, et créez le répertoire. Vérifiez les noms d'options dans le manuel, car une page de wiki peut contenir une faute.
- Le serveur tmux possède vos programmes ; un terminal fermé ne retire qu'un client. Détacher et rattacher est tout l'intérêt de l'outil.
- tmux 3.4 a lu à la fois `~/.tmux.conf` et le fichier XDG, et le fichier XDG l'a emporté. Un serveur en marche ne voit pas les modifications avant `source-file`.
- tmux démarre des shells de connexion par défaut ; `default-command` change cela.
- Neovim lit `init.lua` ou `init.vim` dans `~/.config/nvim`, et se plaint si les deux existent. `NVIM_APPNAME` vous donne des configurations isolées.
- Les fichiers de démarrage, la configuration de tmux et celle de l'éditeur s'exécutent tous en tant que vous. Lisez ce que vous adoptez, fermez les sessions dont vous n'avez pas besoin, et gardez l'historique hors des dépôts.

```quiz
Quel fichier Zsh est lu par toutes les instances, y compris un `zsh -c` non interactif ?
- [ ] .zshrc, parce qu'il contient la configuration interactive
- [x] .zshenv, qui est toujours lu quand il existe
- [ ] .zprofile, parce que chaque shell démarre comme shell de connexion
> Le test n'a affiché que .zshenv pour `zsh -c true`. Le wiki dit la même chose : il est toujours lu, donc il ne doit rien afficher ni supposer un terminal.
```

```quiz
Vous fermez la fenêtre de terminal rattachée à une session tmux qui exécute une longue commande. Que devient la commande ?
- [ ] Elle s'arrête, parce que son processus parent était le terminal
- [x] Elle continue de tourner, parce que le serveur tmux est son parent et que seul le client a été fermé
- [ ] Elle se met en pause jusqu'à ce qu'un terminal se rattache de nouveau
> Dans le test, le processus du panneau avait le serveur pour parent, et la mort du client rattaché a laissé la session listée. C'est la raison d'utiliser tmux par SSH.
```

```quiz
Vous définissez ZDOTDIR dans ~/.zshenv, puis vous placez un .zshenv dans le nouveau répertoire. Que devient ce second fichier ?
- [ ] Il est lu en premier, parce que ZDOTDIR pointe vers lui
- [x] Il n'est pas lu, parce que ~/.zshenv s'était déjà exécuté avant que Zsh ne connaisse le répertoire
- [ ] Il est lu deux fois, une fois pour chaque fichier
> Le test a lu $ZDOTDIR/.zshrc mais pas $ZDOTDIR/.zshenv. Zsh cherche le premier fichier dans votre répertoire personnel : ZDOTDIR doit donc être défini dans un fichier qu'il y lit déjà, ou dans /etc/zsh/zshenv.
```

```quiz
Neovim trouve à la fois init.lua et init.vim dans ~/.config/nvim. Qu'a montré le test ?
- [ ] Il a fusionné les deux fichiers dans l'ordre alphabétique
- [x] Il a signalé E5422 Conflicting configs, et un seul fichier devrait exister
- [ ] Il a ignoré init.lua et chargé init.vim sans rien dire
> Le wiki dit qu'un seul des deux peut être utilisé. Sur Neovim 0.9.5, l'éditeur a affiché l'erreur et utilisé init.lua : gardez un seul fichier.
```

```flashcard
Pourquoi les nouveaux panneaux tmux exécutent-ils de nouveau votre profil, et comment l'éviter ?
---
Par défaut, tmux démarre un shell de connexion dans chaque panneau, donc des fichiers comme ~/.profile sont lus à chaque fois (le test montrait $0 valant -bash). Régler default-command sur "${SHELL}" démarre un shell simple à la place.
```

```flashcard
Que faut-il régler pour que Zsh garde son historique d'une session à l'autre, et qu'est-ce qui peut encore mal tourner ?
---
Réglez HISTFILE, HISTSIZE et SAVEHIST (sans SAVEHIST, rien n'a été écrit dans le test) et assurez-vous que le répertoire de l'historique existe, car Zsh ne le crée pas. Par défaut, HISTSIZE vaut 30 et il n'y a pas de HISTFILE : l'historique est perdu à la sortie.
```

```explain
Avec vos propres mots : pourquoi une session tmux laissée en marche en root, ou une configuration de Neovim copiée depuis le dépôt d'un inconnu, est-elle une décision de sécurité et pas seulement une commodité ?
---
Les deux maintiennent du code ou un accès en vie avec les privilèges de quelqu'un. Une session root détachée est un shell root auquel quiconque peut devenir cet utilisateur peut se rattacher sans mot de passe, et une configuration d'éditeur copiée exécute le code de son auteur sous mon compte chaque fois que j'ouvre un fichier. Dans les deux cas, la bonne habitude est celle de l'AUR : ne garder que ce dont j'ai besoin, lire ce que j'adopte, et fermer ce que je n'utilise pas.
```

```resources
- title: Zsh, ArchWiki
  url: https://wiki.archlinux.org/title/Zsh
  source: archwiki
  kind: reference
  why: L'ordre des fichiers de démarrage avec l'avertissement d'Arch sur /etc/zsh/zprofile, la complétion, l'historique, les invites, des astuces pacman et des listes de frameworks de greffons. Vérifiez les noms d'options : la page cite HIST_IGNORE, rejeté par Zsh 5.9. (En anglais.)
  checked: 2026-12-19
- title: tmux, ArchWiki
  url: https://wiki.archlinux.org/title/Tmux
  source: archwiki
  kind: reference
  why: L'emplacement de la configuration, le préfixe, le mode copie, les couleurs, le presse-papiers sous Xorg et Wayland, plusieurs unités systemd pour lancer un serveur et une longue section d'astuces. Certaines sont anciennes ; le dépannage de la page liste des options qui ont changé. (En anglais.)
  checked: 2026-12-19
- title: Neovim, ArchWiki
  url: https://wiki.archlinux.org/title/Neovim
  source: archwiki
  kind: reference
  why: Les paquets et fournisseurs, l'emplacement XDG de la configuration, la migration depuis Vim, les gestionnaires de greffons dont l'intégré de la 0.12, les serveurs de langage, Tree-sitter, les configurations isolées avec NVIM_APPNAME et l'exemple LazyVim. (En anglais.)
  checked: 2026-12-19
- title: Getting Started, tmux wiki
  url: https://github.com/tmux/tmux/wiki/Getting-Started
  source: github
  kind: tutorial
  why: Le guide du projet lui-même : serveur et clients, sessions, fenêtres et panneaux, attacher et détacher, mode copie, fichier de configuration et premiers changements usuels comme le préfixe. À lire avant toute liste d'astuces. (En anglais.)
  checked: 2026-12-06
- title: ADM-3A, Wikipedia
  url: https://en.wikipedia.org/wiki/ADM-3A
  source: wikipedia
  kind: detour
  why: Facultatif. Un terminal de 1976 dont le clavier imprimait des flèches sur H, J, K et L, plaçait Échap là où les utilisateurs de vi la cherchent encore, et portait « Home » sur la touche qui est peut-être l'origine du tilde du répertoire personnel. (En anglais.)
  checked: 2026-12-14
```
