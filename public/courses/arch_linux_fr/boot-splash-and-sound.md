# Écran de démarrage, son et finitions

> Objectifs : expliquer pourquoi un écran de démarrage doit vivre dans l'initramfs et pourquoi l'ordre compte avec les disques chiffrés ; modifier l'apparence du menu GRUB et le protéger par mot de passe tout en comprenant ce que cette protection ne couvre pas ; décrire la séparation entre PipeWire et WirePlumber et interroger le graphe sonore depuis le terminal
>
> Instantané : écrit d'après la page Plymouth de l'ArchWiki (dernière modification le 12 octobre 2026), GRUB/Tips and tricks (16 septembre 2026), PipeWire (13 août 2026) et WirePlumber (14 octobre 2026), lues dans une copie enregistrée du wiki le 19 décembre 2026. Quelques éléments seulement ont été testés sur une machine Debian sans écran, sans carte son et sans paquets Arch : le générateur de mots de passe GRUB, l'organisation du paquet Plymouth et le client WirePlumber. Chaque section indique ce qui a été testé et ce qui vient de la documentation.

Le chapitre 15 a expliqué la façon dont le texte et les widgets prennent leur apparence. Deux autres éléments façonnent la première minute d'utilisation d'une machine : ce qui s'affiche entre le logo du firmware et l'invite de connexion, et ce qui se passe lorsqu'un programme veut produire du son. Ces couches ne sont installées par défaut que si vous les demandez, ce qui explique qu'une installation fraîche affiche des messages lors du démarrage et qu'un bureau soit silencieux au départ. Ce chapitre présente chaque couche pour que vous puissiez suivre le wiki et reconnaître une mauvaise manipulation avant qu'elle ne vous bloque.

## Trois écrans avant la connexion

Un démarrage passe par trois écrans distincts, dessinés par trois programmes différents.

1. **L'écran du firmware.** Dessiné par l'UEFI ou le BIOS avant que les logiciels ne démarrent. Vous ne pouvez modifier que les options autorisées par le firmware.
2. **Le menu du chargeur d'amorçage.** Dessiné par GRUB ou un autre chargeur (chapitre 6). C'est ici que vous choisissez un noyau ; c'est aussi le premier endroit où l'on peut ajouter un thème ou un mot de passe.
3. **Le noyau et l'espace utilisateur précoce.** Une fois le noyau lancé, des messages défilent pendant que l'initramfs (chapitre 6) trouve et déverrouille le système de fichiers racine. Un écran de démarrage remplace ces messages par une image.

Tout ce qui suit appartient aux chapitres 10 à 12 : gestionnaire de connexion et bureau. Cette suite traite d'abord du deuxième et du troisième écran, puis du son.

## Plymouth : un écran qui doit arriver tôt

Plymouth est un projet de la communauté Fedora, maintenant référencé parmi les ressources de freedesktop.org, qui dessine un écran de démarrage graphique sans scintillement. Le wiki décrit deux moyens d'afficher une image : la gestion des modes par le noyau, lorsque le pilote possède déjà l'écran et que Plymouth ne fait que dessiner dessus, ou, sur les machines UEFI, le framebuffer remis par le firmware. Si aucun des deux ne fonctionne, Plymouth revient au mode texte.

Cela explique la première règle. Un écran de démarrage est utile lorsqu'il apparaît avant que le système de fichiers racine ne soit monté, et seul l'initramfs tourne aussi tôt. Le programme Plymouth et son thème doivent donc se trouver à l'intérieur de l'image initramfs. Le paquet `plymouth` installe des fichiers sur le disque, mais ne fait rien tant que l'image n'a pas été reconstruite avec le hook Plymouth.

### Les étapes données par le wiki

Dans l'ordre :

1. Installez le paquet `plymouth`.
2. Ajoutez `plymouth` au tableau `HOOKS` de `mkinitcpio.conf`, puis régénérez l'image avec `mkinitcpio -P`. Avec le hook `systemd`, `plymouth` vient après lui. Si le disque est chiffré (chapitre 17), `plymouth` doit précéder `encrypt` ou `sd-encrypt`, car l'invite de mot de passe doit être dessinée par quelque chose qui existe déjà.
3. Ajoutez `splash` à la ligne de commande du noyau. Sans cette option, Plymouth n'affiche pas l'écran graphique et se contente d'écrire les messages dans `/var/log/boot.log`. Ajoutez aussi `quiet` si vous voulez un démarrage silencieux.
4. Choisissez un thème avec `plymouth-set-default-theme`. L'option `-l` liste les thèmes installés et `-R theme` sélectionne un thème et reconstruit l'initramfs en une seule opération. Le choix est enregistré dans `/etc/plymouth/plymouthd.conf`, dans une section `[Daemon]` avec une ligne `Theme=`.

