# Le système X Window : le serveur d'affichage que vous pouvez lire

> Objectifs : dire ce qu'est un serveur d'affichage et quels sont les trois travaux d'une session graphique ; expliquer le vocabulaire client et serveur de X et le rôle du gestionnaire de fenêtres ; lire les couches de pilotes, l'ordre de configuration de Xorg et son journal ; et démarrer, casser et quitter une session X sans être enfermé dehors.
>
> Instantané : écrit d'après la page Xorg de l'ArchWiki (dernière modification le 7 septembre 2026) et l'article de Wikipédia sur le système X Window, tels qu'ils ont été lus aux dates indiquées dans les ressources. Les pages en ligne ont toujours raison. Les noms de paquets et les règles de pilotes évoluent vite : les chiffres et les noms ci-dessous valent « à la date de rédaction ».

Jusqu'ici, ce système a eu une console texte, que fournit le noyau. Une session graphique ajoute trois travaux par-dessus :

- **Dessiner** : transformer ce que demandent les applications en pixels, grâce au pilote graphique.
- **Les entrées** : lire le clavier et la souris et décider quelle fenêtre reçoit chaque événement.
- **L'agencement** : où vont les fenêtres, à quoi ressemblent leurs bordures, comment on passe de l'une à l'autre.

Le programme qui fait les deux premiers est le **serveur d'affichage**, et les applications qui veulent des fenêtres sont ses **clients**. X et Wayland diffèrent sur qui fait le troisième travail. Dans X, un programme séparé, le **gestionnaire de fenêtres**, agence les fenêtres. Dans Wayland, un seul programme, le **compositeur**, est le serveur d'affichage et agence aussi les fenêtres. Ce chapitre couvre X, que vous pouvez encore rencontrer sur n'importe quel système Arch et qui montre les pièces séparément. Le chapitre suivant est Wayland, et celui d'après choisit ce qui tourne par-dessus.

```text
X (simplified)
  application --> X server (drawing, input, mode setting) <-- window manager
                              |
                       kernel and GPU

Wayland (simplified)
  application --> compositor (drawing, input, arrangement, mode setting)
                              |
                       kernel and GPU
```

## X en une page

X est né au MIT en 1984, dans le cadre du projet Athena, et la version 11 de son protocole, d'où le « X11 » que vous voyez, a été publiée pour la première fois le 15 septembre 1987 (Wikipédia). Deux détails expliquent l'essentiel de son comportement.

D'abord, le vocabulaire semble inversé. Le **serveur X tourne sur la machine devant vous**, et fournit l'affichage et les entrées ; les applications sont ses clients et peuvent tourner sur une autre machine. C'est ainsi qu'un programme sur un hôte distant peut afficher sa fenêtre en local.

Ensuite, X fournit des primitives de dessin et d'entrée et ne dicte pas l'interface utilisateur. Tout ce qui concerne l'apparence et le comportement des fenêtres est laissé aux programmes clients, ce qui inclut le gestionnaire de fenêtres : la page de l'ArchWiki sur les gestionnaires de fenêtres dit clairement que les gestionnaires de fenêtres sont des clients X. C'est pourquoi on peut en remplacer un sans toucher au serveur.

Sur Arch, l'implémentation est X.Org Server, du paquet `xorg-server`. Le wiki l'appelle le serveur d'affichage le plus populaire parmi les utilisateurs de Linux, et dit que son omniprésence en a fait une exigence constante des applications graphiques. Deux groupes l'entourent : `xorg-apps` (de petits outils nécessaires à certaines tâches de configuration) et `xorg` (le serveur, les applications et les polices ensemble). La page mentionne aussi un fork lancé en 2025, XLibre, et nomme Wayland comme successeur.

La page ajoute une règle pratique : la commande `Xorg` n'est généralement pas lancée directement. Le serveur est démarré par un gestionnaire de connexion ou par `xinit`, et vous ajouterez typiquement un gestionnaire de fenêtres ou un environnement de bureau par-dessus.

## Les pilotes : ce qui se trouve sous le serveur d'affichage

Une session graphique ne vaut que ce que vaut le pilote en dessous.

Pour X, le wiki décrit les pilotes **DDX** (Device Dependent X), la partie d'un pilote graphique qui vit dans le serveur X. Trois faits de la page :

