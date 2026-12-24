# Wayland : un seul programme au lieu de deux

> Objectifs : expliquer Wayland comme un protocole, et le compositeur comme serveur d'affichage, gestionnaire de fenêtres et aiguilleur d'entrées réunis en un seul programme ; dire ce que le pilote graphique et le noyau doivent fournir ; savoir dans quelle session vous êtes et quelles applications passent par Xwayland ; et nommer ce qui change dans les outils et les comportements quand on quitte X.
>
> Instantané : écrit d'après la page Wayland de l'ArchWiki (dernière modification le 12 décembre 2026), la page d'architecture du projet Wayland et l'article de Wikipédia sur Wayland (protocole), tels qu'ils ont été lus aux dates indiquées dans les ressources. Les pages en ligne ont toujours raison. Les listes de compositeurs, les réglages par défaut des toolkits et les règles de pilotes évoluent vite : tout cela vaut « à la date de rédaction ».

Le chapitre 10 s'est terminé sur X qui coupe une session graphique en deux : un serveur qui dessine et aiguille les entrées, et un gestionnaire de fenêtres qui agence les fenêtres. Wayland supprime cette séparation, et le reste de ce chapitre découle de cela.

## Ce qu'est Wayland

**Wayland** est un protocole, accompagné d'une bibliothèque en C qui l'implémente, pour faire dialoguer un serveur d'affichage et ses clients. Un serveur d'affichage qui le parle s'appelle un **compositeur**, parce qu'il joue aussi le rôle d'un gestionnaire de fenêtres à composition. Kristian Høgsberg l'a lancé en 2008 comme projet de temps libre, et il est devenu un projet de freedesktop.org en 2010 (Wikipédia).

La page d'architecture du projet offre la comparaison la plus claire, et elle dit quatre choses :

- Dans X, les clients envoient des requêtes de dessin au serveur, qui programme le matériel. Dans Wayland, **les clients dessinent eux-mêmes dans des tampons** et le compositeur les assemble.
- Dans X, le serveur décide quelle fenêtre reçoit un événement d'entrée sans connaître les transformations faites à l'écran. Dans Wayland, le compositeur sait ce qui est dessiné où, donc il choisit la fenêtre lui-même.
- Dans X, les avis de zones modifiées vont du serveur à un compositeur séparé. Dans Wayland, les clients les envoient directement au compositeur.
- Les deux dépendent du noyau pour les pilotes d'entrée ; dans Wayland, les événements vont au compositeur au lieu du serveur X.

Comme Wayland n'est que le protocole, il n'y a pas de serveur d'affichage commun à installer. La liste des prérequis du wiki est courte : un pilote d'affichage compatible et un compositeur, qui peut venir avec un environnement de bureau comme GNOME ou Plasma. Le compositeur que vous choisissez décide aussi de la façon dont vous agencez les fenêtres, si bien que ce choix fait l'objet du chapitre suivant en entier. Deux noms à connaître dès maintenant : **Weston** est le compositeur de référence du projet, et **wlroots** est une bibliothèque qui sert de base à plusieurs compositeurs, dont Sway et labwc (Wikipédia). À la date de rédaction, la liste du wiki compte bien plus de trente entrées, ce qui explique pourquoi ce chapitre n'en présente aucune comme « la » réponse.

### Sous le compositeur : KMS et GBM

Wayland n'a pas de couche DDX, comme le chapitre précédent l'a dit pour X. Le compositeur parle lui-même aux interfaces du noyau : la page d'architecture dit qu'il reprend à son compte KMS (la façon dont le noyau fixe un mode d'écran) et `evdev` (son interface d'entrée). Le wiki donne donc deux exigences : le pilote graphique doit prendre en charge **GBM**, une interface d'allocation de tampons, ce que font tous les pilotes libres, et la plupart des compositeurs ne tournent que sur des systèmes qui utilisent le réglage de mode par le noyau (kernel mode setting). Le pilote propriétaire NVIDIA y satisfait à partir de la version 495. À la date de rédaction, le wiki ajoute que le matériel NVIDIA limité aux anciens pilotes ne peut plus utiliser le pilote propriétaire sous Wayland, si bien que ces utilisateurs doivent choisir Nouveau ou garder une session Xorg. Ce genre de phrase change à chaque version ; lisez la page en ligne avant de choisir du matériel ou des pilotes. Quel paquet convient à quelle carte, c'est l'affaire de la page « Graphics processing unit » du wiki, qui n'a pas été lue pour ce chapitre.

