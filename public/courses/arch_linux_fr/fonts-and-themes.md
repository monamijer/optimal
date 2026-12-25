# Polices et thèmes : comment le texte et les widgets prennent leur apparence

> Objectifs : dire quelle partie du système décide de la façon dont le texte est dessiné et laquelle décide de celle des boutons ; installer une police pour un utilisateur et demander à fontconfig ce qu'il utilisera ; écrire des règles fontconfig qui prennent réellement effet ; définir une apparence GTK ou Qt à partir de fichiers et de variables
>
> Instantané : écrit d'après la page Font configuration de l'ArchWiki (dernière modification le 28 mai 2026), la page Fonts (27 octobre 2026), la page GTK (26 octobre 2026) et la page Qt (22 octobre 2026), lues dans une copie enregistrée du wiki le 19 décembre 2026. Le comportement de fontconfig a été testé avec fontconfig 2.15.0 sur une machine de type Debian, pas sur Arch, et cette machine avait un fichier système supplémentaire qui changeait son rendu par défaut : seuls les changements produits par les règles ont donc été comparés, jamais les valeurs par défaut. Le comportement de GTK et de Qt n'a pas été exécuté : il vient du wiki. Les pages en ligne l'emportent.

Le chapitre 12 s'est terminé sur un gestionnaire de fenêtres qui dessine des bordures et rien d'autre. Tout ce qui se trouve dans les fenêtres, de la forme des lettres à la couleur d'un bouton, est décidé par les programmes eux-mêmes, au moyen de deux systèmes distincts. Ce chapitre les nomme, montre comment demander à chacun ce qu'il fait, et explique pourquoi un changement dans l'un ne touche pas l'autre.

## Deux systèmes, deux jeux de fichiers

- **Le texte** est dessiné avec des polices choisies par **fontconfig** et tramées par FreeType. Fontconfig est une bibliothèque qui donne aux applications une liste de polices et les règles de leur rendu ; FreeType les dessine selon ces règles.
- **Les widgets** (boutons, menus, barres de défilement) sont dessinés par le toolkit avec lequel le programme a été construit, surtout **GTK** ou **Qt**, comme le chapitre 11 l'a présenté. Chaque toolkit a son propre thème, son propre fichier de réglages et ses propres variables.

Ce sont deux ensembles de programmes qui lisent des fichiers : tout ce qui suit a donc sa place dans le dépôt du chapitre 13. Et il y a une raison pour laquelle un gestionnaire de fenêtres nu a l'air austère : la page GTK du wiki dit que la plupart des environnements de bureau gèrent ces réglages à votre place avec un outil de réglages, grâce au mécanisme XSettings. Un gestionnaire de fenêtres sans cela ne laisse que les fichiers et les variables.

## Les polices : ce qu'elles sont et où elles vivent

La page Fonts range les polices en deux familles. Les polices **bitmap** stockent une image en pixels de chaque glyphe à chaque taille. Les polices **vectorielles** (outline) stockent des courbes qui s'adaptent à toutes les tailles, et ce sont celles qu'on utilise sur un bureau : TrueType et OpenType, avec les extensions `ttf` et `otf`. La page ajoute que PSF, le format que le noyau utilise pour les polices de la console, n'est pas pris en charge par Xorg.

Fontconfig parcourt des répertoires fixes, récursivement. Le wiki liste `/usr/share/fonts/` et `~/.local/share/fonts`, avec `~/.fonts/` obsolète. Vous voyez ce qu'il connaît avec `fc-list`, et ce que contient un fichier avec `fc-query`.

Testé, dans un répertoire personnel jetable :

- Un fichier de police copié dans `~/.local/share/fonts/demo/` est apparu tout de suite dans `fc-list`, sans lancer `fc-cache`. Le wiki dit que rafraîchir le cache est en général inutile, parce que les logiciels qui utilisent la bibliothèque le font eux-mêmes.
- `fc-query -f '%{family[0]}\n' fichier` a affiché le nom de famille (`DejaVu Serif`), qui est celui que l'on utilise dans les règles.
- Sur cette version, le `~/.fonts/` obsolète était encore parcouru. Ne comptez pas là-dessus.

