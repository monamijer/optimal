# Avant d'installer : une machine virtuelle, une image de confiance

> Objectifs : préparer un endroit sûr où vous exercer, dire ce dont une installation d'Arch a besoin, vérifier une image d'installation grâce à sa signature, et distinguer UEFI de BIOS et pourquoi cela compte.

Les prochains chapitres partitionnent et formatent un disque. Ces commandes détruisent les données du périphérique que vous leur désignez. Ce chapitre prépare un endroit où une erreur ne coûte rien, et s'assure que l'image que vous démarrez est bien celle que le projet a publiée.

## S'exercer dans une machine virtuelle

Une **machine virtuelle** (VM) est un ordinateur simulé par un programme de votre ordinateur, avec son propre disque virtuel. Installez d'abord Arch dans l'une d'elles. Formater le mauvais disque n'efface alors qu'un fichier virtuel vide, pas vos documents. L'installation à côté d'un autre système d'exploitation (double amorçage) est volontairement laissée de côté dans ce cours : le risque de perte de données est élevé, et l'ArchWiki a des pages à ce sujet que vous pourrez lire une fois que vous saurez ce que fait chaque étape. Si vous installez un jour sur une vraie machine, faites d'abord une sauvegarde et vérifiez que vous savez la restaurer.

Ce dont la machine a besoin, selon le guide d'installation :

- un processeur compatible x86_64, au moins 512 Mio de mémoire vive pour le système installé (davantage est nécessaire pour démarrer l'image d'installation live), et moins de 2 Gio de disque pour une installation de base ;
- une connexion internet fonctionnelle, car les paquets sont téléchargés depuis des serveurs distants pendant l'installation.

La disposition d'exemple du guide fixe les tailles du disque : une partition système EFI de 1 Gio, au moins 4 Gio de swap et au moins 23 à 32 Gio pour la partition racine. Additionnez-les et un **disque virtuel de 40 Gio** est confortable. La plupart des outils de VM allouent cet espace à la demande, donc le fichier sur votre ordinateur commence petit. Pour la mémoire, donnez à la VM **au moins 2 Gio** (notre suggestion ; le guide ne donne que le minimum de 512 Mio pour le système installé). N'importe quel programme de VM convient : VirtualBox, QEMU, VMware ou celui que votre ordinateur fournit déjà.

## UEFI ou BIOS

Le **firmware** (micrologiciel) est le premier programme qui s'exécute quand une machine démarre (le chapitre 9 du cours Linux en a suivi la chaîne). Sur les machines actuelles c'est **UEFI** ; les plus anciennes utilisent le **BIOS** (aussi appelé mode CSM). Le guide donne une disposition d'exemple pour chacun :