### Ce qui change quand on bascule

Certains outils ne se transposent pas. La page Wayland nomme ces équivalents ; leur association avec leurs cousins de X est de notre fait :

| Tâche | Sous X | Sous Wayland (les noms du wiki) |
| --- | --- | --- |
| Déboguer les événements d'entrée | `xev` | `wev` |
| Décrire le serveur d'affichage | `xdpyinfo` | `wayland-info` (paquet `wayland-utils`) |
| Régler la disposition des sorties | `xrandr` | `wlr-randr`, pour les compositeurs qui prennent en charge le protocole de gestion des sorties de wlr |
| Envoyer de fausses touches ou de faux clics | `xdotool`, `xdo`, `xautomation` | `ydotool`, `wtype`, `wlrctl` |

Trois comportements diffèrent aussi, et chacun se remarque à l'usage :

- **Pas de capture exclusive des entrées.** C'est le compositeur, et non l'application, qui intercepte les raccourcis clavier et confine le pointeur. Les fenêtres de bureau à distance et de machine virtuelle perdent donc leurs raccourcis et peuvent montrer un pointeur décalé, tant que le compositeur et le toolkit ne prennent pas en charge les extensions de protocole que liste le wiki (inhibition des raccourcis clavier, pointeur relatif, contraintes de pointeur).
- **Les données du presse-papiers vivent dans l'application source.** Le wiki dit qu'elles disparaissent quand cette application se ferme et suggère `wl-clip-persist`. Une note de la page elle-même précise que c'est aussi normal sous Xorg, et que de nombreux gestionnaires de presse-papiers existent.
- **La capture d'écran et l'injection d'entrées demandent une permission.** Wikipédia dit que les applications ne peuvent généralement ni prendre de captures d'écran ni injecter des entrées sans passer par `xdg-desktop-portal` ou sans accès privilégié. Les outils de capture, de partage d'écran et de macros sont les victimes habituelles.

### Xwayland : de vieilles applications dans une session neuve

**Xwayland** est un serveur X qui tourne comme client du compositeur, de sorte que les applications qui n'ont pas été portées fonctionnent encore. Il se trouve dans le paquet `xorg-xwayland` et c'est le compositeur qui le démarre : regardez donc dans la documentation du compositeur. Les mises en garde du wiki : c'est un serveur X, donc il n'a **pas** les fonctions de sécurité de Wayland ; ses performances sont presque identiques à celles de X11 dans la plupart des cas ; et la compatibilité avec X11 n'est pas complète.

Pour savoir lesquelles de vos applications passent par lui, le wiki donne trois méthodes. Lancez `xeyes` (du paquet `xorg-xeyes`) et déplacez le pointeur sur une fenêtre : si les yeux suivent, cette fenêtre est une fenêtre X. Lancez `xwininfo` dans un terminal et survolez : sur une fenêtre Xwayland, le pointeur devient un `+`. Ou listez-les toutes avec `xlsclients -l`.

### Distinguer la session, et comment les toolkits choisissent

Deux variables d'environnement répondent à la question. Dans une session Wayland, `WAYLAND_DISPLAY` commence par `wayland-` et `XDG_SESSION_TYPE` vaut `wayland`. Sur une console texte, aucune des deux ne le dit.

Les toolkits (les bibliothèques qui dessinent boutons et fenêtres) choisissent leur arrière-plan, et la même idée revient : une variable d'environnement force l'autre. À la date de rédaction, selon le wiki :

| Toolkit | Wayland par défaut ? | Pour forcer X11 via Xwayland |
| --- | --- | --- |
| GTK 3 et 4 | Oui | `GDK_BACKEND=x11` |
| Qt 6 | Oui, dans une session Wayland | `QT_QPA_PLATFORM=xcb` (Qt 5 exige le paquet `qt5-wayland` pour utiliser Wayland) |
| SDL 3 | Oui, si le compositeur prend en charge le protocole `fifo-v1` | `SDL_VIDEO_DRIVER=x11` |
| Electron | Depuis la 38.2 | non indiqué sur la page ; avant la 38.2, il fallait activer Wayland avec `--ozone-platform=auto` ou `wayland` |
| Java (OpenJDK) | Pas encore de prise en charge native ; travaux en cours | sans objet : il passe par Xwayland |