Trois façons d'installer une police, dans l'ordre de préférence du wiki :

1. **Un paquet** (`pacman`), ou un paquet que vous construisez vous-même : le gestionnaire de paquets peut alors la mettre à jour et la supprimer, et le wiki dit de donner cette capacité à pacman.
2. **Un répertoire utilisateur**, `~/.local/share/fonts/`, un dossier par police pour la clarté. Convient quand vous êtes seul à lancer des programmes graphiques.
3. **`/usr/local/share/fonts/`** pour tous les utilisateurs. Le wiki dit que `/usr/share/fonts/` appartient au gestionnaire de paquets et ne doit pas être modifié à la main, et que les fichiers de polices doivent avoir au moins le mode `444`, les répertoires `555`.

## Demander à fontconfig ce qu'il va faire

Deux commandes répondent à presque toutes les questions :

- `fc-list` liste ce qui est installé, et peut filtrer : `fc-list :lang=ar` pour une langue, `fc-list :charset=2B9D` pour un caractère Unicode. Testé : les deux ont fonctionné, avec 14 et 7 fichiers sur la machine de test.
- `fc-match` répond à « que recevrait une application si elle demandait ceci ? ». Il résout aussi les noms génériques.

Testé sur la machine de test, `fc-match` a donné `DejaVu Serif` pour `serif`, `Inter` pour `sans-serif` et `DejaVu Sans Mono` pour `monospace`. Le wiki donne DejaVu Sans comme exemple de la famille sans empattement. Rien n'est faux : les noms génériques sont des alias, et ce qu'ils désignent dépend de ce qui est installé et des règles en vigueur. Ne supposez pas ; demandez.

Pour le tableau complet, utilisez `fc-match --verbose sans-serif`, qui affiche chaque propriété que la correspondance portera, dont `hintstyle` et `rgba`. Le wiki note que les nombres sont expliqués dans fonts-conf(5) ; dans le test, `hintstyle` valait 0, 1, 2 et 3 après des règles qui fixaient none, slight, medium et full, ce qui est la lecture du wiki (`3` est `hintfull`).

## Écrire des règles qui prennent effet

Fontconfig se configure en XML, documenté dans fonts-conf(5). Le fichier utilisateur est `$XDG_CONFIG_HOME/fontconfig/fonts.conf`, et le répertoire utilisateur est `$XDG_CONFIG_HOME/fontconfig/conf.d/`. Le fichier central `/etc/fonts/fonts.conf` est remplacé par les mises à jour et ne doit pas être modifié. Le wiki dit que le préréglage `50-user.conf` doit être activé pour que les fichiers utilisateur soient lus ; sur la machine de test, `fc-conflist` le montrait activé. La leçon du chapitre 13 revient : les anciens chemins `~/.fonts.conf` et `~/.fontconfig` sont obsolètes au profit des chemins XDG.

Un fichier minimal, avec l'en-tête que donne le wiki :

```text
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <!-- les règles vont ici -->
</fontconfig>
```

La plupart des questions que l'on pose concernent l'**ordre**, et les tests y ont répondu :

