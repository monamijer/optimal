# Gestionnaires de fenêtres et compositeurs : choisir qui agence vos fenêtres

> Objectifs : dire ce que décide un gestionnaire de fenêtres et ce qu'un gestionnaire autonome vous laisse à faire ; distinguer flottant, en mosaïque et dynamique, et reconnaître les façons de configurer un gestionnaire de fenêtres ; expliquer comment le couple X gestionnaire de fenêtres et gestionnaire de composition correspond à un compositeur Wayland ; et en choisir un, le démarrer, et toujours connaître la sortie de secours.
>
> Instantané : écrit d'après la page Window manager de l'ArchWiki (dernière modification le 13 novembre 2026), la liste de compositeurs de la page Wayland (12 décembre 2026), la page de manuel i3(1) (i3 4.25.1) et celle de sway(1) (paquet 1.12-4), telles qu'elles ont été lues aux dates indiquées dans les ressources. Les pages en ligne ont toujours raison. Les noms de projets, de paquets et « qui est maintenu » changent vite : chaque nom ci-dessous est un exemple « à la date de rédaction », pas une liste de recommandations.

Après les chapitres 10 et 11, vous savez faire tourner un serveur d'affichage. Seul, il montre un écran vide, ou une seule application. Ce chapitre traite de la pièce qui en fait un lieu de travail : le programme qui décide où vont les fenêtres et à quoi elles ressemblent. Sous X, c'est un **gestionnaire de fenêtres**. Sous Wayland, c'est le **compositeur** que vous avez choisi, qui fait le même travail dans le cadre du sien, et le wiki le dit directement : les gestionnaires de fenêtres sont propres à Xorg, et leurs équivalents Wayland s'appellent des compositeurs parce qu'ils jouent aussi le rôle de gestionnaires de fenêtres à composition.

## Ce que décide un gestionnaire de fenêtres

La définition du wiki est courte : un logiciel système qui contrôle le placement et l'apparence des fenêtres dans une interface graphique. Concrètement, il décide de la bordure et de la barre de titre, de la taille et du redimensionnement possible d'une fenêtre, de la façon de passer de l'une à l'autre, et souvent de quelques extras comme des zones où se logent de petites applications ancrées, ou le regroupement de fenêtres en onglets. Une spécification appelée Extended Window Manager Hints permet aux gestionnaires de fenêtres de dialoguer de façon standard avec le serveur et les applications, si bien que les applications n'ont pas besoin de savoir lequel vous utilisez.

Il y a deux façons d'en obtenir un :

- **Dans un environnement de bureau.** Le gestionnaire de fenêtres est une pièce d'un ensemble qui fournit aussi des panneaux, des réglages, un gestionnaire de fichiers, des fonds d'écran, etc., de façon que les morceaux s'accordent.
- **Autonome.** Vous choisissez le gestionnaire de fenêtres et ajoutez tout le reste vous-même. La liste du wiki de ce que cela implique : un lanceur d'applications, un gestionnaire de fichiers, un démon de notifications, une barre des tâches ou une barre d'état, un outil de fond d'écran et des widgets de bureau, chacun étant un programme distinct. Nos deux ajouts, parce que le laboratoire de ce chapitre en a besoin dès le premier jour : un **émulateur de terminal**, sans lequel vous ne pouvez pas taper de commandes, et un **verrouilleur d'écran**.

Certains gestionnaires de fenêtres autonomes peuvent remplacer celui d'un environnement de bureau, et l'inverse est vrai aussi. L'arbitrage est chaque fois le même : la liberté et un système léger, contre le temps passé à assembler et à entretenir les pièces.

## Trois sortes d'agencement

Le wiki range les gestionnaires de fenêtres en trois types. Les exemples sont ceux du wiki, pour X et pour Wayland, à la date de rédaction.