Le conseil de dépannage du wiki commence de la même manière pour n'importe quelle application capricieuse : confirmez d'abord que la session est bien Wayland, puis vérifiez si ce programme précis tourne sous Xwayland.

## Démarrer une session Wayland

Trois façons d'arriver dans une session, comme pour X.

1. **Un gestionnaire d'affichage** montre un écran de connexion et lance la session que vous choisissez. La page Wayland liste ceux qui savent lancer des compositeurs, avec l'endroit où chacun tourne. À la date de rédaction : GDM et SDDM (Wayland ou Xorg), `greetd` (Wayland, Xorg ou la console texte), LightDM (Xorg), `ly` et `emptty` (console texte) et le gestionnaire de connexion de KDE (Wayland). Beaucoup de compositeurs ajoutent une entrée de session : le wiki dit de regarder dans `/usr/share/wayland-sessions/` pour voir comment l'un d'eux est lancé.
2. **Depuis la console.** Un compositeur peut généralement être lancé depuis une console texte ; sa propre page de manuel dit comment, et le chapitre 12 le fait pour celui que vous choisirez.
3. **Un service systemd**, la voie la moins courante. Le wiki montre une unité qui est en conflit avec `getty@tty1.service` et lance un compositeur pour un seul utilisateur, et dit que l'Universal Wayland Session Manager (`uwsm`) peut générer de telles unités et intégrer les applications à systemd.

La règle du chapitre 10 reste valable : un gestionnaire d'affichage lance une session que vous n'avez pas tapée, donc sachez comment retrouver une console, et comment le désactiver depuis l'image live si besoin, avant d'en activer un.

## Pratique : lire une session Wayland

Faites ceci dans la VM, après un **instantané**. Il vous faut un compositeur en cours d'exécution. La liste du wiki cite Weston comme compositeur de référence du projet, avec son propre paquet ; si vous avez déjà construit le vôtre au chapitre 12, utilisez-le plutôt, car les observations sont les mêmes. La façon de lancer un compositeur se trouve dans sa page de manuel.

```text
Observer :  echo "$XDG_SESSION_TYPE" "$WAYLAND_DISPLAY" "$DISPLAY"
            ls /usr/share/wayland-sessions
            wayland-info | head                 (paquet wayland-utils)
Événements : wev                                (l'outil du wiki pour les événements Wayland)
Xwayland :  installer xorg-xwayland, xorg-xeyes et xorg-xlsclients
            xeyes &                             (les yeux suivent-ils le pointeur ?)
            xlsclients -l
Toolkit :   lancer un programme GTK, lister les clients avec xlsclients -l ;
            le relancer avec GDK_BACKEND=x11 et lister de nouveau
```

Notez : la valeur des trois variables (le wiki dit que `WAYLAND_DISPLAY` commence par `wayland-` et que `XDG_SESSION_TYPE` vaut `wayland`), les premières lignes de `wayland-info`, si Xwayland a seulement démarré, et lequel des deux lancements de GTK apparaît dans `xlsclients -l`. Si le wiki a raison, seul le lancement forcé y figure. Xwayland est démarré par le compositeur : si aucun programme X ne s'ouvre, la consigne du wiki lui-même est de lire la documentation du compositeur à ce sujet. Le graphisme d'une machine virtuelle peut aussi pousser un compositeur à refuser de démarrer, ce qui dépend du GPU virtuel que propose votre hyperviseur et n'est pas couvert par les pages lues ici ; lisez d'abord son message d'erreur.

Si quelque chose échoue, restaurez l'instantané. Erreurs courantes : comparer deux lancements dans des sessions différentes ; oublier que `xeyes` et `xlsclients` sont des outils X et ne voient donc que les fenêtres Xwayland ; et tester un changement de pilote sur la seule machine dont vous disposez.

Les résultats attendus ci-dessus sont les affirmations du wiki, pas les nôtres : le laboratoire n'a pas été exécuté sur une session Wayland pendant la rédaction de ce chapitre, et l'environnement de rédaction n'a aucun graphisme.

## Sur le terrain : isolation, portails et écrans distants