Le paquet Arch utilise `bgrt` par défaut ; il s'agit d'une variante de `spinner` qui conserve le logo du fabricant lorsque le firmware le fournit. Les autres thèmes comprennent `spinner`, `fade-in`, `glow`, `solar`, `script` et `tribar`. D'autres thèmes existent dans l'AUR, mais le wiki ne les certifie pas.

Deux options du même fichier sont utiles. `ShowDelay` retarde l'écran pendant un nombre de secondes donné, ce qui évite un clignotement d'une seconde sur une machine qui démarre très vite. `DeviceScale` agrandit le thème sur un écran HiDPI.

### Ce qui a été testé pour Plymouth

Le paquet Debian de Plymouth a été installé. Il a montré que les thèmes fournis (`details`, `spinner`, `text`, `tribar`) se trouvent sous `/usr/share/plymouth/themes`, dans un dossier par thème. C'est la même organisation décrite par le wiki : un thème téléchargé est donc un dossier à déposer à cet endroit. La commande `plymouth-set-default-theme` n'était pas disponible sur cette machine, donc les commandes de thème ci-dessus n'ont pas été exécutées. Aucun écran n'a pu être dessiné : il n'y avait pas d'écran. Toutes les commandes de cette section viennent de la documentation.

### Prévisualiser sans redémarrer

Le wiki donne une méthode pour voir un thème depuis une console texte : lancer le démon, afficher l'écran, attendre et quitter. Cette opération doit être faite depuis une vraie console virtuelle, en tant que root, et non depuis un émulateur de terminal dans une session bureau. Faites-la avant de reconstruire quoi que ce soit : une image défectueuse coûte au moins un redémarrage.

### En cas de panne

Plymouth peut dissimuler précisément ce dont vous avez besoin : l'invite de mot de passe. Le wiki décrit plusieurs cas. Avec l'UEFI, Plymouth utilise d'abord le pilote SimpleDRM ; sur un ordinateur portable relié à un second écran, l'invite du disque peut apparaître sur un écran que vous ne regardez pas. Le paramètre `plymouth.use-simpledrm=0` désactive ce comportement. Avec le hook `systemd`, l'invite peut ne pas être actualisée au fur et à mesure que vous tapez.

Connaissez les issues de secours avant d'en avoir besoin :

- Appuyez sur Échap pendant l'écran pour afficher les messages de démarrage.
- Ajoutez `plymouth.enable=0` à la ligne du noyau depuis le menu GRUB, avec `disablehooks=plymouth`, pour démarrer sans Plymouth pendant une session.
- Ajoutez `plymouth.debug` pour obtenir un journal dans `/var/log/plymouth-debug.log`.

La section suivante explique comment atteindre cette ligne du noyau.

## GRUB : modifier le menu que vous utilisez

Le chapitre 6 a installé GRUB et généré sa configuration. Son apparence est une autre question, traitée par la page Tips and tricks du wiki. Tout se trouve dans `/etc/default/grub`, sauf que depuis GRUB 2.12-1 vous pouvez aussi placer des fragments dans `/etc/default/grub.d/*.cfg`. Ce dossier n'existe pas par défaut et ne remplace pas `/etc/grub.d`, qui contient des scripts. Un fragment garde vos modifications hors d'un fichier que le paquet pourrait remplacer.

### Mode graphique, arrière-plan et thème

GRUB affiche du texte par défaut. Pour une image, il faut trois éléments dans cet ordre :

1. `GRUB_TERMINAL_OUTPUT="gfxterm"` pour passer au terminal graphique.
2. `GRUB_GFXMODE` avec une résolution prise en charge par l'écran, par exemple `1024x768x32`, avec une liste et `auto` comme secours. `GRUB_GFXPAYLOAD_LINUX=keep` transmet ce mode au noyau. La commande `videoinfo` de GRUB ou l'outil `hwinfo --framebuffer` liste les modes disponibles.
3. `GRUB_BACKGROUND` pour une image simple, ou `GRUB_THEME` qui pointe vers un fichier `theme.txt`. Le paquet GRUB fournit un thème `starfield` sous `/usr/share/grub/themes/`. Avec un thème, l'image d'arrière-plan est généralement ignorée.