- **Noms de fichiers.** Fontconfig lit les fichiers d'un répertoire `conf.d` dans l'ordre trié, et seulement ceux dont le nom commence par un chiffre et se termine par `.conf` ; la page de manuel le dit. Testé : une règle dans `zz.conf` n'a eu aucun effet, et la même règle dans `90-zz.conf` en a eu un.
- **La dernière l'emporte.** Avec `20-a.conf` qui fixe `hintfull` et `80-b.conf` qui fixe `hintnone`, le résultat était none ; en inversant, il était full. Une règle qui assigne une valeur remplace ce qu'une règle antérieure avait fixé.
- **`fonts.conf` après `conf.d`.** Dans le répertoire utilisateur, `fonts.conf` l'a emporté sur un fichier de `conf.d` quel que soit le numéro de ce fichier (un fichier `90-` fixait full, `fonts.conf` fixait slight, et le résultat était slight).
- **La position, pas l'auteur.** Le wiki a un paragraphe qui dit que les règles utilisateur l'emportent en général sur les règles des fichiers à numéro plus élevé, et un bandeau qui dit que le comportement réel semble différent. Dans un test qui plaçait une règle de plus après toute la configuration d'origine, qui comprend vos fichiers utilisateur, cette règle tardive a gagné. Ce qui décide est la place d'une règle dans l'ordre de chargement. Tout paquet qui livre un fichier numéroté au-dessus de `50-user.conf` peut vous supplanter pour les polices qu'il nomme ; sur la machine de test, un tel fichier existait. Le conseil du wiki est le bon : ne raisonnez pas, interrogez avec `fc-match --verbose`.
- **Les préréglages ajoutent.** Le wiki dit que les préréglages de `/usr/share/fontconfig/conf.avail` peuvent être activés par un lien symbolique, par utilisateur ou globalement, et qu'ils remplacent les réglages correspondants. Le fichier de préréglage lui-même dit qu'il utilise `append`, de sorte que « most clients would take a look at the first place only ». Testé : un lien symbolique utilisateur vers le préréglage `bgr` a ajouté une seconde valeur `rgba` et laissé la première en vigueur. Si un préréglage semble ne rien faire, la raison est une valeur fixée plus tôt.

Les boutons de rendu que décrit le wiki, chacun étant une propriété que vous assignez dans une règle `match target="font"` :

| Propriété | Ce qu'elle fait | La valeur par défaut ou la note du wiki |
| --- | --- | --- |
| `antialias` | lisse les bords des glyphes | activé |
| `hinting` et `hintstyle` | alignent les contours des glyphes sur la grille de pixels : `hintnone`, `hintslight`, `hintmedium`, `hintfull` | hinting activé, `hintslight` par défaut ; les applications peuvent le remplacer |
| `autohint` | ignore les indications propres à la police et en calcule de nouvelles | peu de raisons de l'utiliser, sauf si les indications de la police sont cassées ou absentes |
| `rgba` | l'ordre des parties rouge, verte et bleue de chaque pixel : `rgb`, `bgr`, `vrgb`, `vbgr`, `none` | doit correspondre à votre écran ; utilisez `none` pour les dispositions inhabituelles comme Pentile |
| `lcdfilter` | réduit les franges de couleur quand le rendu sous-pixel est activé | `lcddefault` convient à la plupart des gens |

Pourquoi `rgba` compte-t-il ? Le rendu sous-pixel augmente la netteté du texte en utilisant les bandes de couleur séparées à l'intérieur de chaque pixel, et la page de Wikipédia, dans la digression, dit qu'avec la mauvaise disposition le résultat est pire que l'absence de rendu sous-pixel. FreeType a deux méthodes de ce type, Harmony et une méthode de type ClearType. Le wiki dit que le paquet d'Arch active celle de type ClearType et recommande un filtre LCD avec elle, alors que Wikipédia dit que le réglage par défaut en amont est Harmony : la valeur par défaut dépend donc du paquet que vous avez installé. Vérifiez, ne supposez pas.

## Substituer et se rabattre

Deux formes remplacent une police par une autre, et le wiki montre les deux. Un `<alias>` avec `<prefer>` place des familles avant celle demandée. Une règle `<match target="pattern">` teste une famille et la modifie. Testé avec un nom de famille qui n'existe pas :

- `fc-match "Made Up Family"` a donné la police par défaut ; après un alias qui préférait `DejaVu Serif`, il a donné `DejaVu Serif`.
- Le même alias pour `Helvetica` n'a **rien** changé : la réponse est restée une police à métriques compatibles (`TeX Gyre Heros`). La raison la plus probable, cohérente avec l'étape suivante, est que la substitution propre au système pour Helvetica est une correspondance plus forte qu'un alias faiblement lié.
- Ajouter `binding="same"` à l'alias, ou utiliser la forme `match` avec `binding="same"` comme le fait l'exemple du wiki, a fait que `fc-match Helvetica` renvoie `DejaVu Serif`.