- **Administration système.** L'affichage à distance fonctionne autrement. À la date de rédaction, le wiki liste plusieurs options : un arrière-plan VNC via `wayvnc` pour les compositeurs basés sur wlroots, le bureau à distance intégré au compositeur de GNOME et `krfb` de KDE, et `waypipe`, un mandataire transparent pour les applications Wayland qui vient avec un script pour tourner par SSH. Le moteur RDP de wlroots a été retiré, dit la page.
- **Ingénierie de la sécurité.** Wayland isole les entrées et les sorties de chaque fenêtre, ce qui ferme le problème de X vu au chapitre 10. Wikipédia ajoute l'autre moitié : les applications ne peuvent généralement ni prendre de captures d'écran ni injecter des entrées sans passer par `xdg-desktop-portal` ou sans accès privilégié, et un Wayland Security Module proposé vise à centraliser ces décisions. Xwayland est l'exception à retenir : c'est un serveur X, donc ce qui passe par lui garde les faiblesses de X.
- **Forensique.** Xorg a un journal bien connu. Les pages lues pour ce chapitre ne nomment aucun journal Wayland courant : trouvez où écrit votre compositeur avant un incident, et regardez aussi dans le journal de systemd.
- **Tests d'intrusion.** Les outils d'automatisation et de capture sont l'endroit où les deux piles diffèrent le plus (voir le tableau plus haut). L'injection d'entrées avec `ydotool` n'est pas limitée à Wayland, et le wiki dit de démarrer d'abord son service utilisateur. Ne vous exercez que sur votre propre VM.

Pour le point de vue de quelqu'un qui a fait le saut, lisez l'article de blog dans les ressources : un utilisateur d'i3 passé à sway rapporte que les machines Intel et AMD fonctionnent bien, que le NVIDIA propriétaire cause des bogues graphiques et des plantages, et que ses scripts de capture d'écran et de partage d'écran ont dû être réécrits.

Sur votre propre VM, en lecture seule, ajoutez à `machine-card.txt` : le type de session, la sortie de `xlsclients -l | head`, et `env | grep -e GDK -e QT -e SDL`, qui montre si une variable de toolkit a été fixée à la main. Ne changez rien, et n'examinez que des systèmes qui vous appartiennent ou pour lesquels vous avez une autorisation écrite.

## Points clés : Wayland

- Wayland est un protocole ; le compositeur qui le parle est le serveur d'affichage et agence aussi les fenêtres. Il n'y a pas de serveur d'affichage à installer, seulement un compositeur à choisir.
- Les clients dessinent eux-mêmes dans des tampons ; le compositeur décide quelle fenêtre reçoit chaque événement d'entrée.
- Le pilote graphique doit prendre en charge GBM et le système doit utiliser le réglage de mode par le noyau ; les règles NVIDIA dépendent de la version du pilote.
- `WAYLAND_DISPLAY` et `XDG_SESSION_TYPE` disent ce que vous faites tourner. Xwayland exécute les vieilles applications X, apparaît avec `xeyes` et `xlsclients -l`, et n'a aucune de l'isolation de Wayland.
- Les variables d'environnement des toolkits choisissent l'arrière-plan, par exemple `GDK_BACKEND=x11`.
- Les outils et les comportements changent : la capture des entrées, la persistance du presse-papiers, la capture d'écran et l'automatisation exigent un outil adapté à Wayland ou un portail.

```quiz
Dans une session Wayland, quel programme est le serveur d'affichage ?
- [ ] Le serveur X, lancé par le gestionnaire de fenêtres
- [x] Le compositeur, qui agence aussi les fenêtres
- [ ] Le gestionnaire d'affichage, qui dessine l'écran de connexion et les fenêtres
> Wayland est un protocole ; un serveur d'affichage qui le parle s'appelle un compositeur, et il fait aussi le travail d'un gestionnaire de fenêtres à composition. Il n'y a ni serveur X séparé ni gestionnaire de fenêtres séparé dans le cas natif.
```

```quiz
Que doit prendre en charge un pilote graphique pour que des compositeurs Wayland tournent dessus ?
- [ ] Un pilote DDX pour chaque application
- [x] GBM, avec le réglage de mode par le noyau en service pour la plupart des compositeurs
- [ ] Le paquet xf86-video-vesa
> L'exigence du wiki : la prise en charge de GBM, que tous les pilotes libres ont et que le pilote propriétaire NVIDIA a à partir de la version 495 à la date de rédaction. Il n'y a pas de couche DDX sous Wayland.
```