| Type | Ce qu'il fait | Comment on le pilote | Exemples |
| --- | --- | --- | --- |
| **Flottant** (aussi appelé empilé) | Les fenêtres se comportent comme des feuilles de papier sur un bureau et peuvent se chevaucher | Souris d'abord, comme dans la plupart des bureaux | X : Openbox, Fluxbox, IceWM, JWM, Xfwm. Wayland : labwc (inspiré d'Openbox), KWin, Mutter, Wayfire |
| **En mosaïque** | Les fenêtres sont « carrelées » pour qu'aucune ne se chevauche ; les dispositions peuvent être manuelles, prédéfinies, ou les deux | Raccourcis clavier, avec peu ou pas de souris | X : i3, bspwm, herbstluftwm, Ratpoison, Stumpwm. Wayland : sway, niri, Cagebreak |
| **Dynamique** | Passe d'une disposition en mosaïque à une disposition flottante selon les besoins | Surtout au clavier | X : awesome, dwm, xmonad, qtile, spectrwm. Wayland : Hyprland, dwl, river-classic |

Deux précautions pour lire ces listes. Un même projet peut être classé différemment selon les listes (le wiki met Qtile parmi les gestionnaires dynamiques sous X et parmi les compositeurs en mosaïque sous Wayland), donc prenez les étiquettes comme un point de départ. Et la liste Wayland a aussi un quatrième groupe, « Autres », pour les compositeurs qui ne sont pas faits pour un bureau ordinaire, comme Cage, qui affiche une seule application en plein écran à la manière d'une borne.

## Comment on configure un gestionnaire de fenêtres

C'est la question que la plupart des gens sautent avant de le regretter, parce qu'elle décide de la façon dont vous conservez, partagez et réparez votre installation. Les descriptions du wiki montrent cinq styles :

- **Un fichier texte lu au démarrage.** spectrwm et Ratpoison sont décrits ainsi. Le manuel d'i3 dit qu'il lit `~/.config/i3/config` (ou un emplacement plus ancien). Le manuel de sway dit qu'il cherche dans plusieurs chemins, dont ceux d'i3, et suggère `$XDG_CONFIG_HOME/sway/config`.
- **Un script qui parle au gestionnaire de fenêtres en cours d'exécution.** Le « fichier » de configuration d'herbstluftwm est un script exécuté au démarrage qui envoie des commandes avec `herbstclient` ; bspwm se configure et se pilote par messages.
- **Un langage de programmation.** awesome se configure en Lua, Qtile en Python, xmonad en Haskell (le wiki dit que chaque changement oblige à recompiler, et que le compilateur Haskell pèse plus de 100 Mo), et deux compositeurs Wayland de la liste acceptent du Lua ou du Rust, ou un fichier TOML ou une bibliothèque partagée.
- **Le code source lui-même.** dwm n'a pas de configuration texte ; le wiki dit qu'on modifie son source en C, puis qu'on recompile et redémarre.
- **Un client en ligne de commande plus un démon de touches.** berry se pilote par un client qu'appelle un démon de raccourcis comme `sxhkd`.

Pourquoi cela compte : un fichier texte se copie et se compare facilement (le chapitre 13 traite justement du suivi de tels fichiers) ; un langage donne de la puissance et de nouvelles façons de tout casser ; les modifications de source font d'un compilateur une pièce de votre plan de récupération.

### i3 et sway : une habitude, deux piles

i3 est un gestionnaire de fenêtres en mosaïque pour X, dont le manuel dit qu'il a été écrit parce que le préféré de ses développeurs, wmii, n'avait pas de prise en charge multi-écrans, avait des bogues et était difficile à bidouiller. Sa disposition est un arbre : des conteneurs de division contiennent des fenêtres ou d'autres conteneurs, et les espaces de travail sont des ensembles de conteneurs, comme des bureaux virtuels. sway est décrit comme un compositeur Wayland compatible avec i3, fait parce que les développeurs d'i3 n'avaient pas prévu de porter i3 sous Wayland. Il consulte les emplacements de configuration d'i3 et accepte les commandes au style d'i3. Cela donne un couple utile : ce que vous apprenez sur l'un se transpose en grande partie à l'autre, et l'article de blog des ressources du chapitre 11 décrit quelqu'un qui fait tourner une seule configuration sur les deux. Le manuel de sway que j'ai lu ne liste aucune incompatibilité, donc consultez la documentation de sway elle-même pour les différences avant de vous fier à un fichier.

