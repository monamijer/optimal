# Verrouiller le disque et la chaîne de démarrage : LUKS, Secure Boot et le TPM

> Objectifs : dire ce que le chiffrement de disque protège et ce qu'il laisse ouvert ; expliquer LUKS, les emplacements de clé (keyslots) et l'en-tête, et les utiliser sur un conteneur fichier ; brancher une racine chiffrée dans l'initramfs et sur la ligne de commande du noyau ; décrire ce que Secure Boot et un TPM ajoutent, et comment chacun peut vous enfermer dehors
>
> Instantané : écrit d'après la page dm-crypt de l'ArchWiki (dernière modification le 30 septembre 2026), dm-crypt/Encrypting an entire system (4 octobre 2026), Unified Extensible Firmware Interface/Secure Boot (25 octobre 2026) et Trusted Platform Module (6 octobre 2026), lues dans une copie enregistrée du wiki le 19 décembre 2026. Les commandes LUKS ont été exécutées sur une machine de type Debian avec cryptsetup 2.7.0, dans un fichier de 32 Mo, en root. Cette machine n'a ni prise en charge de device-mapper, ni micrologiciel EFI, ni TPM : le déverrouillage d'un vrai volume, Secure Boot et l'enrôlement du TPM n'ont donc pas été exécutés. Chaque section dit quelles parties l'ont été.

Le chapitre 16 se terminait par un avertissement : un mot de passe du chargeur de démarrage ne fait rien pour un disque que n'importe qui peut lire depuis un autre système. Ce chapitre en est la réponse. Il explique comment rendre le disque illisible sans clé, comment l'initramfs demande cette clé au démarrage, et ce que Secure Boot et un TPM ajoutent par-dessus. C'est aussi le chapitre où une petite erreur peut vous coûter toutes vos données, c'est pourquoi la section de pratique travaille sur un fichier, pas sur un disque.

## Ce que le chiffrement protège, et ce qu'il ne protège pas

Partez de la menace, pas de l'outil. Le chiffrement de disque protège les données **au repos** : un portable volé, un disque jeté, un disque que quelqu'un copie machine éteinte. Le wiki énonce l'intérêt de chiffrer le système de fichiers racine en termes simples : il peut masquer les programmes installés, les noms d'utilisateurs et les fuites habituelles comme la base de données de `locate` et `/var/log/`, et il rend beaucoup plus difficile la falsification du système.

Il ne protège pas une machine qui tourne et qui est déverrouillée, parce que la clé est en mémoire et que les fichiers sont lisibles. Il ne protège pas les fichiers d'un utilisateur contre un autre utilisateur qui détient la clé, puisque quiconque a la clé ouvre tout le disque. Et il ne protège pas, à lui seul, la partie qui doit rester lisible pour que la machine puisse démarrer. Avec les dispositions habituelles, cette partie est le chargeur de démarrage et l'image du noyau, dans `/boot`. Quelqu'un qui peut remplacer ces fichiers peut y ajouter de quoi capturer votre phrase secrète la prochaine fois que vous la tapez. C'est l'attaque de la « femme de chambre malveillante » (evil maid), et c'est la raison d'être de la seconde moitié de ce chapitre.

## dm-crypt, LUKS et l'en-tête

**dm-crypt** est la partie qui se trouve dans le noyau Linux. C'est une cible de device mapper, la couche qui présente un périphérique bloc fabriqué à partir d'un autre. Donnez-lui une partition et une clé, et il présente un second périphérique qui montre le contenu déchiffré. Vous formatez et montez ce second périphérique, et tout ce qui y est écrit atterrit chiffré sur le premier.

**LUKS**, le Linux Unified Key Setup, est le format qui stocke le matériel de clé, et `cryptsetup` est l'outil qui le gère. Un volume LUKS commence par un **en-tête** qui contient les paramètres de chiffrement et un ensemble d'**emplacements de clé** (keyslots). Chaque emplacement contient la vraie clé de chiffrement, la clé maîtresse, chiffrée sous une phrase secrète ou un fichier clé. Cette indirection est tout l'intérêt : vous pouvez ajouter, changer ou retirer une phrase secrète en réécrivant un emplacement, sans jamais rechiffrer les données. Wikipedia donne les limites : jusqu'à 8 emplacements dans LUKS1 et 32 dans LUKS2, et un conteneur créé ici avec les options par défaut était de version 2.