Le piège est que GRUB charge un thème depuis un chemin qu'il peut lire **au démarrage**. Il ne peut pas lire un thème sur une partition chiffrée avant que celle-ci soit déverrouillée. Si `/boot` est chiffré, copiez le thème dans un emplacement accessible, par exemple `/boot/grub/themes/`, ou installez-le avec `grub-install --themes=`.

Après toute modification, régénérez la configuration avec `grub-mkconfig -o /boot/grub/grub.cfg`. La commande affiche une ligne telle que « Found theme: ... » ou « Found background image: ... » pour la ressource choisie : c'est la vérification la plus rapide que GRUB a trouvé votre fichier.

### Couleurs et menu caché

Sans thème, `GRUB_COLOR_NORMAL` et `GRUB_COLOR_HIGHLIGHT` définissent les couleurs du menu. Pour le délai, `GRUB_TIMEOUT` indique combien de secondes attendre, tandis que `GRUB_TIMEOUT_STYLE` décide de ce qui est affiché : `countdown` montre un minuteur et `hidden` ne montre rien. Un menu caché avec un délai nul démarre directement. Le wiki explique qu'on peut encore ouvrir le menu en maintenant Majuscule ou en appuyant sur Échap ou F4 au démarrage, mais le délai est serré : ne faites pas d'un menu caché la seule façon d'atteindre `plymouth.enable=0` sur une machine difficile à remplacer.

## Un mot de passe GRUB, et la menace qu'il ne couvre pas

La même page du wiki explique comment mettre un mot de passe sur le menu de démarrage. L'idée est simple : le menu permet à toute personne devant le clavier de modifier la ligne de commande du noyau, par exemple d'ajouter `init=/bin/bash` pour entrer sans connaître le mot de passe d'un compte.

Procédure dans l'ordre indiqué par le wiki :

1. Lancez `grub-mkpasswd-pbkdf2`. Il demande deux fois le mot de passe et affiche un hachage.
2. Dans `/etc/grub.d/40_custom`, définissez `set superusers="nom"` et ajoutez une ligne `password_pbkdf2 nom hachage` avec ce hachage.
3. Lancez `chmod o-r /etc/grub.d/40_custom`, car le fichier contient désormais un hachage que les autres ne doivent pas lire.
4. Régénérez `grub.cfg`.

Sans option supplémentaire, toutes les entrées sont verrouillées. Le wiki décrit `--unrestricted` sur une entrée de menu pour permettre son démarrage sans identifiants tout en bloquant les modifications.

### Ce qui a été testé pour le générateur

Le générateur a été lancé deux fois avec le même mot de passe. Les deux sorties avaient la forme `grub.pbkdf2.sha512.10000.<sel>.<hachage>`. Les quatre premiers champs sont fixes : le format, SHA-512 et 10 000 tours. Le sel et le hachage contenaient chacun 128 caractères hexadécimaux, et les sels commençaient respectivement par `A358CD9A743FE3FE` et `804B40E39F8DC217`. Le même mot de passe donne donc une ligne différente à chaque fois ; c'est le rôle du sel, et on ne peut pas déduire que deux machines utilisent le même mot de passe en comparant leurs lignes.

Écrire la ligne dans `40_custom` puis lancer `grub-mkconfig` n'a pas été fait, car cette machine ne possède aucun chargeur d'amorçage.

### La limite

Le wiki est clair : si `/boot` n'est pas chiffré, un attaquant qui peut démarrer une clé USB live contourne entièrement le mot de passe GRUB, puisqu'il n'utilise pas votre GRUB. Il monte simplement votre disque. Le mot de passe empêche seulement quelqu'un de modifier le menu d'une machine qu'il ne peut pas autrement ouvrir. C'est un ralentissement sur un système verrouillé, pas un verrou. La vraie protection est le chiffrement complet du disque, `/boot` compris, ou une chaîne d'amorçage signée ; c'est le sujet du chapitre 17.

## Son : trois couches là où il n'y en avait qu'une

Le son sous Linux est une pile de composants coopérants, et l'outil par défaut d'Arch est actuellement PipeWire. Connaître les couches explique la plupart des commandes et la plupart des erreurs.