C'est l'échec à reconnaître : une règle correcte, chargée, et ignorée. `fc-match` le montre en une ligne, c'est pourquoi vous testez chaque règle avec lui.

Le repli fonctionne caractère par caractère. Quand la police choisie n'a pas de glyphe, fontconfig essaie la famille suivante. Le wiki montre comment ordonner les replis en préférant une police latine puis une police pour une autre écriture dans l'alias `serif`, `sans-serif` ou `monospace`, et en vérifiant avec `fc-match --all serif | head`. Un conseil de plus à cet endroit : avec une locale chinoise, le wiki dit de définir `FC_LANG`, sinon le texte anglais peut aussi être dessiné avec la police chinoise.

## Les programmes qui ignorent fontconfig

Certains programmes ne lisent pas fontconfig. L'exemple du wiki est URxvt, qui lit les ressources X : `Xft.hinting`, `Xft.hintstyle`, `Xft.antialias`, `Xft.rgba`, `Xft.lcdfilter` dans `~/.Xresources`, chargées avec `xrdb` et vérifiées avec `xrdb -q`. Il ajoute un avertissement : Qt 6.8 avec le moteur xcb s'est mis à préférer les ressources X à fontconfig, de sorte que sous X ces lignes peuvent compter même pour des programmes qui le prennent en charge. Non exécuté : il n'y a pas de serveur X ici.

## GTK : fichiers, variables et le piège de Wayland

Les points principaux de la page GTK, dont aucun n'a été exécuté ici :

- **Où.** GTK 3 lit `$XDG_CONFIG_HOME/gtk-3.0/settings.ini`, et à l'échelle du système `/etc/gtk-3.0/settings.ini` ; GTK 2 lit `~/.gtkrc-2.0` ou `$GTK2_RC_FILES`. Seules les applications lancées après la modification montrent le changement.
- **Quoi.** `gtk-theme-name`, `gtk-icon-theme-name` et `gtk-font-name`. Le wiki note que les noms de thème et d'icônes sont les noms de leurs **répertoires**, pas le `name` de `index.theme`. Les thèmes vivent dans `~/.themes` ou `~/.local/share/themes`, ou viennent en paquets.
- **Variante sombre.** Pour GTK 3, `gtk-application-prefer-dark-theme = true` ; pour GTK 4, `gsettings set org.gnome.desktop.interface color-scheme prefer-dark`. `GTK_THEME=Adwaita:dark` placé avant une commande force un thème pour ce programme.
- **Les autres endroits qui remplacent.** Les environnements de bureau et les applications peuvent remplacer les fichiers. Pour les programmes GTK 4 construits sur libadwaita, le wiki dit qu'un thème personnalisé exige une prise en charge particulière et peut demander la variable `GTK_THEME`.
- **Wayland.** Le piège du wiki, et le lien avec le chapitre 11 : avec le moteur Wayland, toute clé qui existe dans le schéma GSettings `org.gnome.desktop.interface` est lue depuis GSettings et non depuis `settings.ini`. Pour thématiser des programmes GTK sous Wayland, on fixe ces clés avec `gsettings`, ou on utilise `GTK_THEME` pour le thème seul. `GDK_BACKEND=x11` force le moteur X via Xwayland, comme le chapitre 11 l'a montré.

## Qt : styles, thèmes de plateforme et une page qui dit être périmée

La page Qt marque elle-même sa section sur les styles comme périmée et à mettre à jour pour Qt 6 : lisez-la donc comme une carte d'idées plutôt que comme une recette à jour. Son contenu :