## La composition : facultative sous X, intégrée sous Wayland

Sous X, un gestionnaire de fenêtres n'est pas obligé de dessiner des ombres ou de la transparence. L'extension Composite fait dessiner les fenêtres par le serveur dans un tampon hors écran, et un **gestionnaire de composition** les fusionne. Certains gestionnaires de fenêtres le font eux-mêmes (le wiki cite Compiz, KWin, Mutter et Xfwm, entre autres) ; pour les autres, on lance un gestionnaire autonome, comme picom (ombres, flou, fondus) ou xcompmgr. C'est de là que vient l'aspect d'un bureau X.

Sous Wayland, il n'y a pas de choix : c'est le compositeur qui compose. Un compositeur de la liste du wiki, River, fait le contraire à dessein : il n'est pas monolithique, et vous laisse choisir n'importe quel gestionnaire de fenêtres qui implémente son protocole de gestion de fenêtres. C'est un rappel que la fusion des rôles dans Wayland est un choix de conception, pas une loi.

## Choisir

Ces critères sont les nôtres, pas ceux du wiki ; utilisez-les pour lire les listes en ligne.

1. **Type de session.** X ou Wayland ? Le matériel peut décider (la note NVIDIA du chapitre 11), de même qu'une application qui ne tourne que sous X.
2. **Clavier ou souris.** Les gestionnaires en mosaïque et dynamiques supposent un usage intensif du clavier.
3. **Style de configuration**, parmi la liste ci-dessus, selon votre tolérance pour chacun.
4. **Ce qu'il faut ajouter.** Le compositeur d'un environnement de bureau vient avec un panneau et des réglages ; un compositeur autonome, non.
5. **Qui le maintient, et d'où il vient.** Beaucoup d'entrées des listes du wiki sont des paquets de l'AUR, marqués « AUR » à côté du nom ; les règles du chapitre 8 s'y appliquent. Certaines entrées indiquent leur propre maturité, par exemple qu'elles sont expérimentales ou à un stade précoce. Vérifiez vous-même la dernière version du projet et son activité récente.
6. **Documentation.** Un gestionnaire de fenêtres avec un bon manuel et une page de wiki vous coûtera moins qu'un autre sans.

Si vous voulez un point de départ et n'avez pas de préférence marquée, trois premiers choix raisonnables, chacun différent :