- **ALSA** est la couche sonore du noyau. Elle possède le matériel ; un pilote doit exister pour votre carte (certaines cartes nécessitent un paquet de firmware, comme le chapitre 5 l'a montré pour d'autres matériels).
- **PipeWire** est un serveur utilisateur placé au-dessus d'ALSA. Il déplace l'audio, mais aussi la vidéo, entre les programmes et les périphériques avec peu de délai. Il remplace à la fois PulseAudio et JACK.
- **Un gestionnaire de sessions** décide des connexions. PipeWire n'a aucune logique de connexion : il ne décide pas qu'un flux de navigateur doit aller vers le casque plutôt que vers les haut-parleurs. Cette décision revient à **WirePlumber**, le gestionnaire recommandé (l'ancien `pipewire-media-session` est obsolète).

Considérez PipeWire comme la tuyauterie et WirePlumber comme la personne qui ouvre et ferme les vannes. Quand le son va au mauvais endroit, le défaut vient généralement des règles de WirePlumber, pas des tuyaux.

### Paquets de compatibilité

Les programmes écrits pour les anciens systèmes sonores continuent de fonctionner grâce à de petits paquets qui placent PipeWire derrière leur interface historique :

- `pipewire-alsa` fait passer les programmes qui parlent ALSA par PipeWire.
- `pipewire-pulse` fournit une interface compatible avec PulseAudio. Son installation remplace `pulseaudio`. La vérification donnée par le wiki est `pactl info`, dont la ligne « Server Name » doit indiquer « PulseAudio (on PipeWire x.y.z) ».
- `pipewire-jack` est l'équivalent pour les programmes JACK. Le méta-paquet `pipewire-audio` réunit l'ensemble habituel.

### Démarrage

PipeWire fonctionne comme des unités systemd **utilisateur**, avec activation par socket : il démarre lorsqu'un programme demande du son. Pour le démarrer à la connexion, activez les unités utilisateur `pipewire.service`, `pipewire-pulse.service` et `wireplumber.service`. Une unité utilisateur appartient à votre compte, pas au système ; ces commandes s'exécutent donc sans `sudo` et avec `systemctl --user`.

### Configuration de WirePlumber et changement de format

Cette partie comporte un piège. WirePlumber a remplacé son format Lua par des fichiers `.conf` en syntaxe SPA-JSON dans la version 0.5, et la plupart des conseils anciens utilisent encore l'ancien format. Les règles actuelles du wiki sont les suivantes :

- Les fichiers fournis sont sous `/usr/share/wireplumber/` et ne doivent jamais être modifiés.
- Vos substitutions vont sous `/etc/wireplumber/` pour tout le système ou `~/.config/wireplumber/` pour un utilisateur, dans de petits fichiers placés dans un dossier `wireplumber.conf.d/`.
- Un fichier du dossier utilisateur l'emporte sur un fichier portant le même nom dans un emplacement moins prioritaire, et les fichiers d'un même dossier sont lus dans l'ordre alphanumérique.

La machine Debian utilisée pour le test avait WirePlumber 0.4.17 et affichait directement l'ancien format : `main.lua.d`, `policy.lua.d` et `bluetooth.lua.d` sous `/usr/share/wireplumber`. C'est un exemple réel de la raison pour laquelle un tutoriel de 2022 et une page du wiki de 2026 peuvent se contredire. Comme cette machine utilisait l'ancien format, les fragments `.conf.d` de cette section n'ont pas été exécutés.

### Interroger le graphe

Pour modifier quelque chose avec une règle, il faut d'abord connaître le nom de l'objet. La méthode du wiki consiste à lancer `wpctl status` pour lister chaque objet avec son identifiant numérique, puis `wpctl inspect ID` pour voir ses propriétés, notamment `node.name`. Une règle peut alors rechercher ce nom et modifier des propriétés comme `node.description` avec `update-props`.

Le même outil réalise les tâches quotidiennes. Voici les commandes indiquées par le wiki pour les touches de volume :

- `wpctl set-volume -l 1.5 @DEFAULT_AUDIO_SINK@ 5%+` monte le volume avec un plafond à 150 %.
- `wpctl set-volume @DEFAULT_AUDIO_SINK@ 5%-` baisse le volume.
- `wpctl set-mute @DEFAULT_AUDIO_SINK@ toggle` coupe le son, et `@DEFAULT_AUDIO_SOURCE@` fait de même pour le microphone.
- `wpctl get-volume @DEFAULT_AUDIO_SINK@` affiche un nombre entre 0 et 1.

`@DEFAULT_AUDIO_SINK@` signifie « la sortie par défaut actuelle ». La commande continue donc de fonctionner quand vous branchez un autre casque. Lors du test, `wpctl status` sans serveur en marche a répondu `Could not connect to PipeWire` puis s'est arrêté. C'est un premier test utile : le client fonctionne, l'échec se situe dans la connexion au serveur, donc vérifiez d'abord les unités utilisateur plutôt que votre configuration.

Si l'état enregistré de WirePlumber est corrompu, le wiki conseille d'arrêter l'unité utilisateur, de supprimer `~/.local/state/wireplumber` puis de la redémarrer. Ce dossier contient aussi les volumes propres à chaque application : ils seront perdus.

## Pratique : habiller le démarrage et régler le son

Tout ce qui suit est prévu pour une vraie machine Arch. Rien n'a été exécuté pour ce chapitre, sauf le générateur de mot de passe. Faites-le d'abord dans une machine virtuelle, prenez un instantané et gardez une clé d'installation à portée de main.

1. **Préparez une issue de secours.** Copiez `/boot/grub/grub.cfg` et `/etc/mkinitcpio.conf` sous un nom daté dans votre dossier personnel. Trouvez la touche qui ouvre GRUB et confirmez que vous pouvez modifier une ligne du noyau et démarrer avec `plymouth.enable=0` avant d'installer quoi que ce soit.
2. **Ajoutez l'écran.** Installez `plymouth`, ajoutez le hook à la position adaptée à votre configuration, ajoutez `splash` et `quiet` à `GRUB_CMDLINE_LINUX_DEFAULT` dans un fragment `grub.d`, choisissez `spinner` avec `plymouth-set-default-theme -R spinner`, régénérez `grub.cfg` et redémarrez. Appuyez sur Échap pour voir les messages dessous.
3. **Cassez-le volontairement.** Démarrez une fois avec `plymouth.enable=0 disablehooks=plymouth` dans le menu, afin que la méthode de récupération soit une pratique connue, pas seulement une information lue.
4. **Modifiez GRUB.** Dans un autre fragment, définissez le terminal graphique, un mode fourni par `videoinfo` et le thème `starfield`. Régénérez puis recherchez la ligne « Found theme ».
5. **Hachez un mot de passe.** Lancez `grub-mkpasswd-pbkdf2` deux fois avec le même mot de passe et comparez les lignes. N'installez pas encore le mot de passe ; lisez d'abord le dernier paragraphe de la section correspondante et déterminez si `/boot` le rend utile.
6. **Parcourez le graphe sonore.** Lancez `pactl info` puis lisez le nom du serveur, lancez `wpctl status`, choisissez l'identifiant d'une sortie et lancez `wpctl inspect` dessus. Notez son `node.name`.
7. **Renommez un périphérique.** Créez un fichier dans `~/.config/wireplumber/wireplumber.conf.d/` avec une règle `monitor.alsa.rules` qui correspond à votre `node.name` et qui fixe une nouvelle `node.description`. Redémarrez l'unité utilisateur `wireplumber.service` et vérifiez avec `wpctl status`.
8. **Suivez les modifications.** Placez les deux fragments GRUB et le fichier WirePlumber dans le dépôt dotfiles du chapitre 13, avec une note sur le seul fichier qui se trouve hors de votre dossier personnel.

## Sur le terrain : ce que révèle un mot de passe de démarrage ou un serveur sonore

Pour un examen technique, ces couches constituent des traces. Un mot de passe GRUB avec `/boot` non chiffré montre que le propriétaire a réfléchi à l'accès physique mais s'est arrêté à mi-chemin ; le disque lui-même est probablement lisible depuis un système live. Un hook Plymouth placé avant le hook de chiffrement est une petite trace de configuration volontaire, et l'ordre des hooks dans `mkinitcpio.conf` est l'un des premiers fichiers à vérifier lorsqu'une machine ne déverrouille pas. Pour la défense, la leçon est celle donnée par la page GRUB : une mesure contournée en démarrant un autre système n'est pas une mesure de sécurité, et une revue honnête la décrira comme un ralentissement. Le serveur sonore illustre une autre idée : le wiki indique que PipeWire demande une autorisation à Flatpak ou à Wayland avant qu'un programme puisse enregistrer le microphone ou l'écran, au lieu de faire confiance aux groupes `audio` et `video`. L'autorisation d'enregistrement est donc quelque chose que vous pouvez demander et révoquer. Faites ces essais uniquement sur vos propres machines et sur les systèmes que vous êtes autorisé à examiner.

## À retenir : finition du démarrage et pile sonore

- Un écran de démarrage s'exécute avant le montage du système de fichiers racine, donc Plymouth doit se trouver dans l'initramfs. Installer le paquet ne suffit pas : il faut aussi le hook et une reconstruction.
- Sur un disque chiffré, `plymouth` précède `encrypt` ou `sd-encrypt` dans `HOOKS`. Un mauvais ordre peut empêcher l'affichage correct de l'invite de mot de passe. Conservez `plymouth.enable=0 disablehooks=plymouth` pour le dépannage.
- GRUB ne charge un thème que si il peut le lire au démarrage, et toute modification doit être suivie de `grub-mkconfig`. La ligne « Found theme » confirme la prise en compte.
- `grub-mkpasswd-pbkdf2` produit un hachage salé : le même mot de passe donne une ligne différente à chaque fois. Le mot de passe bloque les modifications du menu, pas un attaquant qui démarre une clé live quand `/boot` n'est pas chiffré.
- PipeWire déplace l'audio, WirePlumber décide des connexions, et `pipewire-alsa`, `pipewire-pulse` et `pipewire-jack` maintiennent la compatibilité avec les anciens programmes.
- Depuis WirePlumber 0.5, Lua a été remplacé par des fichiers `.conf` dans `wireplumber.conf.d/`. Vérifiez la version avant de copier un extrait.
- `wpctl status`, puis `wpctl inspect ID`, permet de trouver le nom auquel une règle doit correspondre.

```quiz
Vous avez installé le paquet plymouth et ajouté splash à la ligne du noyau, mais le prochain démarrage affiche encore des messages défilants. Quelle étape manque probablement ?
- [ ] Lancer grub-mkpasswd-pbkdf2 pour que GRUB fasse confiance à l'écran
- [x] Ajouter le hook plymouth à HOOKS puis régénérer l'initramfs, puisque l'écran doit exister avant le montage du système de fichiers racine
- [ ] Déplacer le thème dans /boot/grub/themes pour que GRUB puisse l'afficher
> Plymouth s'exécute dans l'espace utilisateur précoce. Le paquet installe seulement les fichiers sur le disque ; le hook et mkinitcpio -P les placent dans l'image démarrée par le noyau.
```

```quiz
Votre disque est chiffré avec le hook encrypt. Où le hook plymouth doit-il aller dans le tableau HOOKS ?
- [ ] Après encrypt, afin que le disque soit déverrouillé avant tout dessin
- [ ] N'importe où, puisque mkinitcpio trie les hooks lui-même
- [x] Avant encrypt, afin que l'invite de mot de passe soit dessinée par quelque chose déjà chargé
> Le wiki impose plymouth avant encrypt ou sd-encrypt. Après eux, l'invite peut apparaître sans écran autour ou ne pas s'afficher correctement.
```

```quiz
Vous avez lancé grub-mkpasswd-pbkdf2 deux fois avec le même mot de passe et les deux lignes sont différentes. Que montre cette différence ?
- [ ] Une des exécutions a échoué, puisqu'un hachage doit toujours être égal pour la même entrée
- [x] Un sel aléatoire est ajouté à chaque fois, donc deux mots de passe égaux produisent des lignes différentes
- [ ] L'outil compte le nombre d'exécutions et conserve ce nombre dans la ligne
> Lors du test, les quatre premiers champs étaient identiques et les sels de 128 caractères différaient : A358CD9A743FE3FE et 804B40E39F8DC217. C'est le comportement prévu.
```

```quiz
GRUB possède un mot de passe et /boot n'est pas chiffré. Un attaquant tient une clé live et utilise votre machine. Que protège le mot de passe ?
- [ ] Vos fichiers, puisque le mot de passe sert aussi de clé du disque
- [ ] Rien du tout, puisqu'on peut encore modifier librement le menu de démarrage
- [x] Seulement le menu GRUB, pas le disque, puisque l'attaquant démarre son propre système et monte votre disque
> Le mot de passe bloque les modifications apportées au menu du chargeur. Une clé live ne charge jamais votre GRUB, donc le disque reste lisible. Chiffrer le disque est le sujet du chapitre 17.
```

```flashcard
Quelle partie de la pile sonore ouvre les vannes, et quelle partie joue le rôle de tuyauterie ?
---
PipeWire est la tuyauterie : il déplace l'audio et la vidéo entre les programmes et les périphériques. WirePlumber est le gestionnaire de sessions qui décide quelle source se connecte à quel périphérique. Lorsque le son va vers la mauvaise sortie, examinez d'abord les règles de WirePlumber.
```

```flashcard
Citez deux moyens de récupérer quand une modification de Plymouth masque l'invite de mot de passe du disque.
---
Appuyez sur Échap pour voir les messages de démarrage, ou modifiez la ligne du noyau dans le menu GRUB et ajoutez plymouth.enable=0 avec disablehooks=plymouth pour démarrer une fois sans Plymouth. L'ajout de plymouth.use-simpledrm=0 empêche l'écran de s'afficher sur le mauvais moniteur.
```

```explain
Un ami affirme : « J'ai mis un mot de passe sur GRUB, donc personne ne peut utiliser mon portable sans lui. » Expliquez avec vos mots ce que protège ce mot de passe, ce qu'il ne protège pas, et ce que vous changeriez pour rendre l'affirmation vraie.
---
Le mot de passe empêche quelqu'un de modifier le menu de démarrage, par exemple d'ajouter init=/bin/bash à la ligne du noyau. Il ne protège pas le disque. Si /boot et le système de fichiers racine ne sont pas chiffrés, un attaquant peut démarrer une clé USB live, qui ne charge pas GRUB, et monter le disque pour lire tous les fichiers. Pour rendre l'affirmation vraie, chiffre le disque — /boot compris, ou avec une chaîne d'amorçage signée — afin que les fichiers soient illisibles sans la clé quel que soit le logiciel utilisé pour démarrer.
```

```resources
- title: Plymouth, ArchWiki
  url: https://wiki.archlinux.org/title/Plymouth
  source: archwiki
  kind: reference
  why: Placement du hook pour mkinitcpio, dracut et Booster, paramètres du noyau, choix du thème, ShowDelay, HiDPI, SimpleDRM sur UEFI et liste de dépannage. Lisez les notes sur le chiffrement avant toute modification de hook.
  checked: 2026-12-20
- title: GRUB/Tips and tricks, ArchWiki
  url: https://wiki.archlinux.org/title/GRUB/Tips_and_tricks
  source: archwiki
  kind: reference
  why: Mode graphique, arrière-plan, thèmes, couleurs, menu caché, fragments grub.d et protection par mot de passe avec ses limites. Certaines sections portent des bannières de précision ; vérifiez une modification avec la sortie de grub-mkconfig.
  checked: 2026-12-20
- title: PipeWire, ArchWiki
  url: https://wiki.archlinux.org/title/PipeWire
  source: archwiki
  kind: reference
  why: Installation, gestionnaire de sessions, unités utilisateur, outils graphiques et terminal, compatibilité ALSA, PulseAudio et JACK, Bluetooth et chaîne de filtres pour les effets audio.
  checked: 2026-12-20
- title: WirePlumber, ArchWiki
  url: https://wiki.archlinux.org/title/WirePlumber
  source: archwiki
  kind: reference
  why: Organisation des fichiers de configuration pour la version 0.5 et suivantes, recherche des propriétés d'un nœud avec wpctl, renommage des périphériques, priorité des nœuds, touches de volume et conseils Bluetooth. Vérifiez votre version : les anciens conseils Lua ne s'appliquent plus.
  checked: 2026-12-20
- title: wpctl(1), manuel Arch
  url: https://man.archlinux.org/man/wpctl.1
  source: manpage
  kind: reference
  why: Toutes les commandes wpctl et leurs arguments : état, inspection, volume, sourdine et périphériques par défaut, notamment les raccourcis @DEFAULT_AUDIO_SINK@.
  checked: 2026-12-20
- title: Mode setting, Wikipédia
  url: https://en.wikipedia.org/wiki/Mode_setting
  source: wikipedia
  kind: detour
  why: Facultatif. Ce que signifie choisir une résolution et un taux de rafraîchissement, et pourquoi le déplacement de cette tâche dans le noyau a permis les écrans de démarrage sans scintillement comme Plymouth.
  checked: 2026-12-20
```