| Mode | Table de partitions | Partitions requises |
| --- | --- | --- |
| UEFI | GPT | une partition système EFI et une pour la racine `/` |
| BIOS | MBR | une pour la racine `/` (et le swap, à titre d'exemple) |

Ce cours suit **UEFI avec GPT** ; créez donc la VM avec le firmware UEFI activé (la plupart des outils ont une case à cocher). Un réglage de plus : les images d'installation d'Arch ne prennent pas en charge le **Secure Boot** (démarrage sécurisé), qui doit donc être désactivé pour que la machine démarre le support d'installation. Le guide ajoute que le Secure Boot peut être mis en place une fois l'installation terminée.

## Récupérer l'image et la vérifier

Les images officielles sont sur la page de téléchargement du projet, `archlinux.org/download`. Vous choisissez entre un fichier **ISO** et une image **netboot**, et vous téléchargez avec elle la signature PGP correspondante. L'ISO peut être copiée sur une clé USB, un disque optique, ou servie par le réseau avec PXE ; pour une VM, vous attachez le fichier comme lecteur virtuel.

**Pourquoi vérifier.** Le guide recommande de vérifier la signature avant l'utilisation, surtout quand vous téléchargez depuis un miroir HTTP, car de tels téléchargements peuvent être interceptés pour vous servir une image malveillante. Une **signature** est faite avec une clé privée ; toute personne qui a la clé publique correspondante peut vérifier que le fichier n'a pas changé depuis qu'il a été signé. Une **somme de contrôle** comme SHA-256 dit seulement si deux copies sont identiques ; elle protège d'un téléchargement abîmé, pas de quelqu'un qui remplace le fichier et sa somme de contrôle ensemble.

La commande du guide, depuis un système Arch Linux existant, est `pacman-key -v archlinux-version-x86_64.iso.sig`, lancée à côté de l'ISO. Il avertit aussi qu'une signature téléchargée depuis un miroir pourrait elle-même être manipulée : prenez-la sur `archlinux.org`, et assurez-vous que la clé publique utilisée pour la vérifier est signée par une autre clé de confiance, ou que son empreinte correspond à celle du développeur d'Arch Linux qui a signé le fichier. Sur un autre système, la page de téléchargement explique comment vérifier ; suivez-la.

## Pratique : voir une signature échouer

Répétez l'idée avec un fichier inventé et une clé jetable, sur votre propre machine. Rien ici ne touche une vraie image :

```text
$ export GNUPGHOME=$(mktemp -d)               # un trousseau de clés temporaire, supprimé avec le répertoire
$ echo "pretend iso" > toy.iso
$ gpg --batch --passphrase "" --quick-generate-key "Lab Signer <lab@example.invalid>" ed25519 sign never
$ gpg --batch --detach-sign -o toy.iso.sig toy.iso
$ gpg --verify toy.iso.sig toy.iso            # Good signature
$ echo x >> toy.iso                           # modifie un octet
$ gpg --verify toy.iso.sig toy.iso            # BAD signature
$ echo $?                                     # 1
$ sha256sum toy.iso > sums.txt
$ sha256sum -c sums.txt                       # toy.iso: OK
$ echo y >> toy.iso
$ sha256sum -c sums.txt                       # toy.iso: FAILED
```

Créez ensuite la VM décrite plus haut : UEFI activé, Secure Boot désactivé, 2 Gio de mémoire ou plus, un disque de 40 Gio, l'ISO d'Arch attachée comme lecteur virtuel. Ne la démarrez pas encore ; le prochain chapitre s'en charge.

## Sur le terrain : faites confiance à la chaîne d'approvisionnement, pas au téléchargement

Installer un logiciel à partir d'une image ou d'un paquet, c'est faire confiance à tous ceux qui se trouvent entre son auteur et vous. Les vérifications de signature réduisent cette chaîne aux personnes qui détiennent la clé. C'est l'habitude qui se cache derrière l'installation de paquets avec vérification des signatures (chapitre 7 du cours Linux), et c'est pourquoi les défenseurs épinglent des clés et des empreintes plutôt que de faire confiance à un miroir. Les hachages servent de la même façon quand il faut montrer qu'une copie est identique à un original.

Faites ceci sur votre propre machine : signez un de vos fichiers et vérifiez-le, modifiez un octet, et notez ce que les deux commandes de vérification ont affiché. Si vous utilisez déjà un système Arch ou Debian, trouvez où sont stockées les clés de signature des paquets et listez-les.

## Points clés : avant d'installer

- Exercez-vous dans une VM : les commandes de partitionnement détruisent des données, et la VM rend l'erreur gratuite.
- Une installation de base demande une machine x86_64, plus de 512 Mio de mémoire pour démarrer l'image live, moins de 2 Gio de disque et une connexion internet ; un disque virtuel de 40 Gio convient à la disposition d'exemple.
- Ce cours utilise UEFI avec GPT : une partition système EFI et une partition racine. Le BIOS utilise MBR.
- Les images d'Arch ne prennent pas en charge le Secure Boot ; désactivez-le pour démarrer l'installateur.
- Vérifiez la signature de l'image, surtout depuis un miroir HTTP ; prenez la signature sur `archlinux.org`.
- Une signature prouve que le fichier est celui que le propriétaire de la clé a signé. Une somme de contrôle ne fait que comparer des copies.

```quiz
Pourquoi le guide d'installation recommande-t-il de vérifier la signature de l'ISO ?
- [ ] Parce que l'ISO est trop volumineuse pour qu'on fasse confiance à un téléchargement
- [x] Parce que les téléchargements depuis un miroir HTTP peuvent être interceptés pour servir une image malveillante
- [ ] Parce que l'installateur refuse les images non signées
> Le guide avertit que les téléchargements HTTP sont en général exposés à l'interception, donc une vérification de signature vous protège d'une image altérée.
```

```quiz
Dans l'exercice avec le fichier jouet, que signale `gpg --verify` après que vous avez ajouté un octet à `toy.iso` ?
- [ ] Good signature, parce que la clé est la même
- [x] BAD signature, et la commande se termine avec un code de sortie non nul
- [ ] Rien, parce que seule la somme de contrôle change
> Une signature couvre le contenu exact du fichier. Toute modification fait échouer la vérification.
```

```quiz
Quel réglage doit être désactivé pour que le support d'installation d'Arch démarre ?
- [ ] UEFI
- [ ] GPT
- [x] Secure Boot
> Les images d'installation ne prennent pas en charge le Secure Boot. Il peut être mis en place après l'installation.
```

```quiz
Pourquoi est-il plus sûr de s'exercer à l'installation dans une machine virtuelle ?
- [ ] Les machines virtuelles installent plus vite
- [x] Une mauvaise commande de partitionnement ou de formatage n'abîme que le disque virtuel
- [ ] Les machines virtuelles ne peuvent pas être touchées par les erreurs
> Partitionner et formater détruisent les données du périphérique visé. Dans une VM, ce périphérique est un disque virtuel vide.
```

```flashcard
Que ce cours utilise-t-il : UEFI avec GPT ou BIOS avec MBR, et de quoi chacun a-t-il besoin ?
---
UEFI avec GPT, qui demande une partition système EFI et une partition racine. Le BIOS avec MBR ne demande qu'une partition racine (plus le swap, dans la disposition d'exemple).
```

```flashcard
En quoi une signature diffère-t-elle d'une somme de contrôle ?
---
Une signature, faite avec une clé privée, prouve que le fichier est celui que le propriétaire de la clé a signé. Une somme de contrôle montre seulement si deux copies sont identiques, donc quelqu'un qui remplace à la fois le fichier et la somme n'est pas détecté.
```

```explain
Avec vos propres mots : pourquoi vérifiez-vous la signature d'une image, et que ne peut-elle pas vous dire ?
---
La vérification contrôle que le fichier est exactement ce que le détenteur de la clé de signature a publié, donc un téléchargement altéré ou abîmé est repéré. Elle ne peut pas me dire que la clé elle-même est la bonne : si la signature vient d'un miroir détourné avec une mauvaise clé, une vérification avec cette clé réussirait. C'est pourquoi le guide dit de prendre la signature sur archlinux.org et de confirmer l'empreinte de la clé ou qu'elle est signée par une clé de confiance.
```

```resources
- title: Installation guide, ArchWiki
  url: https://wiki.archlinux.org/title/Installation_guide
  source: archwiki
  kind: reference
  why: La procédure officielle que ce cours explique : prérequis, obtention et vérification de l'image, dispositions de partitions d'exemple et note sur le Secure Boot. Lisez la section « Pre-installation » avec ce chapitre. (En anglais.)
  checked: 2026-12-14
- title: UEFI
  url: https://en.wikipedia.org/wiki/Extensible_Firmware_Interface
  source: wikipedia
  kind: reference
  why: Ce qu'est UEFI et en quoi il diffère du BIOS qu'il remplace. (En anglais.)
  checked: 2026-12-14
- title: Reproducible builds
  url: https://en.wikipedia.org/wiki/Reproducible_builds
  source: wikipedia
  kind: detour
  why: Une autre réponse à « ce binaire est-il vraiment fabriqué à partir de ces sources » : construire deux fois les mêmes sources et comparer. Les projets Arch et Debian y ont tous deux travaillé. (En anglais.)
  checked: 2026-12-14
```