- **Familier et flottant :** Openbox sous X, ou labwc sous Wayland (décrit comme inspiré d'Openbox). Peu de surprises.
- **Mosaïque au clavier :** i3 sous X, ou sway sous Wayland. Apprenez l'un et vous avez l'essentiel de l'autre.
- **Dynamique et visuel :** Hyprland sous Wayland, que le wiki décrit comme un compositeur dynamique en mosaïque qui ne sacrifie pas l'apparence.

Aucun n'est « le bon ». L'exercice consiste à choisir, puis à vivre avec une semaine avant de changer d'avis.

## Avant de lancer : connaître la sortie de secours

Le wiki dit que les gestionnaires en mosaïque s'appuient fortement sur des raccourcis clavier et peu ou pas du tout sur la souris, de sorte que sur une installation neuve vous pouvez voir un écran vide, sans menu et sans moyen évident de quitter. Avant d'en démarrer un, trouvez dans sa documentation et notez : la touche qui ouvre un terminal, celle qui ferme une fenêtre, celle qui recharge la configuration, et celle qui termine la session. Si vous n'en avez aucune, le changement de console du chapitre 10 est la sortie.

Deux habitudes de plus, toutes deux de notre fait. Gardez une copie fonctionnelle de la configuration avant chaque modification. Et là où le projet offre un moyen de vérifier une configuration sans démarrer, utilisez-le : le manuel d'i3 liste pour cela une option `-C`.

Ce qui démarre la session est ce que vous avez déjà vu. Sous X, `~/.xinitrc` contient une ligne `exec` qui nomme le gestionnaire de fenêtres, ou un gestionnaire d'affichage lance une entrée de session ; le manuel d'i3 recommande de le lancer depuis `~/.xsession`. Sous Wayland, une entrée de session d'un gestionnaire d'affichage, la console, ou une unité systemd (chapitre 11).

## Pratique : en construire un, en casser un

Faites ceci dans la VM, après un **instantané**.

```text
Choisir :   un gestionnaire de fenêtres ou un compositeur dans les listes en ligne ;
            lire sa page de wiki et son manuel ; noter : ouvrir un terminal,
            fermer une fenêtre, recharger, quitter
Installer : le gestionnaire, un émulateur de terminal que sa documentation mentionne,
            et un lanceur (paquet AUR : lire d'abord le PKGBUILD, chapitre 8)
Démarrer :  depuis la console (X : via xinit ; Wayland : son manuel)
Observer :  echo "$XDG_SESSION_TYPE" "$WAYLAND_DISPLAY" "$DISPLAY"
            ps -e | grep -i <son nom>
Changer :   copier la config, changer un raccourci ou un espacement, recharger, confirmer
Casser :    mettre une erreur volontaire dans la config, recharger ou redémarrer,
            noter ce qui se passe
Réparer :   depuis une console, restaurer la copie ; quitter la session et noter comment
```

Notez : les quatre touches, ce que vous avez vu après le changement, et ce que le gestionnaire de fenêtres a fait de l'erreur volontaire (certains refusent de charger, certains reviennent aux valeurs par défaut, certains affichent un message ; ne devinez pas, consignez-le). Le but est que vous sachiez maintenant réparer votre propre bureau depuis une console texte.

Si quelque chose échoue, restaurez l'instantané. Erreurs courantes : aucune touche pour ouvrir un terminal, donc rien où taper ; modifier la configuration sans en avoir de copie ; démarrer depuis le mauvais type de session ; installer depuis l'AUR sans avoir lu la recette ; et choisir cinq outils d'un coup au lieu d'un seul.

Les résultats attendus ci-dessus sont des indications, pas des mesures : le laboratoire n'a pas été exécuté sur un système Arch graphique pendant la rédaction de ce chapitre, et aucune étape d'installation propre à un gestionnaire de fenêtres n'est donnée ici, parce que les pages lues ne décrivent chaque projet que brièvement. Suivez la documentation du projet lui-même pour les étapes exactes.

## Sur le terrain : ce qui s'exécute à votre connexion

Un gestionnaire de fenêtres est un programme qui lance d'autres programmes, comme vous, à la connexion. C'est le fil conducteur commun aux quatre métiers.

- **Administration système.** Les sessions à usage unique existent pour une raison : le wiki liste Cage, qui affiche une seule application en plein écran comme une borne, et un compositeur de type kiosque basé sur GNOME pour les usages fixes comme les écrans muraux et les caisses enregistreuses. Une session qui ne peut exécuter qu'une seule chose est plus facile à garder correcte.
- **Ingénierie de la sécurité.** Chaque extra que vous ajoutez (lanceur, scripts de barre, démon de notifications, outil de fond d'écran) est un logiciel qui tourne avec vos droits. Une configuration écrite sous forme de script s'exécute à chaque connexion : relisez-la comme n'importe quel fichier de démarrage. La note du chapitre 10 sur les écrans de verrouillage s'applique : sous X, certains tournent à l'intérieur du serveur.
- **Forensique.** La persistance sur un compte de bureau se cache dans les endroits qui s'exécutent à la connexion. Notre courte liste : `~/.xinitrc`, les lignes `exec` de la configuration du gestionnaire de fenêtres, les entrées de session sous `/usr/share/wayland-sessions/` (le wiki nomme ce répertoire), et les unités systemd activées de l'utilisateur.
- **Tests d'intrusion.** La même liste est ce que modifierait quelqu'un disposant d'un bref accès à un compte. Apprenez-la sur votre propre VM et nulle part ailleurs.

Sur votre propre VM, en lecture seule, ajoutez à `machine-card.txt` les endroits qui exécutent quelque chose à votre connexion : le contenu de `~/.xinitrc` s'il existe, les lignes de démarrage automatique dans la configuration de votre gestionnaire de fenêtres, `ls /usr/share/wayland-sessions`, et `systemctl --user list-unit-files --state=enabled`. Ne changez rien, et n'examinez que des systèmes qui vous appartiennent ou pour lesquels vous avez une autorisation écrite. (Les auteurs n'ont pas exécuté ces commandes.)

## Points clés : gestionnaires de fenêtres et compositeurs

- Un gestionnaire de fenêtres contrôle le placement et l'apparence des fenêtres. Sous X, c'est un client ordinaire, dans un environnement de bureau ou autonome ; sous Wayland, c'est le compositeur qui fait ce travail.
- Un gestionnaire autonome vous laisse le lanceur, la barre, les notifications, le fond d'écran et le gestionnaire de fichiers, et en pratique aussi un terminal et un verrouilleur d'écran.
- Les fenêtres flottantes se chevauchent et favorisent la souris ; les fenêtres en mosaïque ne se chevauchent jamais et favorisent le clavier ; les dynamiques passent de l'un à l'autre.
- La configuration est un fichier texte, un script de démarrage, un programme dans un langage, le code source, ou un client plus un démon de touches. Le style décide de la façon dont vous sauvegardez et récupérez.
- i3 est pour X et sway est son pendant Wayland compatible avec i3.
- Avant de lancer, connaissez les touches pour ouvrir un terminal, fermer une fenêtre, recharger et quitter ; gardez une copie de la configuration qui fonctionne.
- Tout ce qu'un gestionnaire de fenêtres lance à la connexion s'exécute avec vos droits : relisez-le comme du code de démarrage.

```quiz
Quel type de gestionnaire de fenêtres agence les fenêtres de façon qu'aucune ne se chevauche, et se pilote surtout au clavier ?
- [ ] Flottant
- [x] En mosaïque
- [ ] À composition
> Le wiki décrit les gestionnaires en mosaïque comme carrelant les fenêtres pour qu'aucune ne se chevauche et s'appuyant fortement sur les raccourcis clavier. Les fenêtres flottantes se chevauchent comme du papier sur un bureau.
```

```quiz
Comment le wiki dit-il que dwm est configuré ?
- [ ] Avec un fichier texte dans le répertoire personnel
- [ ] Avec un script qui envoie des commandes au gestionnaire de fenêtres en cours d'exécution
- [x] En modifiant son code source en C, puis en recompilant et en redémarrant
> dwm n'a pas de fichier de configuration texte ; la configuration se fait entièrement en modifiant le source. C'est pourquoi un compilateur fait partie de votre plan de récupération quand vous l'utilisez.
```

```quiz
Vous démarrez un gestionnaire de fenêtres autonome et voyez un écran vide, sans menu ni lanceur. Qu'est-ce que cela vous dit ?
- [ ] Le serveur d'affichage n'a pas démarré
- [ ] Le gestionnaire de fenêtres est cassé
- [x] Un lanceur, une barre et les autres extras sont des programmes distincts que vous devez installer et démarrer
> Le wiki dit qu'un gestionnaire de fenêtres autonome vous laisse des choses comme un lanceur, une barre des tâches, un démon de notifications et un outil de fond d'écran, à fournir par des applications dédiées. Un émulateur de terminal figure aussi sur cette liste, en pratique.
```

```quiz
Sous Wayland, comment le wiki appelle-t-il l'équivalent d'un gestionnaire de fenêtres X ?
- [ ] Un gestionnaire d'affichage
- [x] Un compositeur, qui joue aussi le rôle de gestionnaire de fenêtres à composition
- [ ] Une session Xwayland
> Les gestionnaires de fenêtres sont propres à Xorg ; sous Wayland, l'équivalent s'appelle un compositeur parce qu'il joue aussi le rôle d'un gestionnaire de fenêtres à composition.
```

```flashcard
Citez les trois types de gestionnaire de fenêtres et un exemple de chacun.
---
Flottant, où les fenêtres se chevauchent, par exemple Openbox ; en mosaïque, où les fenêtres ne se chevauchent jamais et où le clavier mène tout, par exemple i3 ou sway ; dynamique, qui passe de la mosaïque au flottant, par exemple dwm, awesome ou Hyprland.
```

```flashcard
Quelles quatre choses notez-vous avant de démarrer un nouveau gestionnaire de fenêtres ?
---
La touche qui ouvre un terminal, celle qui ferme une fenêtre, celle qui recharge la configuration, et celle qui termine la session. Gardez aussi une copie fonctionnelle de la configuration, et connaissez le changement de console du chapitre 10.
```

```explain
Avec vos propres mots : choisissez le gestionnaire de fenêtres ou le compositeur que vous allez construire et justifiez-le avec au moins trois des critères de ce chapitre (type de session, clavier ou souris, style de configuration, ce qu'il faut ajouter, maintenance, documentation).
---
Je choisirais sway sous Wayland : les graphismes de ma VM fonctionnent avec lui, je veux une mosaïque pilotée au clavier, sa configuration est un simple fichier texte que je peux garder dans Git, et j'accepte de devoir ajouter moi-même un lanceur, une barre et un verrouilleur d'écran. Il est dans les dépôts officiels, donc je n'ai pas à lire d'abord une recette de l'AUR, et sa page de manuel liste les pages liées dont j'ai besoin. Je garderai une copie de la configuration qui fonctionne avant chaque changement.
```

```resources
- title: Window manager, ArchWiki
  url: https://wiki.archlinux.org/title/Window_manager
  source: archwiki
  kind: reference
  why: La définition, les trois types, l'arbitrage autonome contre bureau et les longues listes de gestionnaires de fenêtres avec une ligne chacun. Les listes changent ; la page l'emporte sur ce chapitre. (En anglais.)
  checked: 2026-12-19
- title: Wayland, ArchWiki (Compositors section)
  url: https://wiki.archlinux.org/title/Wayland#Compositors
  source: archwiki
  kind: reference
  why: Le pendant Wayland des listes ci-dessus, classé en flottants, mosaïque, dynamiques et autres, avec le paquet de chacun. Lisez la ligne de votre candidat, et le marqueur AUR. (En anglais.)
  checked: 2026-12-19
- title: i3(1), manual page
  url: https://man.archlinux.org/man/i3.1
  source: manpage
  kind: reference
  why: Ce qu'est i3, comment fonctionnent son arbre de conteneurs et ses espaces de travail, où il lit sa configuration, les options pour le lancer et vérifier une configuration, et où trouver le guide de l'utilisateur. (En anglais.)
  checked: 2026-12-09
- title: sway(1), manual page
  url: https://man.archlinux.org/man/sway.1
  source: manpage
  kind: reference
  why: Ce qu'est sway, son lien avec i3 et avec les chemins de configuration d'i3, comment le lancer depuis une console, et la liste des pages de manuel liées pour la configuration, les entrées, les sorties et la barre. (En anglais.)
  checked: 2026-12-09
- title: TinyWM
  url: https://github.com/mackstann/tinywm
  source: github
  kind: detour
  why: Facultatif. Un gestionnaire de fenêtres écrit comme exemple pédagogique, en aussi peu de lignes de C que possible tout en restant lisible : il déplace, redimensionne, met au point et remonte des fenêtres. Il existe une copie annotée du code. (En anglais.)
  checked: 2026-10-07
```