- Qt 5 choisissait un style selon l'environnement de bureau : celui qui est sélectionné dans KDE Plasma, GTK dans plusieurs bureaux GTK, et Fusion sinon. `QT_STYLE_OVERRIDE` ou l'option `-style` en force un.
- En dehors d'un bureau complet, Qt n'a pas d'outil de configuration propre et peut manquer d'icônes. Le wiki donne deux réponses : fixer `XDG_CURRENT_DESKTOP` à `KDE` ou `GNOME` et utiliser l'outil de ce bureau, ou installer `qt5ct` et `qt6ct`, les lancer pour choisir le thème d'icônes, et fixer `QT_QPA_PLATFORMTHEME=qt5ct:qt6ct` pour que les applications Qt utilisent leurs réglages.
- Si un programme Qt casse après une mise à jour de Qt, le wiki dit de vérifier `QT_STYLE_OVERRIDE` et `QT_QPA_PLATFORMTHEME`, car un greffon de style construit pour l'ancien Qt peut en être la cause.

Ces variables sont de même nature que `QT_QPA_PLATFORM` du chapitre 11. Mettez-les là où le chapitre 13 vous a appris à mettre l'environnement : dans un fichier que la session lit, pour un gestionnaire de fenêtres lancé depuis un shell de connexion, `~/.zprofile` ou le réglage d'environnement propre au compositeur.

## Pourquoi un thème disparaît sous root

Les deux pages rapportent le même problème : les fichiers de réglages utilisateur (`settings.ini`, `~/.gtkrc-2.0`, `Trolltech.conf` de Qt) appartiennent à votre compte, donc un programme graphique lancé sous un autre utilisateur ne les lit pas. Les remèdes du wiki sont des fichiers à l'échelle du système sous `/etc`, des liens symboliques de ceux-ci vers vos fichiers, ou le lancement de l'outil d'apparence sous root. Un lien symbolique de `/etc` vers votre répertoire personnel fait lire à un processus root un fichier que vous, ou tout ce qui tourne sous votre compte, pouvez écrire. Pour des couleurs et des polices, c'est peut-être acceptable ; copiez le fichier plutôt que de le lier si vous voulez que le choix soit délibéré, et évitez de lancer des programmes graphiques sous root.

## Pratique : une police, deux règles et une apparence

Faites ceci dans la VM, après un **instantané**. Les étapes fontconfig ont été exécutées dans un répertoire personnel jetable avec la version de fontconfig de la ligne d'instantané ; le fichier GTK et tout ce qui s'affiche à l'écran ne l'ont pas été.

