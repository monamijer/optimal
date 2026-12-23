# L'environnement live : clavier, mode de démarrage, réseau et horloge

> Objectifs : ouvrir une session dans l'image d'installation, choisir une disposition de clavier, vérifier si la machine a démarré en mode UEFI ou BIOS, obtenir une connexion réseau fonctionnelle et contrôler l'horloge.

Démarrez la machine virtuelle du chapitre 2 avec l'ISO attachée. Dans le menu de démarrage, choisissez **Arch Linux install medium** et appuyez sur Entrée. Si vous avez démarré une image netboot à la place, choisissez un miroir proche de chez vous puis **Boot Arch Linux**. L'ISO utilise systemd-boot pour l'UEFI et syslinux pour le BIOS ; appuyer sur `e` ou `Tab` dans son menu vous permet de modifier les paramètres de démarrage.

Vous arrivez connecté en `root` sur la première console virtuelle, à une invite Zsh. C'est un **environnement live** : un système complet qui tourne depuis l'image, avec les outils nécessaires pour en installer un autre. Pour ouvrir une autre console, par exemple pour lire la documentation à côté de l'installateur, utilisez `Alt` avec une flèche. `nano`, `vim` et `mcedit` sont là pour modifier des fichiers. L'image d'installation n'est pas votre système installé : rien de ce que vous configurez ici ne se reporte, sauf la liste des miroirs qu'une étape ultérieure copie.

## Disposition du clavier et police

La disposition de clavier par défaut de la console est US. Listez les dispositions avec `localectl list-keymaps` et choisissez-en une avec `loadkeys`. Pour une disposition allemande :

```text
# loadkeys de-latin1
```

Les polices de console se trouvent dans `/usr/share/kbd/consolefonts/`. Choisissez-en une avec `setfont`, en omettant le chemin et l'extension ; pour un écran haute résolution, le guide utilise `setfont ter-132b`. Si l'écran est un écran HiDPI non détecté, le paramètre de démarrage `fbcon=font:TER16x32` aide aussi.

## Quel firmware a démarré cette machine ?

Le chapitre 2 a choisi l'UEFI. Vérifiez que la machine a bien démarré ainsi, car la réponse décide des partitions que vous créerez :

```text
# cat /sys/firmware/efi/fw_platform_size
```

- `64` : mode UEFI sur un UEFI x64 de 64 bits. C'est le résultat attendu.
- `32` : mode UEFI sur un UEFI IA32 de 32 bits. Cela fonctionne, mais limite votre choix de chargeur d'amorçage à ceux qui prennent en charge le démarrage en mode mixte.
- `No such file or directory` : le système a peut-être démarré en mode BIOS (ou CSM).

Si le mode n'est pas celui que vous vouliez, corrigez-le dans les réglages du firmware de la machine (dans une VM, les réglages de la VM), puis redémarrez.

## Le réseau

L'installateur télécharge des paquets, il vous faut donc une connexion avant de continuer. Dans l'environnement live, `systemd-networkd`, `systemd-resolved`, `iwd` et `ModemManager` sont préconfigurés et activés. Ce ne sera **pas** le cas sur le système installé : vous reconfigurerez donc le réseau plus tard (chapitre 8). Les étapes :

1. Assurez-vous que votre interface est listée et activée : `ip link`. Pour le sans-fil et le haut débit mobile, vérifiez avec `rfkill` que la carte n'est pas bloquée.
2. Connectez-vous. Ethernet : branchez le câble (une VM en a généralement déjà un virtuel). Wi-Fi : authentifiez-vous avec `iwctl`. Haut débit mobile : connectez-vous avec l'outil `mmcli`.
3. Configuration : le DHCP, qui attribue l'adresse et les serveurs DNS, devrait fonctionner d'emblée sur les interfaces Ethernet, Wi-Fi et mobiles. Pour une adresse statique, le guide renvoie à la page de configuration réseau de l'ArchWiki.
4. Testez avec `ping ping.archlinux.org`.

Voici à quoi ressemble l'étape 1. Vos noms et adresses seront différents :

```text
# ip -br link
lo               UNKNOWN        00:00:00:00:00:00 <LOOPBACK,UP,LOWER_UP>
enp0s3           UP             52:54:00:12:34:56 <BROADCAST,MULTICAST,UP,LOWER_UP>
```

Si une interface apparaît mais affiche `DOWN`, elle n'est pas activée ou pas connectée. Si aucune interface n'apparaît, la machine n'a pas de pilote pour elle ou la VM n'a pas de périphérique réseau attaché.

## L'horloge

Le système live a besoin d'une heure exacte pour éviter les échecs de vérification de signature des paquets et les erreurs de certificat TLS. `systemd-timesyncd` est activé par défaut dans l'environnement live et synchronise l'heure dès qu'une connexion à internet existe. Vérifiez-le avec `timedatectl`. Une horloge fausse de plusieurs heures ou de plusieurs années est une cause fréquente d'erreurs de téléchargement et de signature déroutantes : regardez-la donc avant d'accuser le réseau.

## Pratique : cinq vérifications, dans l'ordre

Dans la VM, lancez chaque commande et notez son résultat, dans vos propres notes (le système live est temporaire) :

```text
# localectl list-keymaps | head        # choisissez votre disposition
# loadkeys YOUR-KEYMAP
# cat /sys/firmware/efi/fw_platform_size
# ip -br link
# ping -c 3 ping.archlinux.org
# timedatectl
```

Erreurs courantes : lancer `cat` sur le fichier du mode de démarrage et ignorer `No such file or directory` (vous êtes probablement en mode BIOS) ; oublier d'activer une interface Wi-Fi ; et poursuivre avec un `ping` qui échoue. Ne continuez pas tant que le ping ne fonctionne pas et que l'horloge n'est pas juste.