### Ce que le conteneur fichier a montré

Tout ce qui suit a été exécuté sur un fichier de 32 Mo créé avec `truncate`, en root, avec des fichiers clés pour que les commandes n'exigent aucune saisie. Les options `--pbkdf pbkdf2 --pbkdf-force-iterations 1000` rendaient le formatage instantané. Elles ne servent qu'au labo et ne doivent jamais être utilisées sur de vraies données, car elles rendent les phrases secrètes bon marché à deviner.

- Le fichier commençait par les octets `LUKS` suivis de `0xBA 0xBE`, et `cryptsetup isLuks` répondait oui. `luksDump` indiquait la version 2, le chiffrement `aes-xts-plain64` et un emplacement de clé.
- `luksAddKey` avec le premier fichier clé a ajouté une seconde phrase secrète, et `luksDump` a alors listé les emplacements 0 et 1.
- `luksKillSlot` a supprimé l'emplacement 0 en utilisant la seconde phrase secrète. L'ancienne phrase secrète était alors refusée avec « No key available with this passphrase », et la nouvelle acceptée. Changer un mot de passe, c'est donc « ajouter le nouveau, puis tuer l'ancien emplacement ».
- `luksHeaderBackup` a produit un fichier d'exactement 16 777 216 octets, ce qui montre qu'un en-tête LUKS2 occupe 16 Mio par défaut.
- Écraser avec des zéros les 16 premiers Mio du conteneur a fait échouer `isLuks` et rendu toutes les phrases secrètes inutiles. `luksHeaderRestore` depuis la sauvegarde a refait fonctionner la seconde phrase secrète.

Cette dernière paire est le fait le plus important du chapitre. Le point de défaillance unique n'est pas les phrases secrètes, c'est l'**en-tête**. S'il est endommagé, un disque plein de données intactes est illisible pour toujours, et si vous en avez une sauvegarde, un attaquant qui obtient la sauvegarde et une ancienne phrase secrète peut aussi avoir ce qu'il lui faut. Gardez une sauvegarde de l'en-tête, sur un autre support, et protégez-la comme une clé.

### Un coût que l'on peut lire dans l'en-tête

Un nouveau conteneur LUKS2 sur cette machine utilisait la fonction de dérivation de clé `argon2id` avec un coût mémoire de 1 048 576 Kio, soit 1 Gio, et un coût en temps de 4 avec 2 fils. Le coût en temps est choisi par un test de performance et varie selon la machine. Le chiffre de la mémoire correspond à un avertissement du wiki : Argon2 est volontairement gourmand en mémoire, avec 1 Gio par défaut par volume mappé, donc une machine avec peu de RAM, ou plusieurs volumes LUKS2 qui se déverrouillent en parallèle, peut échouer au démarrage. L'option `--pbkdf-memory` fixe une valeur plus basse, et formater un conteneur de test avec `--pbkdf-memory 65536` a stocké `Memory: 65536`. Le coût mémoire est aussi ce qui ralentit les tentatives d'un attaquant : ne le baissez que si vous y êtes obligé.

La même liste d'avertissements dit de ne jamais lancer `fsck` directement sur un volume chiffré, car cela peut détruire le moyen de récupérer la clé. Lancez-le sur le périphérique ouvert, sous `/dev/mapper`.

L'ouverture du conteneur (`cryptsetup open`) a échoué sur cette machine avec « Cannot initialize device-mapper. Is dm_mod kernel module loaded? ». Le côté noyau de l'image demande un vrai noyau, ce que les commandes sur fichier ci-dessus ne demandent pas.

## Dispositions : où se place la couche chiffrée

La longue page du wiki sur le chiffrement d'un système entier est un menu de dispositions. L'idée est la même dans chacune, et les différences portent sur l'endroit où LUKS est empilé par rapport aux partitions et aux volumes.