Consignez à quoi se résolvent les noms génériques, puis installez une police pour vous (n'importe quel `.ttf` que vous avez déjà ; ici le premier que montre `fc-list`) :

```text
fc-match serif
fc-match sans-serif
fc-match monospace
mkdir -p ~/.local/share/fonts/demo
cp "$(fc-list : file | grep -m1 '\.ttf:' | cut -d: -f1)" ~/.local/share/fonts/demo/MyDemo.ttf
fc-list | grep MyDemo
fc-query -f '%{family[0]}\n' ~/.local/share/fonts/demo/MyDemo.ttf
```

Écrivez un alias pour une famille qui n'existe pas, et voyez-le fonctionner :

```text
mkdir -p ~/.config/fontconfig/conf.d
cat > ~/.config/fontconfig/fonts.conf << 'EOF'
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <alias>
    <family>Made Up Family</family>
    <prefer><family>DejaVu Serif</family></prefer>
  </alias>
</fontconfig>
EOF
fc-match "Made Up Family"
```

Vérifiez la règle des noms de fichiers. Le premier fichier est ignoré, le second est lu ; `fc-match -v` affiche l'effet :

```text
fc-match -v sans-serif | grep hintstyle
cat > ~/.config/fontconfig/conf.d/zz-hint.conf << 'EOF'
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <match target="font"><edit name="hintstyle" mode="assign"><const>hintfull</const></edit></match>
</fontconfig>
EOF
fc-match -v sans-serif | grep hintstyle
mv ~/.config/fontconfig/conf.d/zz-hint.conf ~/.config/fontconfig/conf.d/90-hint.conf
fc-match -v sans-serif | grep hintstyle
```

Passons maintenant au côté GTK, puis suivons tout avec l'alias du chapitre 13 :

```text
mkdir -p ~/.config/gtk-3.0
printf '[Settings]\ngtk-font-name = DejaVu Sans 11\n' > ~/.config/gtk-3.0/settings.ini
dotfiles add .config/fontconfig .config/gtk-3.0/settings.ini
dotfiles commit -m "fonts and gtk"
dotfiles ls-files
```

Lancez une application GTK 3 depuis votre gestionnaire de fenêtres et regardez sa police. Notez : à quoi se résolvent les trois noms génériques ; la valeur de `hintstyle` avant, après le fichier `zz-` et après le fichier `90-` ; ce qu'a affiché `fc-match "Made Up Family"` avant et après ; et la sortie de `dotfiles ls-files`. Attendu d'après le test : le fichier `zz-` ne change rien, le fichier `90-` change `hintstyle`, l'alias change la correspondance, et `ls-files` liste les fichiers que vous avez ajoutés.

Si quelque chose échoue, restaurez l'instantané. Erreurs courantes : un fichier de `conf.d` dont le nom ne commence pas par un chiffre ; une règle correcte mais battue par une liaison forte (essayez `binding="same"`) ; un en-tête XML manquant ; et attendre d'un programme en marche qu'il remarque le changement, alors que seuls les programmes lancés ensuite le font.

## Sur le terrain : ce qu'une apparence peut révéler et ce qu'elle peut charger

- **Administration système.** Les polices installées en paquets peuvent être listées, mises à jour et supprimées ; celles copiées à la main, non. Quand deux machines n'affichent pas pareil, comparez `fc-match --verbose` sur chacune avant de toucher un fichier. Pour un logiciel qui rend du texte sur un serveur, comme un générateur de rapports, une police manquante peut être la cause d'une sortie fausse.
- **Ingénierie de la sécurité.** Une police ou un thème de source inconnue est un fichier que des bibliothèques analysent sous votre compte. L'analyse des polices a été une source de vulnérabilités par le passé, ce qui est une connaissance générale et non une affirmation du wiki : installez donc les polices depuis les dépôts quand vous le pouvez, et lisez ce que vous adoptez, comme pour l'AUR au chapitre 8. Les liens symboliques vers `/etc` ci-dessus relèvent du même compromis : la commodité contre un processus root qui fait confiance à un fichier inscriptible par l'utilisateur.
- **Forensique.** Le répertoire de polices par utilisateur, les fichiers utilisateur de fontconfig et le cache sous `$XDG_CACHE_HOME/fontconfig` montrent ce qu'un compte a installé et configuré ; de même les fichiers de réglages GTK et Qt et les répertoires de thèmes. Ils sont petits, lisibles et faciles à dater.
- **Tests d'intrusion.** Les fichiers de réglages et les variables qui changent ce qu'un programme charge ou son comportement font partie de la surface d'attaque d'un compte : `GTK_THEME`, `QT_QPA_PLATFORMTHEME` et `QT_STYLE_OVERRIDE` nomment des choses à charger. Sachez où les vôtres sont définis, et lesquels un inconnu pourrait modifier. Ne vous exercez que sur votre propre VM.

Sur votre propre VM, en lecture seule, ajoutez à `machine-card.txt` : les trois noms génériques de polices et ce à quoi ils se résolvent, le nombre de polices que rapporte `fc-list | wc -l`, si `50-user.conf` est activé (`fc-conflist | grep 50-user`), et quels fichiers de réglages et variables GTK et Qt existent sur la machine.

## Points clés : polices, fontconfig et thèmes de toolkits

- Le texte, c'est fontconfig plus FreeType ; les widgets, c'est GTK ou Qt. Ils se configurent séparément, et un gestionnaire de fenêtres nu ne configure ni l'un ni l'autre.
- Installez les polices en paquets quand c'est possible, sinon dans `~/.local/share/fonts`. `fc-list` montre ce qui existe, `fc-match` montre ce qu'une application recevrait, et `fc-match --verbose` montre les propriétés.
- Un fichier de `conf.d` n'est lu que si son nom commence par un chiffre et se termine par `.conf`. La dernière règle l'emporte, et le `fonts.conf` utilisateur est lu après le `conf.d` utilisateur. La position dans l'ordre de chargement décide, pas l'auteur de la règle.
- Les préréglages ajoutent ; ils comblent un vide et ne remplacent pas. Un alias peut perdre contre une substitution intégrée plus forte ; `binding="same"` l'a corrigé dans le test.
- GTK lit `settings.ini` et `~/.gtkrc-2.0`, mais sous Wayland ce sont les clés GSettings qui l'emportent. Qt en dehors d'un bureau complet a besoin d'un thème de plateforme comme `qt5ct` et de `QT_QPA_PLATFORMTHEME`, et sa page admet que des parties sont périmées.
- Les réglages utilisateur ne sont pas lus par les autres comptes, et les lier dans `/etc` fait lire à root un fichier inscriptible par l'utilisateur.

```quiz
Vous avez copié une police dans ~/.local/share/fonts/demo/ et voulez qu'une application la voie. Qu'a montré le test ?
- [ ] Il faut d'abord lancer fc-cache en root, sinon la police reste cachée
- [x] Elle est apparue aussitôt dans fc-list, parce que fontconfig parcourt ce répertoire et que les logiciels rafraîchissent eux-mêmes le cache
- [ ] Elle n'apparaît qu'après avoir ajouté le répertoire à /etc/fonts/fonts.conf
> La police est apparue sans lancer fc-cache. Le wiki dit que le rafraîchissement du cache est en général inutile, et liste ~/.local/share/fonts parmi les chemins par défaut.
```

```quiz
Une règle qui fixe hintstyle se trouve dans ~/.config/fontconfig/conf.d/zz-hint.conf et ne fait rien. Quelle est la raison la plus probable ?
- [ ] La règle exige la valeur hintfull en majuscules
- [x] Les fichiers de conf.d ne sont lus que si leur nom commence par un chiffre et se termine par .conf
- [ ] Les règles utilisateur sont toujours ignorées quand un préréglage est activé
> La page de manuel et le test concordent : zz-hint.conf a été ignoré et 90-hint.conf a pris effet. Renommez le fichier avec un préfixe numérique.
```

```quiz
Un alias préfère DejaVu Serif pour Helvetica, mais fc-match Helvetica renvoie toujours une police à métriques compatibles. Qu'est-ce qui règle le problème ?
- [ ] Déplacer la règle dans un fichier de numéro plus bas
- [ ] Lancer fc-cache pour que la règle soit compilée
- [x] Ajouter binding="same" pour que la règle ne soit pas battue par la substitution forte du système
> L'alias ne faisait rien à lui seul, très probablement parce que la substitution propre au système pour Helvetica l'emporte sur un alias faiblement lié. Avec binding="same" dans l'alias, ou dans une règle match comme le montre le wiki, le résultat est devenu DejaVu Serif.
```

```quiz
Une application Qt sous un gestionnaire de fenêtres nu n'affiche aucune icône et un style inhabituel. Quelle approche le wiki donne-t-il ?
- [ ] Copier le fichier GTK settings.ini dans le répertoire de configuration de Qt
- [x] Installer qt5ct et qt6ct, y choisir le thème, et fixer QT_QPA_PLATFORMTHEME pour que Qt lise ces réglages
- [ ] Fixer GDK_BACKEND pour que Qt se rabatte sur le moteur X
> Qt en dehors d'un environnement de bureau complet n'a pas d'outil propre. Le wiki donne qt5ct et qt6ct avec QT_QPA_PLATFORMTHEME=qt5ct:qt6ct, ou de fixer XDG_CURRENT_DESKTOP pour simuler un bureau. GDK_BACKEND concerne GTK, pas Qt.
```

```flashcard
Quelle est la différence entre fc-list et fc-match ?
---
fc-list liste les polices installées qui correspondent à un filtre, par exemple une langue ou un caractère. fc-match répond à ce qu'une application recevrait réellement si elle demandait un nom, après alias et règles, c'est pourquoi des noms génériques comme sans-serif peuvent se résoudre différemment sur chaque machine.
```

```flashcard
Pourquoi un thème GTK disparaît-il dans un programme lancé sous root, et quelles sont deux issues ?
---
Les fichiers de réglages utilisateur comme ~/.config/gtk-3.0/settings.ini ne sont lus que pour votre compte. Mettez les réglages dans le fichier à l'échelle du système sous /etc, ou lancez l'outil d'apparence sous root. Un lien symbolique de /etc vers votre répertoire personnel marche, mais fait lire à root un fichier que vous pouvez écrire : copier est donc le choix le plus délibéré.
```

```explain
Avec vos propres mots : vous avez modifié une règle de police et rien n'a changé. Listez, dans l'ordre, ce que vous vérifieriez, et dites ce que chaque vérification vous apprendrait.
---
D'abord fc-match --verbose, pour voir ce que l'application recevrait réellement, parce que cela montre si la règle est en vigueur. Ensuite le nom de fichier, puisqu'un fichier de conf.d doit commencer par un chiffre et se terminer par .conf. Puis l'ordre, parce qu'une règle plus tardive ou un fichier de paquet numéroté au-dessus de 50 peut remplacer la mienne. Puis la liaison, puisqu'une règle faible perd contre une règle forte. Enfin, si le programme utilise bien fontconfig ou lit ses propres réglages, comme les ressources X.
```

```resources
- title: Font configuration, ArchWiki
  url: https://wiki.archlinux.org/title/Font_configuration
  source: archwiki
  kind: reference
  why: Chemins de polices, règles fontconfig, hinting, disposition des sous-pixels et filtre LCD, polices de repli et commandes pour les interroger. Son paragraphe sur la priorité des règles porte un bandeau de contestation ; testez avec fc-match. (En anglais.)
  checked: 2026-12-19
- title: Fonts, ArchWiki
  url: https://wiki.archlinux.org/title/Fonts
  source: archwiki
  kind: reference
  why: Formats bitmap et vectoriels, installation de polices en paquets ou à la main, longues listes de paquets de polices par écriture, alias et ordre de repli. Certaines sections sont marquées comme à fusionner dans la page ci-dessus. (En anglais.)
  checked: 2026-12-19
- title: GTK, ArchWiki
  url: https://wiki.archlinux.org/title/GTK
  source: archwiki
  kind: reference
  why: Thèmes GTK 2, 3 et 4, settings.ini et GSettings, la variante sombre, les moteurs GDK et le piège de Wayland, et une longue liste de dépannage dont les thèmes absents sous root. (En anglais.)
  checked: 2026-12-19
- title: Qt, ArchWiki
  url: https://wiki.archlinux.org/title/Qt
  source: archwiki
  kind: reference
  why: Versions de Qt, styles, qt5ct et qt6ct, et remèdes aux icônes manquantes. La section sur les styles est marquée périmée pour Qt 6 : lisez-la pour les idées et vérifiez le comportement actuel avant de copier des réglages. (En anglais.)
  checked: 2026-12-19
- title: fonts-conf(5), Arch manual pages
  url: https://man.archlinux.org/man/fonts-conf.5
  source: manpage
  kind: reference
  why: La description de référence de la configuration de fontconfig : inclusions, nommage et ordre des fichiers de conf.d, fichiers utilisateur XDG, éléments de règles et propriétés. Dense, mais elle tranche des débats que le wiki ne peut pas trancher. (En anglais.)
  checked: 2026-12-19
- title: Subpixel rendering, Wikipedia
  url: https://en.wikipedia.org/wiki/Subpixel_rendering
  source: wikipedia
  kind: detour
  why: Facultatif. Comment les parties rouge, verte et bleue de chaque pixel servent à affiner le texte, pourquoi une mauvaise disposition est pire que rien, et le lien entre ClearType et les deux méthodes de FreeType. (En anglais.)
  checked: 2026-10-12
```