## Sur le terrain : premier regard sur une machine inconnue

Faire ces vérifications d'abord, c'est ainsi qu'un technicien ouvre une machine qu'il ne connaît pas : quel firmware, quelles interfaces, l'horloge est-elle juste ? La même habitude aide quand vous répondez à un incident de sécurité, car une horloge fausse gâche les chronologies de journaux et casse TLS. Un système live est aussi l'outil habituel pour secourir une machine dont le système ne démarre plus (chapitre 13).

Faites l'exercice sur la VM Arch, puis sur votre propre ordinateur : notez le mode de démarrage (sous Linux, `ls /sys/firmware/efi` n'existe qu'en mode UEFI), les noms d'interface et si l'horloge est synchronisée. Comparez les deux.

## Points clés : l'environnement live

- L'ISO démarre un système live qui vous connecte en `root` ; ce que vous y configurez ne se reporte pas sur le système installé.
- `loadkeys` choisit la disposition du clavier et `setfont` la police de la console.
- `cat /sys/firmware/efi/fw_platform_size` affiche `64` ou `32` en mode UEFI, et `No such file or directory` signifie le mode BIOS ou CSM.
- Vérifiez l'interface avec `ip link`, connectez-vous en Ethernet, avec `iwctl` pour le Wi-Fi ou `mmcli` pour le haut débit mobile, et testez avec `ping`.
- L'image live a un DHCP et un service de temps prêts ; le système installé non, tant que vous ne les avez pas mis en place.
- Une horloge fausse provoque des erreurs de signature et de TLS.

```quiz
`cat /sys/firmware/efi/fw_platform_size` affiche `No such file or directory`. Qu'est-ce que cela suggère ?
- [ ] Le système a démarré en mode UEFI avec un firmware 32 bits
- [x] Le système a peut-être démarré en mode BIOS ou CSM
- [ ] Le disque n'est pas détecté
> Le fichier existe en mode UEFI et contient 64 ou 32. Sans lui, le système a peut-être démarré en mode BIOS (CSM).
```

```quiz
Pourquoi le système live a-t-il besoin d'une horloge exacte ?
- [ ] Pour nommer les partitions
- [x] Pour éviter les échecs de vérification de signature des paquets et les erreurs de certificat TLS
- [ ] Parce que la disposition du clavier en dépend
> Le guide d'installation dit qu'une heure exacte évite les échecs de vérification de signature et les erreurs TLS. systemd-timesyncd la synchronise dès que le réseau est actif.
```

```quiz
Quel outil permet de s'authentifier sur un réseau Wi-Fi dans l'environnement live ?
- [ ] `loadkeys`
- [ ] `rfkill`
- [x] `iwctl`
> `iwctl` sert à s'authentifier sur un réseau sans fil. `rfkill` vérifie que la carte n'est pas bloquée, et `loadkeys` règle le clavier.
```

```quiz
Que reporte-t-on de l'environnement live vers le système installé ?
- [ ] Tout ce que vous avez configuré en root
- [x] Presque rien : le guide dit qu'aucune configuration n'est reportée, sauf /etc/pacman.d/mirrorlist
- [ ] Seulement la disposition du clavier
> Aucune configuration n'est reportée, hormis la liste des miroirs, c'est pourquoi le réseau et la disposition du clavier sont à refaire pour le système installé.
```

```flashcard
Que signifient les trois résultats de la vérification du mode de démarrage ?
---
64 : mode UEFI, firmware 64 bits. 32 : mode UEFI, firmware 32 bits (limite le choix du chargeur d'amorçage). No such file or directory : probablement le mode BIOS ou CSM.
```

```flashcard
Quelles sont les étapes pour se connecter à internet dans l'environnement live ?
---
Vérifier l'interface avec `ip link` (et `rfkill` pour le sans-fil), se connecter (câble, `iwctl` pour le Wi-Fi, `mmcli` pour le mobile), s'appuyer sur le DHCP ou configurer une adresse statique, puis tester avec `ping ping.archlinux.org`.
```

```explain
Avec vos propres mots : pourquoi vérifier le mode de démarrage avant de créer la moindre partition ?
---
Le mode de démarrage décide de ce dont le disque a besoin : dans l'exemple du cours, l'UEFI demande une partition système EFI et une disposition GPT, alors que le BIOS demande un autre agencement. Si je partitionnais pour un mode et démarrais dans l'autre, le système installé ne pourrait pas démarrer. Vérifier d'abord coûte une commande et évite de repartitionner plus tard.
```

```resources
- title: Installation guide, ArchWiki
  url: https://wiki.archlinux.org/title/Installation_guide
  source: archwiki
  kind: reference
  why: Les sections « Boot the live environment » et « Pre-installation » couvrent tout ce chapitre, dans le même ordre : clavier, mode de démarrage, réseau, horloge. (En anglais.)
  checked: 2026-12-14
- title: ip(8), show and manipulate routing, devices and tunnels
  url: https://man7.org/linux/man-pages/man8/ip.8.html
  source: manpage
  kind: reference
  why: Le manuel de la commande qui sert à lister et vérifier les interfaces ; le cours Linux fundamentals l'a utilisée aussi. (En anglais.)
  checked: 2026-12-15
- title: LinuxBoot
  url: https://en.wikipedia.org/wiki/LinuxBoot
  source: wikipedia
  kind: detour
  why: Ce qui se passe quand le firmware lui-même exécute un noyau Linux : un regard sur la chaîne de démarrage sous un angle que le guide d'installation ne mentionne jamais. (En anglais.)
  checked: 2026-12-14
```