- **LUKS sur une partition.** Le cas le plus simple : un `/boot` (ou une partition système EFI) non chiffré et une partition LUKS contenant le système de fichiers racine. Le wiki montre `cryptsetup -v luksFormat` sur la partition racine, `cryptsetup open` pour la déverrouiller en `/dev/mapper/root`, un système de fichiers créé sur ce périphérique mappé, et un essai où vous la fermez et la rouvrez avant d'installer quoi que ce soit.
- **LVM sur LUKS.** Une partition LUKS contient un groupe de volumes, et les volumes logiques pour la racine, le swap et le home vivent à l'intérieur : une seule phrase secrète les déverrouille tous.
- **LUKS sur LVM.** L'inverse : les volumes logiques existent d'abord et sont chiffrés séparément, donc un mélange de volumes chiffrés et non chiffrés est possible, et les volumes peuvent s'étendre sur plusieurs disques. L'exemple du wiki utilise un fichier clé pour `/home` et un volume chiffré temporaire pour le swap, qui repart de zéro à chaque démarrage.
- **LUKS sur RAID logiciel** et **dm-crypt simple (plain)**. Le premier chiffre au-dessus d'une grappe RAID. Le mode plain n'utilise pas d'en-tête, donc le disque ressemble à des données aléatoires, ce que le wiki relie au chiffrement à déni plausible. Il n'a ni emplacements de clé, ni plusieurs phrases secrètes, ni sauvegarde d'en-tête, demande plus de réglages manuels pour atteindre la même solidité, et le wiki dit que LUKS est le meilleur choix, sauf si vous avez besoin de cette propriété d'absence d'en-tête.
- **`/boot` chiffré avec GRUB.** GRUB peut démarrer depuis un `/boot` chiffré par LUKS, de sorte que seule la partition système EFI (et une partition BIOS boot, si elle est utilisée) reste en clair. C'est une réponse au problème du `/boot` lisible évoqué au chapitre 16.

Si vous voulez garder un disque raisonnablement simple, LUKS sur une partition ou LVM sur LUKS couvre la plupart des besoins. Quel que soit votre choix, le wiki vous demande de penser au swap, puisque tout ce qui y est déchargé est en clair sinon, et au TRIM des SSD, qui a des conséquences de sécurité qu'il décrit.

## Le brancher dans le démarrage

Le noyau ne peut pas déverrouiller seul le système de fichiers racine. Quelque chose doit vous demander la phrase secrète avant que la racine soit montée, et ce quelque chose est l'initramfs du chapitre 6. La règle du wiki a deux formes, selon le type d'initramfs que vous avez construit :

- Avec l'initramfs par défaut **basé sur systemd**, ajoutez `keyboard` et `sd-encrypt` au tableau `HOOKS`, plus `sd-vconsole` pour une disposition de clavier non américaine. La ligne d'exemple est `HOOKS=(base systemd autodetect microcode modconf kms keyboard sd-vconsole block sd-encrypt filesystems fsck)`.
- Avec l'ancien initramfs **basé sur busybox**, ajoutez `keyboard` et `encrypt`, et `keymap` et `consolefont` si nécessaire. L'exemple utilise `udev` là où l'autre a `systemd`.

Régénérez ensuite l'image avec `mkinitcpio -P`. L'ordre compte. Dans les lignes d'exemple du wiki, `keyboard` vient avant le hook de chiffrement, pour que le clavier fonctionne quand l'invite apparaît, et le chapitre 16 a donné la règle pour `plymouth` : avant le hook de chiffrement, pour que l'invite ait un écran où s'afficher.

Le chargeur de démarrage indique ensuite à l'initramfs quel périphérique déverrouiller. Avec `sd-encrypt`, les paramètres du noyau sont `rd.luks.name=device-UUID=root root=/dev/mapper/root`. Avec le hook `encrypt`, ils sont `cryptdevice=UUID=device-UUID:root root=/dev/mapper/root`. L'UUID est celui du superbloc LUKS, que `cryptsetup luksUUID` affiche et que `luksDump` montre. Dans le test, c'était un UUID standard de 36 caractères. Le wiki mentionne aussi deux raccourcis : un type de partition GPT qui permet à systemd de trouver lui-même la racine, et une entrée `crypttab` avec `x-initrd.attach` dans le cas de systemd.