```quiz
Un programme graphique tourne dans une session Wayland mais vous soupçonnez qu'il n'est pas natif. Comment le wiki suggère-t-il de le vérifier ?
- [ ] Le chercher dans /var/log/Xorg.0.log
- [x] Lancer xeyes et déplacer le pointeur sur la fenêtre : si les yeux suivent, elle passe par Xwayland
- [ ] Regarder s'il a été installé depuis l'AUR
> Xwayland est un serveur X qui tourne comme client de Wayland, donc un programme X apparaît avec les outils X. xeyes, xwininfo et xlsclients -l sont les trois méthodes que donne le wiki.
```

```quiz
Vous voulez qu'une application GTK tourne via Xwayland dans une session Wayland. Que dit le wiki de définir ?
- [ ] QT_QPA_PLATFORM=wayland
- [x] GDK_BACKEND=x11
- [ ] XDG_SESSION_TYPE=x11
> GTK utilise Wayland par défaut, mais une variable d'environnement peut forcer X. L'équivalent pour Qt est QT_QPA_PLATFORM=xcb.
```

```flashcard
Quelle est la différence entre un gestionnaire de fenêtres et un compositeur ?
---
Un gestionnaire de fenêtres agence les fenêtres et est un client ordinaire du serveur X, qui fait le dessin et les entrées. Un compositeur Wayland est le serveur d'affichage lui-même et agence aussi les fenêtres : il n'y a donc qu'un seul programme.
```

```flashcard
Citez deux façons de savoir si votre session est Wayland.
---
WAYLAND_DISPLAY commence par wayland- et XDG_SESSION_TYPE vaut wayland. Pour savoir si un programme passe par Xwayland, lancez xeyes et regardez si les yeux suivent le pointeur sur sa fenêtre, ou listez les clients X avec xlsclients -l.
```

```explain
Avec vos propres mots : qu'est-ce que Wayland change au fait qu'un programme lise les touches que vous tapez dans un autre, et qu'est-ce que Xwayland change à son tour ?
---
Avec Wayland, c'est le compositeur qui décide quelle fenêtre reçoit chaque événement et chaque fenêtre a son propre tampon, donc un client ordinaire ne voit que ses propres entrées ; la capture d'écran et les fausses entrées passent par des portails, avec permission. Xwayland est un serveur X : les applications qui passent par lui gardent l'ancien comportement à l'intérieur de ce serveur, et il n'a pas les fonctions de sécurité de Wayland.
```

```resources
- title: Wayland, ArchWiki
  url: https://wiki.archlinux.org/title/Wayland
  source: archwiki
  kind: reference
  why: Les prérequis, une liste de compositeurs et de gestionnaires d'affichage, Xwayland et sa détection, les variables d'arrière-plan des toolkits, les outils utiles et le dépannage. Les listes changent souvent. (En anglais.)
  checked: 2026-12-19
- title: Wayland architecture
  url: https://wayland.freedesktop.org/architecture.html
  source: other
  kind: tutorial
  why: La comparaison de X et de Wayland par le projet lui-même : qui dessine, qui aiguille les entrées, comment clients et compositeur se parlent, ce que le compositeur reprend au serveur X. (En anglais.)
  checked: 2026-12-19
- title: Wayland (protocol), Wikipedia
  url: https://en.wikipedia.org/wiki/Wayland_(protocol)
  source: wikipedia
  kind: reference
  why: Les origines, la séparation entre protocole et compositeur, Weston et wlroots, Xwayland, les portails pour la capture et le bureau à distance, ainsi que les critiques et affirmations sur la sécurité. (En anglais.)
  checked: 2026-12-14
- title: Six months with Wayland, sway and i3
  url: https://jpetazzo.github.io/2024/04/29/six-months-with-wayland-sway-i3
  source: blog
  kind: discussion
  why: Le récit d'un utilisateur passé d'i3 à sway : ce qui marchait sur Intel et AMD, ce qui cassait avec NVIDIA propriétaire, et les outils à remplacer. L'expérience d'une personne en 2024, avec une note de 2025. (En anglais.)
  checked: 2026-12-19
- title: Wayland Explorer
  url: https://wayland.app/protocols/wayland-protocols
  source: other
  kind: detour
  why: Facultatif. Un site tiers qui présente les définitions de protocoles sous forme de pages lisibles, classées par maturité et par projet (wlr, KDE, Hyprland, COSMIC et d'autres). Il montre comment un protocole grandit par extensions. (En anglais.)
  checked: 2026-12-19
```