- Il existe un DDX générique `modesetting` dans `xorg-server`. Il repose sur le **kernel mode setting** (KMS), l'interface du noyau pour régler le mode d'écran, et utilise Glamor pour l'accélération 2D, qui a besoin d'OpenGL. Le wiki dit qu'il fonctionne bien sur le matériel moderne et qu'il est généralement recommandé.
- Les pilotes DDX spécifiques au matériel sont dits hérités (legacy). La page les liste (pour AMD, ATI, Intel générations 2 à 9, Nouveau) et note que le paquet propriétaire NVIDIA fournit son propre fichier DDX, donc ses utilisateurs ne peuvent pas l'éviter.
- Xorg cherche lui-même les pilotes DDX installés. Quand aucun pilote spécifique au matériel n'est trouvé, la page dit qu'il essaie `fbdev`, puis `vesa` (aucun des deux ne donne d'accélération 2D ni 3D), puis se rabat sur `modesetting`.

Wayland n'a pas de couche DDX, et ses exigences de pilotes sont différentes : elles figurent au chapitre suivant.

Quel paquet convient à quelle carte est le travail de la page Graphics processing unit du wiki, que ce chapitre n'a pas lue. Suivez-la, pas une supposition.

## Configurer Xorg : d'abord les valeurs par défaut, ensuite de petits remplacements

La note du wiki est la première chose à retenir : Arch fournit une configuration par défaut dans `/usr/share/X11/xorg.conf.d/`, et aucune configuration supplémentaire n'est nécessaire pour la plupart des installations. Les versions récentes de Xorg se configurent automatiquement, donc l'absence de fichier est normale.

Quand vous avez besoin d'un remplacement :

- Placez un fichier dans `/etc/X11/xorg.conf.d/`, qui est destiné à la configuration propre à l'hôte. Le nom doit se terminer par `.conf`.
- Les fichiers sont lus dans l'**ordre ASCII**. Par convention, le nom commence par deux chiffres et un tiret (`10-`, `20-`).
- Quand deux fichiers sont en conflit, **celui lu en dernier l'emporte**, donc les fichiers les plus génériques reçoivent les plus petits numéros.
- L'ancien fichier unique, `/etc/X11/xorg.conf` (ou `/etc/xorg.conf`), est traité à la fin.
- `Xorg :0 -configure` écrit un squelette, `xorg.conf.new`, dans le répertoire personnel de root ; c'est un point de départ à lire, pas quelque chose à copier aveuglément.

Pourquoi deux chiffres ? Parce que l'ordre ASCII compare caractère par caractère, pas comme des nombres. Voici l'expérience, lancée dans un répertoire temporaire avec des fichiers vides (dans la locale C, qui est l'ordre ASCII pur) :

```text
$ LC_ALL=C ls *.conf
05-early.conf
10-quirks.conf
40-libinput.conf
5-late.conf
90-monitor.conf
```

`5-late.conf` arrive après `40-libinput.conf`, donc un fichier que vous vouliez voir s'exécuter tôt s'exécute tard. (Le raisonnement est le nôtre ; l'ordre est la règle du wiki, et la liste est une vraie sortie.) Ne modifiez jamais les fichiers sous `/usr/share/X11/xorg.conf.d/` : ils appartiennent à des paquets, et le chapitre 9 a montré ce qui arrive aux fichiers de paquets à la mise à jour suivante.

### Entrées et taille d'écran

Pour les périphériques d'entrée, X utilise par défaut le pilote `libinput`. Udev, fourni avec systemd, détecte le matériel, et les fichiers par défaut `10-quirks.conf` et `40-libinput.conf` du répertoire partagé choisissent le pilote. Pour voir quel pilote a pris en charge chaque périphérique, cherchez dans le journal (section suivante) :

```text
$ grep -e "Using input driver " Xorg.0.log
```

Sur la taille d'écran, le wiki dit que Xorg règle le DPI à 96 par défaut depuis le 2009-01-30 (un changement de la version 21.1 pour le détecter automatiquement a été annulé). Pour vérifier ce que croit votre serveur : `xdpyinfo | grep -B2 resolution` (de `xorg-xdpyinfo`). S'il se trompe, la taille physique peut être déclarée dans un fichier de remplacement, en millimètres :

```text
Section "Monitor"
    Identifier             "<default monitor>"
    DisplaySize            286 179    # En millimètres
EndSection
```

Cet extrait est l'exemple du wiki. Le calcul qui le sous-tend vaut la peine d'être fait une fois, parce que c'est ce que l'on fait quand une fiche technique ne donne qu'une diagonale. Pour un écran de 13,3 pouces de 1280 par 800 pixels, la diagonale en pixels est la racine carrée de 1280 au carré plus 800 au carré, soit 1509,43698. La largeur en millimètres est 13,3 divisé par 1509, fois 1280, fois 25,4, ce qui donne 286,43 ; la hauteur donne 179,02. Ce sont les formules du wiki, et les appliquer donne exactement ces nombres. Le DPI est alors les pixels divisés par les pouces : 1280 px sur 286 mm (11,26 po) donnent environ 113,7. Le wiki recommande de rester sur des multiples de 96 (96, 120, 144, 168, 192) pour limiter les artefacts de mise à l'échelle. Il avertit aussi que GTK peut remplacer la valeur du serveur par la ressource `Xft.dpi`, visible avec `xrdb -query | grep dpi`.

## Le journal, et comment se sortir d'affaire

Quand X se comporte mal, lisez son journal avant de rien changer.

- Dans la configuration par défaut sans root (rootless), le journal est `~/.local/share/xorg/Xorg.0.log`, où `0` est le numéro d'affichage. Les systèmes qui lancent Xorg en root écrivent dans `/var/log/`. Les utilisateurs de GDM lisent à la place le journal de systemd.
- Pour choisir le bon fichier, regardez l'heure de démarrage de la session et la console depuis laquelle elle a démarré : `grep -e Log -e tty Xorg.0.log`.
- Les lignes marquées `(EE)` sont des erreurs et `(WW)` des avertissements. Lisez-les en premier.

Les commandes ci-dessus ont été lancées sur un journal d'exemple fabriqué à la main à partir des lignes que cite le wiki, pour vérifier que les motifs sélectionnent ce qu'ils doivent : le premier choisit la ligne « Log file » et le terminal de contrôle, le second choisit les pilotes d'entrée, et `grep -c -e "(EE)" -e "(WW)"` a compté les deux lignes marquées. Ce sont des vérifications des commandes, pas d'un vrai Xorg.

Les pièges que le wiki documente, chacun méritant une phrase :

- Un **`~/.xinitrc` vide** fait démarrer X sur un écran noir sans erreur apparente. Supprimez ou modifiez le fichier.
- Un **système de fichiers plein** (la page nomme `/tmp`) fait échouer `startx` avec une erreur de keymap, « Keyboard initialization failed ». Libérez de la place et il démarre.
- Avoir une fois lancé Xorg **en root** peut laisser des fichiers de socket dans `/tmp/.X11-unix` qui empêchent un démarrage ultérieur (erreur `SocketCreateListener`). Supprimez-les.
- « Invalid MIT-MAGIC-COOKIE-1 key » quand root lance un programme graphique signifie que seul l'utilisateur courant peut parler au serveur. Le correctif de la page est `xhost +si:localuser:root`, qui accorde l'accès à un utilisateur nommé et à personne d'autre.

Si l'écran devient noir, la porte de sortie de la page est la console texte : passez à une autre console virtuelle (son exemple est Ctrl+Alt+F6), connectez-vous à l'aveugle, et faites `pkill -x X` ou `reboot`. Pour empêcher X de démarrer avant la connexion, le wiki liste : changer la cible par défaut en `rescue.target`, désactiver le gestionnaire de connexion, désactiver le démarrage automatique de X, ou renommer `~/.xinitrc`. Si même cela est impossible (délai de GRUB à zéro, par exemple), démarrez l'image live et faites le chroot, comme au chapitre 9. La raison pour laquelle cela marche est structurelle : rien de ce qui tourne mal dans la couche graphique ne peut emporter la console texte avec lui.

## Démarrer une session X

La règle du wiki en haut de la page s'applique : Xorg n'est pas lancé directement. Il existe deux lanceurs.

1. **Un gestionnaire de connexion** (display manager) affiche un écran de connexion et démarre la session que vous choisissez. Le chapitre suivant en liste quelques-uns, parce que la plupart démarrent aussi des sessions Wayland. La conséquence à retenir maintenant : un gestionnaire de connexion démarre une session graphique que vous n'avez pas tapée, donc sachez comment le désactiver (voir « Le journal, et comment se sortir d'affaire ») avant d'en activer un.
2. **Depuis la console**, avec `xinit` ou `startx`, qui lit `~/.xinitrc`. La section de dépannage de Xorg renvoie à la ligne `exec` de ce fichier, qui est l'endroit où le gestionnaire de fenêtres ou la session de bureau est démarré. Xorg sans root demande de l'attention : le wiki dit de lancer `startx` comme sous-processus du shell de connexion plutôt que `exec startx`, et de s'assurer que Xorg utilise le terminal virtuel qui a été préparé, ce qui passe par `$XDG_VTNR` dans `.xserverrc`. Le wiki dit aussi que certains pilotes propriétaires ne peuvent pas détecter automatiquement le kernel mode setting, donc le réglage `needs_root_rights = no` doit être écrit dans `/etc/X11/Xwrapper.config`.

La page xinit a les étapes exactes et est le guide en ligne du laboratoire de ce chapitre.

## Pratique : lire la pile que vous avez

Faites ceci dans la VM. Depuis le gestionnaire de VM, prenez d'abord un **instantané**.

```text
Plan:    install xorg-server and the driver packages the GPU page lists for the VM
         -> start a minimal X session with one terminal (follow the xinit page)
         -> observe -> read the log -> add one drop-in -> one controlled break -> clean up
Observe: echo "$XDG_SESSION_TYPE" "$WAYLAND_DISPLAY" "$DISPLAY"
         ps -o user= -C Xorg
Log:     cd ~/.local/share/xorg
         grep -e Log -e tty Xorg.0.log
         grep -e "Using input driver " Xorg.0.log
         grep -e "(EE)" -e "(WW)" Xorg.0.log
Drop-in: /etc/X11/xorg.conf.d/90-monitor.conf with the Monitor section above
         xdpyinfo | grep -B2 resolution   (before and after, then delete the file)
Break:   create an empty ~/.xinitrc, start X, leave with the console switch and pkill -x X
```

Notez : la valeur de `XDG_SESSION_TYPE` sur la console, l'utilisateur sous lequel tourne Xorg (le wiki dit un utilisateur normal dans la configuration par défaut sans root, donc ce devrait être vous), le pilote vidéo nommé dans le journal, le pilote d'entrée, combien de lignes `(EE)` et `(WW)` il y a, et la ligne de résolution avant et après le fichier de remplacement. Pour la panne, le wiki dit de s'attendre à un écran noir sans erreur dans le journal ; le vôtre peut différer, et ce que vous voyez réellement est l'exercice. Un écran de 1920 pixels de large déclaré large de 286 mm devrait indiquer environ 170 DPI (la formule ci-dessus), alors comparez.

Si quelque chose échoue, restaurez l'instantané. Erreurs courantes : modifier des fichiers sous `/usr/share/X11/xorg.conf.d/` ; un fichier de remplacement sans suffixe `.conf`, ou avec un préfixe à un seul chiffre ; ne pas connaître la touche de changement de console avant de démarrer X ; tester un changement d'affichage sur la seule machine que vous avez ; et lire le mauvais journal (celui de root est dans `/var/log/`, celui sans root dans votre répertoire personnel).

Les résultats attendus ci-dessus sont les affirmations du wiki, pas les nôtres : le laboratoire n'a pas été exécuté sur un système Arch graphique pendant la rédaction de ce chapitre. Ce qui a été exécuté, c'est la liste de l'ordre ASCII, le calcul du DPI et les motifs de recherche dans le journal sur un faux journal.

## Sur le terrain : qui peut lire vos frappes

Chacun des quatre métiers du cours rencontre la pile d'affichage.

- **Administration système.** Les serveurs sans écran ont parfois quand même besoin d'un serveur X. Le wiki donne une configuration sans écran (headless) qui utilise un pilote vidéo factice (`xf86-video-dummy`) avec une section moniteur inventée. La console texte et `rescue.target` restent votre chemin de retour.
- **Ingénierie de la sécurité.** La section sécurité de Wikipédia dit que X n'a pas de bac à sable : n'importe quel client qui se connecte peut accéder aux entrées et sorties globales. Un programme qui tourne sous votre identité peut donc observer les touches tapées dans d'autres fenêtres. La page Xorg liste des options de durcissement : lancer sans root (`ps -o user= -C Xorg` vous le dit), démarrer le serveur avec `-nolisten tcp -nolisten local` pour fermer les sockets TCP et abstraits qui peuvent saper les bacs à sable, et, sur une machine partagée, les options de serveur `DontVTSwitch` (bloque le passage à une console texte) et `DontZap` (empêche un utilisateur de tuer X). Le chapitre suivant montre ce que Wayland change au premier problème, et ce qu'il ne change pas.
- **Investigation numérique.** Les lignes du journal portent le nombre de secondes depuis le démarrage du serveur, et la ligne d'en-tête porte l'heure de début absolue, donc un seul `grep` vous donne la chronologie d'une session. Le `tail -f ... | ts` du wiki affiche des horodatages lisibles pour les nouvelles lignes seulement.
- **Tests d'intrusion.** La leçon est le contrôle d'accès : le serveur décide qui peut se connecter, et `xhost +si:localuser:root` est à quoi ressemble une autorisation étroite. L'élargir à tout le monde (connaissance générale, pas tirée des pages ci-dessus) serait la brèche qu'un attaquant local cherche. Exercez-vous uniquement sur votre propre VM.

Le wiki ajoute un détail qui vaut la peine d'être connu : lancer `startx` sans `exec` laisse le shell de connexion ouvert si X plante, et comme certains écrans de verrouillage tournent à l'intérieur de X, quiconque a un accès physique pourrait se retrouver dans un shell connecté. Un petit exemple de la façon dont un choix de confort devient un choix de sécurité.

Sur votre propre VM, en lecture seule, ajoutez à `machine-card.txt` : l'utilisateur sous lequel tourne Xorg, et la sortie de `ss -ltn` et `ss -xl`, en notant si X apparaît dans l'une ou l'autre (le wiki recommande `-nolisten tcp` pour une raison, donc notez ce que fait le vôtre). Ne changez rien, et n'examinez que des systèmes qui vous appartiennent ou que vous avez la permission écrite d'examiner.

## Points clés : le système X Window

- Une session graphique dessine, lit les entrées et agence les fenêtres. X répartit cela entre le serveur X et un gestionnaire de fenêtres.
- Le serveur X tourne sur la machine devant laquelle vous êtes assis ; les applications sont ses clients, même quand elles tournent ailleurs. Le gestionnaire de fenêtres est un client de plus. Xorg est normalement démarré par un gestionnaire de connexion ou `xinit`.
- Xorg utilise le pilote générique `modesetting` sur le matériel moderne ; les pilotes DDX spécifiques au matériel sont hérités.
- Configuration de Xorg : valeurs par défaut des paquets dans `/usr/share/X11/xorg.conf.d/`, vos fichiers de remplacement dans `/etc/X11/xorg.conf.d/`, suffixe `.conf`, ordre ASCII, le dernier fichier l'emporte, préfixes à deux chiffres.
- Le journal est `~/.local/share/xorg/Xorg.0.log` sans root ; lisez `(EE)` et `(WW)`. La console texte est toujours la porte de sortie.
- X n'a pas d'isolation entre clients : c'est son problème de sécurité, et le contrôle d'accès et le fonctionnement sans root sont les atténuations.

```quiz
Vous lancez un programme graphique sur une machine distante et sa fenêtre apparaît sur votre écran. Sur quelle machine tourne le serveur X ?
- [ ] Sur la machine distante, parce que le programme y tourne
- [x] Sur votre machine, celle qui a l'écran ; le programme distant est un client
- [ ] Sur les deux machines à la fois, une par fenêtre
> Le vocabulaire de X prend le point de vue de l'application : le serveur fournit l'affichage et les entrées là où vous êtes, et les clients peuvent tourner n'importe où sur le réseau.
```

```quiz
Deux fichiers de /etc/X11/xorg.conf.d/ règlent la même option différemment. Quel réglage est utilisé ?
- [ ] Celui du fichier lu en premier
- [x] Celui du fichier lu en dernier, dans l'ordre ASCII des noms de fichiers
- [ ] Celui du fichier au nom le plus long
> Les fichiers sont analysés dans l'ordre ASCII et en cas de conflit, le dernier lu est traité en dernier, ce qui explique que les fichiers génériques reçoivent de petits numéros. Comme l'ordre ASCII n'est pas numérique, 5-late.conf se classe après 40-libinput.conf.
```

```quiz
Dans X, qu'est-ce qu'un gestionnaire de fenêtres ?
- [ ] Une partie du serveur X qui ne peut pas être remplacée
- [x] Un client X ordinaire qui agence les fenêtres et dessine leurs bordures
- [ ] Le module du noyau qui règle la résolution de l'écran
> Le wiki dit que les gestionnaires de fenêtres sont des clients X, c'est pourquoi on peut en échanger un contre un autre sans toucher au serveur.
```

```quiz
X ne démarre pas et l'écran reste noir. Où regardez-vous d'abord, et que cherchez-vous ?
- [ ] Dans le journal de pacman, les lignes marquées (II)
- [x] Dans Xorg.0.log (sous ~/.local/share/xorg/ sans root), les lignes marquées (EE) et (WW)
- [ ] Dans /etc/X11/xorg.conf.d/, les fichiers au suffixe .log
> Le journal est le point de départ : les lignes (EE) sont des erreurs et les lignes (WW) des avertissements. Le wiki liste aussi des causes courantes, comme un ~/.xinitrc vide ou un système de fichiers plein.
```

```flashcard
Quelle est la règle de priorité des fichiers de remplacement de Xorg, et pourquoi des préfixes à deux chiffres ?
---
Les fichiers de /etc/X11/xorg.conf.d/ qui se terminent par .conf sont lus dans l'ordre ASCII et le dernier lu l'emporte en cas de conflit. Deux chiffres gardent l'ordre numérique : 5-late.conf se classerait après 40-libinput.conf, 05-early.conf avant.
```

```flashcard
X est devenu noir et vous n'avez plus de souris. Quelle est la porte de sortie ?
---
Passez à une autre console virtuelle (l'exemple du wiki est Ctrl+Alt+F6), connectez-vous, et lancez pkill -x X ou reboot. Pour empêcher X de démarrer, utilisez rescue.target, désactivez le gestionnaire de connexion ou renommez ~/.xinitrc ; depuis l'image live, faites un chroot comme au chapitre 9.
```

```explain
Avec vos propres mots : pourquoi un programme sous X peut-il observer les touches que vous tapez dans d'autres fenêtres, et quelles atténuations X offre-t-il lui-même ?
---
Sous X, le serveur envoie les événements et le contenu de l'écran à tout client connecté et autorisé, et il n'y a pas d'isolation entre clients, donc un programme connecté peut demander les entrées globales. Les atténuations sont le contrôle d'accès (qui peut se connecter, par exemple une autorisation xhost étroite), le fonctionnement du serveur sans root, la fermeture des sockets réseau avec -nolisten, et la restriction de l'accès à la console sur les machines partagées.
```

```resources
- title: Xorg, ArchWiki
  url: https://wiki.archlinux.org/title/Xorg
  source: archwiki
  kind: reference
  why: Installation, pilotes, ordre de configuration, entrées, DPI, Xorg sans root, sockets et une longue section de dépannage. Ce chapitre la résume ; la page en ligne l'emporte. (En anglais.)
  checked: 2026-12-19
- title: X Window System, Wikipedia
  url: https://en.wikipedia.org/wiki/X_Window_System
  source: wikipedia
  kind: reference
  why: L'histoire depuis le projet Athena, le vocabulaire client-serveur, l'usage en réseau, la sécurité et la gouvernance de X.Org. À utiliser pour le contexte, pas pour les commandes. (En anglais.)
  checked: 2026-11-30
- title: Xplain, the window tree
  url: https://magcius.github.io/xplain/article/window-tree.html
  source: other
  kind: detour
  why: Facultatif. Un article interactif sur la raison pour laquelle une fenêtre X est un rectangle qui possède des pixels, et pourquoi un toolkit qui en créait une par widget causait des lenteurs et du scintillement. Il montre à quoi le dessin « côté client » qui a suivi était une réaction. (En anglais.)
  checked: 2026-12-19
```