Rien de tout cela n'a été exécuté, car il faut un vrai démarrage. C'est la partie du chapitre où une faute de frappe donne une machine qui s'arrête sur une invite de déverrouillage qu'elle ne peut pas satisfaire : testez d'abord dans une machine virtuelle, avec un instantané.

## Secure Boot : vérifier ce qui s'exécute avant le noyau

Le chiffrement du disque entier laisse la chaîne de démarrage exposée : le micrologiciel charge un chargeur de démarrage, le chargeur charge un noyau et un initramfs, et, dans la disposition habituelle, ces fichiers ne sont pas chiffrés. **Secure Boot** est une fonction UEFI qui ferme cette brèche de l'autre côté. Le micrologiciel garde des listes de clés et de condensats, et il n'exécute un programme EFI que si sa signature figure dans la liste autorisée. Avec un chargeur signé et un noyau signé, vous avez une chaîne en laquelle vous pouvez avoir confiance, ce qui, selon les mots du wiki, « aide à améliorer la confiance » que les composants de démarrage n'ont pas été falsifiés.

### Les quatre ensembles de clés

Le wiki nomme les pièces que vous rencontrerez :

- **PK**, la Platform Key (clé de plateforme), la clé de plus haut niveau. Une seule est autorisée.
- **KEK**, les Key Exchange Keys (clés d'échange), qui signent les mises à jour des deux bases de données.
- **db**, la base de signatures : les clés et condensats des programmes autorisés à s'exécuter.
- **dbx**, la base interdite : ce qui ne doit pas s'exécuter.

Il vous faut au moins PK, KEK et db. Une fois que le micrologiciel est en « User Mode », les modifications doivent être signées par une clé de niveau supérieur. L'état précédent est le **Setup Mode**, qui signifie que la clé de plateforme a été effacée, et c'est le seul état dans lequel vous pouvez enrôler vos propres clés.

### Regarder l'état

Sur une machine démarrée en UEFI, `bootctl` affiche une ligne `Secure Boot:` dont le wiki liste les valeurs : `enabled (user)` quand il est appliqué, `disabled (setup)` en Setup Mode, `disabled (disabled)` quand il est désactivé et `disabled (unsupported)` quand le micrologiciel ne le gère pas. Une deuxième façon est de lire la variable EFI `SecureBoot` avec `od` ; un `1` final signifie activé. Une troisième est `journalctl -kg 'secure boot'` pour la vue du noyau lui-même, puisqu'un chargeur faible peut laisser le noyau dans l'ignorance.

Sur la machine de test, `/sys/firmware/efi` n'existe pas : elle n'a donc pas démarré via EFI, et aucune de ces vérifications n'a pu être exécutée. Sur un vrai ordinateur, l'absence de `/sys/firmware/efi` est un signe rapide que vous avez démarré en mode BIOS hérité (legacy), où Secure Boot ne s'applique pas.

### La mise en place

Deux voies apparaissent sur le wiki. La voie assistée avec `sbctl` consiste à mettre le micrologiciel en Setup Mode, lancer `sbctl create-keys`, enrôler avec `sbctl enroll-keys -m -f` (la commande du wiki conserve aussi les clés de Microsoft et du fabricant, pour des raisons vues plus bas), lancer `sbctl verify` pour voir ce qui n'est pas signé, signer le noyau et le chargeur de démarrage avec `sbctl sign -s`, et redémarrer avec Secure Boot activé. Un hook pacman re-signe ensuite les fichiers quand le noyau, systemd ou le chargeur sont mis à jour. L'autre est un processus manuel avec vos propres clés. La configuration « idéale » du wiki va plus loin : vos propres clés seulement, et une image de noyau unifiée (unified kernel image) signée que le micrologiciel charge directement, de sorte que l'initramfs et le noyau sont dans un seul fichier signé, et non en vrac sur une partition.

Deux avertissements de cette page méritent d'être lus deux fois :

- **Remplacer les clés du fabricant peut rendre un appareil inutilisable (brick).** Certains matériels exécutent leur propre micrologiciel au démarrage, comme les cartes graphiques et les contrôleurs de disques, et il est souvent signé avec un certificat de Microsoft ou du fabricant. Si vous retirez ces clés, le micrologiciel refuse de les exécuter, et sur certains portables vous pouvez même ne plus atteindre l'écran de configuration pour annuler. Le wiki montre comment vérifier d'abord vos périphériques pour de telles ROM.
- **Sauvegardez les variables existantes** avant de les modifier, avec `efi-readvar` de `efitools`, pour avoir quelque chose à restaurer.

Enfin, le wiki dit que la seule façon d'empêcher quelqu'un qui a un accès physique de désactiver Secure Boot est un mot de passe sur les réglages du micrologiciel. Cela replace la leçon du chapitre 16 ailleurs : un contrôle n'est aussi fort que l'étape la plus faible qui peut le désactiver.

Aucune des étapes de Secure Boot n'a été exécutée, puisque la machine n'a pas d'EFI et que ces actions modifient des variables du micrologiciel.

## Le TPM : une clé qui n'est libérée que si la machine a l'air normale

Un **Trusted Platform Module** est une petite puce sécurisée. Elle peut stocker des clés et ne les libérer que si certaines mesures du démarrage correspondent. Ces mesures sont conservées dans des registres appelés PCR, et le PCR 7 enregistre l'état de Secure Boot et les certificats utilisés. Le wiki note que la plupart des ordinateurs modernes ont un TPM 2.0 et que la page ne couvre que cette version ; le TPM 1.2 est une pile distincte, plus ancienne.

Combiné avec LUKS, l'idée est de déverrouiller le disque au démarrage sans taper de phrase secrète, mais seulement quand la machine démarre comme vous l'avez configurée. Le scénario du wiki ne laisse non chiffrée que la partition système EFI, avec dessus une image de noyau unifiée signée. Une fois que Secure Boot fonctionne, `systemd-cryptenroll` crée une clé de récupération, efface la phrase secrète vide et lie un nouvel emplacement de clé au TPM et au PCR 7. Une option `--tpm2-with-pin=yes` ajoute un code PIN.

Les avertissements portent encore la leçon :

- Ne liez au PCR 7 que lorsque Secure Boot est actif et en User Mode, sinon un périphérique de démarrage non autorisé pourrait déverrouiller le volume.
- L'état du PCR 7 change si les certificats du micrologiciel changent, par exemple après une mise à jour `fwupd` ou en renouvelant vos propres clés Secure Boot. Cela peut vous enfermer dehors. C'est exactement pourquoi la clé de récupération vient en premier.

Vérifiez la présence d'un TPM avec `journalctl -k --grep=tpm`, les fichiers sous `/sys/class/tpm/tpm0/`, ou `systemd-analyze has-tpm2`. La machine de test n'avait pas de `/sys/class/tpm`, et `systemd-cryptenroll --tpm2-device=list` a répondu « TPM2 support is not installed » : l'enrôlement n'a donc pas pu être essayé. Le wiki marque lui-même sa page TPM comme nécessitant d'être complétée sur le scellement par PCR avec LUKS : traitez cette partie comme un plan, et lisez la documentation systemd liée pour les détails.

## Pratique : un conteneur, un en-tête perdu et une récupération

Faites la première partie partout où vous avez root et `cryptsetup`, dans un répertoire que vous pouvez jeter. Faites la seconde partie uniquement dans une machine virtuelle.

1. **Créer un conteneur.** Créez un fichier de 32 Mo avec `truncate -s 32M disk.img` et deux petits fichiers texte avec des phrases secrètes différentes. Lancez `cryptsetup luksFormat --batch-mode --type luks2 --pbkdf pbkdf2 --pbkdf-force-iterations 1000 --key-file pass1 disk.img`. Lancez `cryptsetup luksDump disk.img` et repérez la version, le chiffrement et la liste des emplacements de clé.
2. **Tester une phrase secrète sans ouvrir.** `cryptsetup open --test-passphrase --key-file pass1 disk.img` réussit silencieusement avec la bonne clé, et avec une mauvaise il signale qu'aucune clé n'est disponible.
3. **Faire tourner une phrase secrète.** Ajoutez la seconde avec `luksAddKey`, tuez l'emplacement 0 avec `luksKillSlot`, et confirmez que seule la nouvelle phrase secrète fonctionne.
4. **Sauvegarder, détruire, restaurer.** Lancez `luksHeaderBackup`, écrasez les 16 premiers Mio du fichier avec des zéros en utilisant `dd conv=notrunc`, regardez `isLuks` échouer, et rétablissez-le avec `luksHeaderRestore`. Notez ce que vaut un fichier de sauvegarde pour quelqu'un qui le vole.
5. **Lire le coût.** Formatez un second conteneur avec les réglages par défaut, et lisez la ligne `Memory:` dans le dump. Comparez avec un conteneur créé avec `--pbkdf-memory 65536`.
6. **Machine virtuelle : racine chiffrée.** Suivez le scénario « LUKS sur une partition » du wiki dans une VM : `luksFormat`, `open`, `mkfs`, montage, la ligne de hooks pour votre type d'initramfs et les paramètres du noyau correspondants. Avant de finir, fermez et rouvrez le volume, comme le suggère le wiki, et prenez un instantané de la machine.
7. **Machine virtuelle : état de Secure Boot.** Dans une VM UEFI, lancez `bootctl` et lisez la ligne `Secure Boot:`. N'enrôlez pas encore de clés ; lisez la section sur le Setup Mode et décidez laquelle des deux voies convient à votre projet.
8. **Le consigner.** Ajoutez votre ligne de hooks, les paramètres du noyau et une note sur l'endroit où se trouve la sauvegarde de l'en-tête au dépôt de dotfiles du chapitre 13, sans le fichier de sauvegarde lui-même.

## Sur le terrain : le disque verrouillé des deux côtés

Pour un défenseur, l'ordre du travail est clair. Chiffrez le disque, car le coût d'un portable volé passe de « toutes nos données » à « un portable ». Fermez ensuite la chaîne de démarrage, car un `/boot` lisible est une porte ouverte pour la femme de chambre malveillante. Protégez ensuite le micrologiciel par un mot de passe, sinon Secure Boot peut être désactivé en une minute. Chaque couche suppose la précédente, et une revue qui s'arrête après la première est incomplète. Pour la récupération, la discipline est ennuyeuse et décisive : une sauvegarde de l'en-tête, une clé de récupération et une procédure testée, car le mode de défaillance n'est pas « quelqu'un est entré par effraction », mais « nous nous sommes enfermés dehors ». Pour un examinateur, les mêmes faits changent le plan. Un disque chiffré éteint est, sans clé, un bloc de bruit : ce qui compte est donc ce qui a été saisi et dans quel état. Une machine encore en marche peut contenir la clé en mémoire, une sauvegarde d'en-tête peut se trouver sur un autre appareil, et un volume lié à un TPM ne s'ouvrira pas sur un autre matériel. Que tout cela soit permis dépend de la loi et de l'autorité sous laquelle vous agissez. Entraînez-vous sur vos propres machines et sur des systèmes que vous avez le droit d'examiner.

## Points clés : chiffrement de disque, Secure Boot et TPM

- Le chiffrement de disque protège les données au repos. Il ne protège pas une machine en marche et déverrouillée, ni un `/boot` non chiffré contre un remplacement.
- dm-crypt est la partie noyau, LUKS est le format et `cryptsetup` est l'outil. L'en-tête contient les emplacements de clé, chacun étant une copie chiffrée de la clé maîtresse.
- Changer une phrase secrète réécrit un emplacement. Détruire l'en-tête rend les données irrécupérables, et une sauvegarde de l'en-tête mérite d'être gardée comme une clé.
- LUKS2 utilise par défaut Argon2id avec 1 Gio de mémoire par volume dans le test : les petites machines et les nombreux volumes peuvent donc échouer au démarrage. Ne lancez jamais `fsck` sur le périphérique verrouillé.
- L'initramfs déverrouille la racine : `sd-encrypt` avec `rd.luks.name=` pour une image systemd, `encrypt` avec `cryptdevice=` pour une image busybox, avec `keyboard` et `plymouth` avant.
- Secure Boot n'autorise que les programmes de démarrage signés. `bootctl` montre son état, le Setup Mode permet d'enrôler des clés, et remplacer les clés du fabricant peut rendre un appareil inutilisable.
- Un TPM peut ne libérer une clé de disque que pour un démarrage attendu. Liez avec précaution, gardez une clé de récupération, et souvenez-vous que des certificats de micrologiciel modifiés peuvent vous enfermer dehors.

```quiz
Dans le test du conteneur fichier, vous avez tué l'emplacement de clé 0 après avoir ajouté une seconde phrase secrète. Qu'est-il arrivé à la première phrase secrète ?
- [ ] Elle fonctionnait encore, parce que la clé maîtresse était inchangée
- [x] Elle a été refusée avec « No key available with this passphrase », tandis que la seconde fonctionnait
- [ ] Les données ont dû être rechiffrées avant que le changement prenne effet
> Chaque emplacement de clé contient la clé maîtresse chiffrée sous une phrase secrète. Retirer l'emplacement retire cette phrase secrète, et rien d'autre n'a besoin d'être réécrit.
```

```quiz
Vous avez rempli de zéros les 16 premiers Mio d'un conteneur LUKS2, les données situées après étant intactes. Quelle est la situation si vous n'avez aucune sauvegarde de l'en-tête ?
- [ ] Les données sont intactes, car le système de fichiers est toujours en place après l'en-tête
- [ ] Vous pouvez les récupérer en devinant le chiffrement, qui est toujours aes-xts-plain64
- [x] Les données sont irrécupérables, parce que les emplacements de clé contenant la clé maîtresse chiffrée se trouvaient dans l'en-tête
> isLuks a échoué et toutes les phrases secrètes sont devenues inutiles. Seul luksHeaderRestore depuis le fichier de sauvegarde a ramené le conteneur.
```

```quiz
Vous utilisez l'initramfs par défaut basé sur systemd pour une racine chiffrée. Quels hooks et paramètres du noyau correspondent ?
- [ ] Le hook encrypt et cryptdevice=UUID=device-UUID:root
- [x] Le hook sd-encrypt, keyboard avant lui, et rd.luks.name=device-UUID=root
- [ ] Le hook sd-encrypt avec le paramètre cryptdevice=
> Le wiki associe sd-encrypt à rd.luks.name et encrypt à cryptdevice. Les mélanger laisse l'initramfs sans l'information dont il a besoin.
```

```quiz
Vous liez une clé LUKS au TPM sur le PCR 7, puis vous renouvelez vos clés Secure Boot. Quel est le risque ?
- [ ] Aucun, car le TPM stocke la clé du volume indépendamment du micrologiciel
- [ ] La clé devient plus faible, car le PCR 7 ne sert qu'aux nombres aléatoires
- [x] Le PCR 7 change avec les certificats, donc le TPM peut refuser de déverrouiller et vous avez besoin de la clé de récupération
> Le wiki avertit que le PCR 7 peut changer quand les certificats du micrologiciel changent, c'est pourquoi une clé de récupération est créée avant d'effacer la phrase secrète.
```

```flashcard
Pourquoi l'en-tête LUKS est-il plus important que n'importe quelle phrase secrète prise isolément ?
---
L'en-tête contient les emplacements de clé, chacun renfermant la clé maîtresse chiffrée sous une phrase secrète. On peut ajouter ou retirer des phrases secrètes à volonté, mais si l'en-tête est détruit, aucune phrase secrète ne peut récupérer les données. Gardez une sauvegarde de l'en-tête sur un support séparé et protégez-la comme une clé.
```

```flashcard
Nommez les quatre ensembles de clés de Secure Boot et le rôle de chacun.
---
PK est l'unique clé de plateforme de plus haut niveau. Les KEK signent les mises à jour des bases de données. db liste les clés et condensats autorisés à s'exécuter. dbx liste ceux qui sont interdits. Enrôler vos propres clés demande le Setup Mode, c'est-à-dire que la PK a été effacée.
```

```explain
Votre ami a chiffré la partition racine avec LUKS mais a laissé /boot non chiffré et Secure Boot désactivé. Il dit que le portable est désormais à l'abri de quiconque le volerait et le falsifierait. Expliquez ce qui est couvert et ce qui ne l'est pas, et ce que vous ajouteriez.
---
Le chiffrement protège les données au repos : un voleur qui prend le portable et lit le disque obtient du bruit sans la clé. Il ne protège pas la chaîne de démarrage. Le /boot non chiffré contient le noyau et l'initramfs : quelqu'un qui a brièvement un accès physique peut les remplacer par une version qui enregistre la phrase secrète quand le propriétaire la tape, c'est l'attaque de la femme de chambre malveillante. Ajouter Secure Boot avec vos propres clés et une image de noyau signée fait que le micrologiciel refuse les fichiers remplacés, et un mot de passe sur les réglages du micrologiciel empêche de le désactiver. Un /boot chiffré avec GRUB est une autre voie. Il faudrait aussi ajouter une clé de récupération et une sauvegarde de l'en-tête, pour que la configuration plus solide ne puisse pas enfermer le propriétaire dehors.
```

```resources
- title: dm-crypt, ArchWiki
  url: https://wiki.archlinux.org/title/Dm-crypt
  source: archwiki
  kind: reference
  why: La page d'entrée de la famille dm-crypt : préparation du disque, chiffrement avec cryptsetup, configuration du système, swap, cas particuliers et scénarios d'exemple, chacun sur sa page. Commencez ici, puis suivez le lien qui correspond à votre projet. (En anglais.)
  checked: 2026-12-20
- title: dm-crypt/Encrypting an entire system, ArchWiki
  url: https://wiki.archlinux.org/title/Dm-crypt/Encrypting_an_entire_system
  source: archwiki
  kind: tutorial
  why: Dispositions complètes : LUKS sur une partition avec TPM2 et Secure Boot, LVM sur LUKS, LUKS sur LVM, RAID, dm-crypt simple et partition de démarrage GRUB chiffrée, avec hooks et paramètres du noyau. Long : choisissez un scénario et suivez-le dans une VM. (En anglais.)
  checked: 2026-12-20
- title: Unified Extensible Firmware Interface/Secure Boot, ArchWiki
  url: https://wiki.archlinux.org/title/Unified_Extensible_Firmware_Interface/Secure_Boot
  source: archwiki
  kind: reference
  why: Vérifier l'état, le Setup Mode, les installations assistées avec sbctl et systemd, le processus manuel, les chargeurs signés, le double démarrage et la protection du micrologiciel. Lisez l'avertissement sur le brick et sauvegardez vos variables avant de rien changer. (En anglais.)
  checked: 2026-12-20
- title: Trusted Platform Module, ArchWiki
  url: https://wiki.archlinux.org/title/Trusted_Platform_Module
  source: archwiki
  kind: reference
  why: Vérifier la prise en charge du TPM 2.0, les outils pour lui parler et les notes sur le déverrouillage LUKS. La page est marquée comme à compléter sur le scellement par PCR : associez-la à la documentation systemd pour les détails. (En anglais.)
  checked: 2026-12-20
- title: cryptsetup(8), Arch manual pages
  url: https://man.archlinux.org/man/cryptsetup.8
  source: manpage
  kind: reference
  why: Chaque action et option de cryptsetup : luksFormat, open, luksAddKey, luksKillSlot, luksHeaderBackup et les réglages de dérivation de clé. C'est la page à lire avant une commande qui peut effacer un en-tête. (En anglais.)
  checked: 2026-12-20
- title: Linux Unified Key Setup, Wikipedia
  url: https://en.wikipedia.org/wiki/Linux_Unified_Key_Setup
  source: wikipedia
  kind: detour
  why: Facultatif. L'origine de LUKS, pourquoi un en-tête avec emplacements de clé permet de changer de phrase secrète sans rechiffrer, et en quoi LUKS1 et LUKS2 diffèrent. Il donne l'histoire derrière le format de fichier exploré dans le chapitre. (En anglais.)
  checked: 2026-11-16
```
