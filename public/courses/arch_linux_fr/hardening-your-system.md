# Fermer les portes : un pare-feu, des clés SSH, sudo et les journaux

> Objectifs : appliquer le moindre privilège et la défense en profondeur à une installation Arch toute neuve ; écrire et tester un jeu de règles nftables à rejet par défaut sans vous enfermer dehors ; limiter SSH aux clés et vérifier les réglages effectifs ; utiliser sudo avec des fichiers drop-in validés ; lire le journal après coup
>
> Instantané : écrit d'après la page Security de l'ArchWiki (dernière modification le 25 octobre 2026), nftables (6 septembre 2026), Uncomplicated Firewall (8 septembre 2026), OpenSSH (27 octobre 2026), sudo (22 mai 2026) et systemd/Journal (9 juillet 2026), lues dans une copie enregistrée du wiki le 19 décembre 2026. Les parties pare-feu, SSH et sudo ont été testées sur une machine de type Debian (nftables 1.0.9, OpenSSH 9.6p1, sudo 1.9.15p5) dans des espaces de noms et des répertoires jetables. Cette machine n'a ni journal en fonctionnement, ni paquets Arch, ni UFW : les sections sur le journal et UFW, ainsi que tous les chemins propres à Arch, ont donc été lus, pas exécutés. Chaque section dit ce qui relève de l'un ou de l'autre.

Le chapitre 17 a protégé le disque et la chaîne de démarrage. Une machine en marche est un autre problème : elle écoute sur le réseau, elle a des comptes, et elle sera attaquée de l'intérieur le jour où quelqu'un lancera le mauvais programme. Ce chapitre est la première passe de durcissement d'une nouvelle installation. Il ne prétend pas produire un système sûr, car la liste de concepts du wiki lui-même commence par l'inverse : on peut rendre un système inutilisable en le serrant trop, et on ne peut pas le rendre parfaitement sûr sans l'éteindre et le couler dans du béton.

## Trois idées à retenir

Le wiki ouvre sa page Security par une courte liste qui vaut d'être lue en entier. Trois de ses éléments organisent le reste de ce chapitre.

1. **Moindre privilège.** Chaque partie d'un système ne devrait pouvoir atteindre que ce dont elle a strictement besoin. Un service qui ne parle qu'à la machine locale ne devrait pas écouter sur toutes les adresses. Un utilisateur qui a besoin d'une commande en root ne devrait pas obtenir un shell root.
2. **Défense en profondeur.** Utilisez des couches indépendantes, de sorte que lorsque l'une est franchie, une autre arrête encore l'attaque. Un pare-feu, un SSH par clés seulement et un compte root restreint échouent chacun de façon différente.
3. **Se préparer à l'échec.** Décidez avant l'incident ce que vous ferez après. Pour ce chapitre, cela signifie des journaux que l'on peut lire après coup, et un moyen de revenir dans la machine quand votre propre règle vous enferme dehors.

Le wiki ajoute une phrase facile à tourner en dérision et difficile à réfuter : la plus grande menace est, et sera toujours, l'utilisateur. Chaque exemple ci-dessous montre aussi une façon de se faire mal, et les tests sont choisis pour la montrer.

## Qui peut parler à cette machine : un pare-feu

Le noyau Arch standard contient Netfilter, et le wiki note que ses interfaces, nftables et l'ancien iptables, ne sont pas activées par défaut. Une installation neuve accepte donc n'importe quel paquet qui atteint un service à l'écoute. Le wiki dit qu'il est fortement recommandé de mettre en place une forme de pare-feu.

La première bonne habitude est de regarder avant de filtrer. Le wiki liste les sockets à l'écoute avec `ss -lpntu`, qui affiche les processus à l'écoute avec les ports TCP et UDP en numérique. Il ajoute un principe qu'aucun pare-feu ne remplace : liez un service à un socket Unix ou à une adresse de bouclage (loopback) quand il ne sert que la machine locale, pas à `0.0.0.0`. Un port peut compter comme « ouvert » du point de vue du pare-feu même quand rien n'écoute dessus, et un service lié à localhost peut tout de même être atteint par certaines attaques, c'est pourquoi la liaison compte autant que la règle.

### nftables en un écran

nftables organise les règles en **tables**, qui contiennent des **chaînes**, qui contiennent des **règles**. Une chaîne attachée à un point d'accroche (hook), comme `input`, voit les paquets de cette étape, et sa **politique** est ce qui arrive à un paquet qu'aucune règle n'a retenu. La forme habituelle pour un poste de travail est une chaîne dont la politique est `drop`, avec quelques exceptions explicites. Voici le fichier utilisé pour les tests, écrit dans le même style que les exemples du wiki :
En le lisant depuis le haut : `inet` signifie qu'une seule table sert IPv4 et IPv6. Les paquets dont l'état de connexion est cassé sont rejetés. Les paquets qui appartiennent à une connexion que la machine a déjà acceptée, ou le trafic associé comme une erreur ICMP, sont acceptés. Le bouclage est accepté. Le port 22 est accepté. L'ICMP est accepté. Un `counter` final, sans verdict, compte ce qui est arrivé au bout, et qui va donc être rejeté par la politique. Le routage est désactivé, puisque ce n'est pas un routeur.

### Ce que le test dans un espace de noms a montré

Rien ici n'a touché la pile réseau réelle de la machine de test. Deux espaces de noms réseau ont été reliés par un câble virtuel : l'un exécutait le pare-feu et un petit serveur sur les ports 22 et 8080, l'autre jouait le client.

- `nft -c -f file` a vérifié la syntaxe sans rien changer : code de sortie 0 pour le bon fichier. Une faute de frappe volontaire (`dprot` pour `dport`) a été signalée avec la ligne et la colonne, `Error: syntax error, unexpected string`, et un accent circonflexe sous le mot.
- Avec le jeu de règles chargé, le client a atteint le port 22 et a **expiré (timeout)** sur le port 8080. Le dernier `counter` indiquait `packets 2 bytes 120`, ce qui correspond à deux paquets SYN de 60 octets, la première tentative du client et sa nouvelle tentative, comptés juste avant que la politique les rejette. Un délai d'attente expiré, et non un refus, est l'allure d'un port rejeté vu de l'extérieur, et c'est un bon moyen de distinguer un pare-feu d'un port fermé.
- Après `nft flush ruleset`, les deux ports se sont connectés.
- Charger un fichier qui commence par `flush ruleset` puis contient une faute de frappe n'a rien changé : les anciennes règles étaient toujours là ensuite (deux lignes `policy drop` restaient). Cela correspond à la section du wiki sur le rechargement atomique : le fichier est appliqué en entier ou pas du tout.
- Supprimer seulement la ligne `established, related` a produit d'abord un résultat inattendu. Un client pouvait toujours se connecter **vers** le port 22, car la règle explicite du port accepte tous les paquets à destination de ce port, y compris les réponses du client. Ce qui échouait était l'autre sens : quand la machine protégée ouvrait une connexion **sortante** vers un serveur, les paquets de réponse revenaient, ne correspondaient à aucune règle, et la connexion expirait. Avec la ligne rétablie, la connexion sortante fonctionnait.

Ce dernier résultat vaut d'être retenu. Une règle d'état manquante ne casse pas toujours d'abord ce que vous testez. Elle casse tout ce que la machine lance elle-même : téléchargements de paquets, réponses DNS, mises à jour. Si votre nouveau pare-feu fait que le réseau « marche à moitié », regardez d'abord là.

### Rester joignable, et l'interface plus simple

Appliquez un nouveau jeu de règles d'une façon que vous pouvez annuler. Sur une machine distante, la précaution classique est de programmer un effacement (flush) quelques minutes à l'avance avant de charger le fichier, puis de l'annuler une fois que vous avez confirmé que vous pouvez toujours vous connecter. Sur une machine locale, utilisez d'abord `nft -c`, comme ci-dessus, et gardez une console ouverte.

Le wiki couvre aussi UFW, l'Uncomplicated Firewall, qui enveloppe ce travail dans des commandes courtes. Son exemple de base est `ufw default deny`, puis des règles d'autorisation, `ufw limit ssh` pour limiter le débit de SSH, et un `ufw enable` unique, avec `ufw status` pour vérifier. Le wiki dit qu'il peut utiliser iptables ou nftables comme moteur, et avertit de ne pas activer `iptables.service` tant qu'UFW gère les règles. UFW n'était pas installé sur la machine de test : rien n'en a donc été exécuté. Choisissez une seule interface, car deux outils qui modifient les mêmes tables sont la façon dont on perd le fil de ses règles.

## SSH : des clés au lieu de mots de passe

Si la machine exécute un serveur SSH, c'est le service le plus attaqué que vous ayez. Les conseils du wiki, par ordre d'effet : utiliser des clés publiques et désactiver les mots de passe, refuser les connexions root, limiter qui peut se connecter, et laisser un outil ralentir ceux qui devinent.

La configuration se trouve dans `/etc/ssh/sshd_config` ou dans des fichiers drop-in sous `/etc/ssh/sshd_config.d/`. La règle du wiki est de tester le fichier avant de redémarrer le service, avec `sshd -t`, et il ajoute qu'une configuration valide ne produit aucune sortie.

Le drop-in à clés seules du wiki tient en deux lignes, `PasswordAuthentication no` et `AuthenticationMethods publickey`, avec un avertissement en majuscules : chaque compte qui a besoin d'un accès doit déjà avoir une clé fonctionnelle dans son `authorized_keys`. Le wiki montre aussi `PermitRootLogin no`, et liste les variantes plus douces `prohibit-password` et `forced-commands-only` pour des cas comme les sauvegardes automatisées. `AllowUsers` et `AllowGroups` restreignent qui peut se connecter tout court. Contre les tentatives par force brute, le wiki renvoie à la limitation de débit dans le pare-feu, à fail2ban ou sshguard, et note que depuis OpenSSH 9.8 une pénalité de base pour les échecs répétés (`PerSourcePenalties`) est intégrée.

### Ce que sshd a rapporté

Avec les outils installés depuis Debian, une paire de clés ed25519 a été générée avec `ssh-keygen -t ed25519`. Le fichier de clé privée avait le mode `600` et la clé publique `644`, et `ssh-keygen -lf` a affiché une empreinte `SHA256:` avec `(ED25519)`. Puis `sshd -T`, qui affiche la configuration effective, a été lancé deux fois. Sur un fichier vide, les valeurs par défaut compilées dans cette version étaient : `permitrootlogin without-password` (l'ancienne écriture de `prohibit-password`), `passwordauthentication yes` et `maxauthtries 6`. Avec un fichier durci de quatre lignes, elles sont devenues `permitrootlogin no`, `passwordauthentication no`, `maxauthtries 3` et `pubkeyauthentication yes`. Un fichier avec une directive mal orthographiée (`PermitRootLogn`) a été refusé avec `Bad configuration option`, et le code de sortie était 255.

Deux constats pratiques. D'abord, `sshd -T` répond à la question « que va réellement faire ce serveur ? », quoi que disent les fichiers, et la sortie a sa place dans vos notes. Ensuite, la première exécution a échoué avec `Missing privilege separation directory: /run/sshd`. Sur un vrai système, le service le crée : un `sshd -t` nu lancé en simple utilisateur peut donc se plaindre de quelque chose qui n'a rien à voir avec votre fichier. Lisez le message avant de changer la configuration.

Ces valeurs par défaut décrivent cette version issue de Debian, pas le paquet d'Arch. Vérifiez la vôtre avec `sshd -T`.

### Gardez le chemin du retour ouvert

Le blocage habituel est simple : vous désactivez les mots de passe avant que votre clé fonctionne. Faites-le dans cet ordre : générez une clé, copiez la moitié publique dans `~/.ssh/authorized_keys` sur le serveur, connectez-vous avec elle **depuis un second terminal pendant que le premier reste ouvert**, et seulement alors changez le serveur. La liste de dépannage du wiki correspond aux causes habituelles d'une clé refusée : les permissions de `~/.ssh` (`700`) et de ses fichiers (`600`) et un répertoire personnel accessible en écriture aux autres, une ligne manquante dans `authorized_keys`, une ligne `AllowUsers` qui vous exclut, et un compte qui n'a aucun mot de passe défini. Par ailleurs, `sshd.socket` a été retiré du paquet à la version 8.0p1-3 à cause de problèmes de déni de service : sur un Arch actuel, le service à activer est donc `sshd.service`.

## sudo plutôt qu'un shell root

L'argument du wiki en faveur de sudo plutôt que `su` est le moindre privilège rendu concret : sudo journalise quel utilisateur ordinaire a lancé quelle commande, vous ne distribuez pas le mot de passe root, un terminal root complet n'est pas créé pour une seule commande, et des programmes individuels peuvent être activés par utilisateur. Quand sudo fonctionne, le wiki suggère de verrouiller le mot de passe root avec `passwd --lock root`.

La règle de configuration tient en une phrase : modifiez sudoers avec `visudo`, car une erreur de syntaxe rend sudo inutilisable. Vos propres règles vont dans des fichiers drop-in de `/etc/sudoers.d/`, nommés avec deux chiffres au début, comme `10-archie`. Le wiki liste les détails : les fichiers sont lus dans l'ordre lexicographique, les noms contenant `.` ou `~` sont ignorés, et ces fichiers sont aussi fragiles que le fichier principal. Un fichier cassé dans ce répertoire empêche sudo de fonctionner, et avec root verrouillé il peut ne plus rester aucun moyen de le réparer. Lancez `sudo -ll` pour afficher ce qui est actuellement défini.

### Ce que visudo a rapporté

Le test a utilisé un répertoire jetable, pas `/etc` :

- Un fichier contenant `archie ALL=(ALL:ALL) ALL`, de mode `440`, a passé `visudo -cf` avec `parsed OK` et le code de sortie 0.
- La même ligne suivie d'une ligne absurde a échoué avec `20-bad:2:13: syntax error`, un accent circonflexe et le code de sortie 1.
- Le `/etc/sudoers` de la machine de test avait le mode `440` et listait `Defaults use_pty`. Le wiki dit que le fichier doit appartenir à root avec le mode `0440`.

Le geste à retenir est donc : écrivez le fichier, validez-le avec `visudo -cf` pendant que vous avez encore un shell root, et seulement ensuite déplacez-le dans `/etc/sudoers.d/`. Le wiki mentionne la même idée pour modifier une copie. L'effet de l'installation d'un fichier cassé n'a pas été essayé.

## Des journaux lisibles après coup

Un durcissement que l'on ne peut pas auditer n'est qu'à moitié fait. Sur Arch, les journaux sont dans le journal systemd, lu avec `journalctl`. Les filtres les plus utiles du wiki : `--boot` pour le démarrage courant, `--unit` pour un service, `--identifier sudo` pour tout ce que sudo a journalisé, `--priority err..alert` pour les messages graves, `--since "20 min ago"` pour une fenêtre et `--grep` au lieu d'un tube vers `grep`.

Le journal est persistant par défaut sur Arch (`Storage=persistent`, écrit sous `/var/log/journal`), avec une limite de taille de dix pour cent du système de fichiers, plafonnée à 4 Gio. Le wiki montre `SystemMaxUse=50M` dans `/etc/systemd/journald.conf` pour un plafond plus petit, et note que `SystemKeepFree` s'applique toujours. Un petit plafond protège le disque et raccourcit votre mémoire : les traces d'un attaquant peuvent être repoussées par le bruit ordinaire. Choisissez le chiffre en le sachant.

Quand une machine est morte, vous pouvez monter son disque ailleurs et lire son journal avec `journalctl -D /mnt/var/log/journal -e`. Les journaux survivent au système qui les a écrits, et le chapitre 9 (maintenance et récupération) montre comment monter un disque en lecture seule précisément pour cela.

La machine de test n'a pas de journal (`No journal files were found`) : aucune de ces commandes n'a donc été exécutée.

## Pratique : fermer les portes une à une

Faites-le dans une machine virtuelle avec un instantané, et gardez une console ouverte. Ne testez jamais un pare-feu ou un changement SSH sur la seule session distante que vous avez.

1. **Regarder d'abord.** Lancez `ss -lpntu` en root. Pour chaque ligne à l'écoute, notez le programme, l'adresse à laquelle il est lié et si vous voulez qu'il soit joignable de l'extérieur.
2. **Écrire le jeu de règles.** Copiez d'abord le fichier d'exemple ci-dessus dans votre répertoire personnel, sous une forme proche de `/etc/nftables.conf`. Ajoutez une règle d'autorisation pour chaque service que vous exposez réellement. Lancez `nft -c -f` dessus et lisez la sortie.
3. **Le charger en sécurité.** Programmez un effacement dans quelques minutes, chargez le fichier, vérifiez que vous pouvez toujours joindre la machine et que les mises à jour fonctionnent, puis annulez l'effacement. Si les connexions sortantes expirent, vérifiez la règle `established, related`.
4. **Compter les rejets.** Lancez `nft list ruleset` et lisez la ligne `counter` après du trafic. Essayez depuis une autre machine un port que vous n'avez pas ouvert et notez l'expiration du délai.
5. **SSH par clés seules.** Générez une clé ed25519, installez-la, connectez-vous depuis un second terminal, puis ajoutez un drop-in sous `/etc/ssh/sshd_config.d/` avec les deux lignes de clés seules et `PermitRootLogin no`. Lancez `sshd -t`, puis `sshd -T | grep -E 'permitrootlogin|passwordauthentication'`, puis rechargez le service et testez une nouvelle connexion avant de fermer l'ancienne.
6. **Valider un drop-in sudo.** Écrivez `10-votrenom` dans votre répertoire personnel, vérifiez-le avec `visudo -cf`, cassez-le exprès pour voir l'erreur, corrigez-le, puis installez-le avec le mode `0440`. Lancez `sudo -ll`.
7. **Retrouver votre propre trace.** Lancez une commande `sudo` anodine, puis `journalctl --identifier sudo --since "5 min ago"` et trouvez la ligne qui l'enregistre.
8. **Consigner l'état.** Mettez le fichier de règles, le drop-in SSH et le drop-in sudoers dans le dépôt de dotfiles du chapitre 13, avec une ligne de README sur la façon de retrouver l'accès si une règle tourne mal. Gardez clés et secrets en dehors.

## Sur le terrain : pourquoi l'ordre compte dans une évaluation

Chaque étape ci-dessus est une question qu'un évaluateur pose dans le même ordre. Qu'est-ce qui écoute, et sur quelles adresses ? Qu'est-ce qui peut l'atteindre ? Comment une personne s'authentifie-t-elle, et un mot de passe volé peut-il suffire ? Qui peut devenir root, et est-ce journalisé ? Que saurions-nous après coup ? Une mauvaise réponse à la première question rend toutes les suivantes plus difficiles à corriger. Un testeur lit la sortie de `ss` comme un défenseur devrait le faire : comme une liste de promesses. Les mêmes habitudes facilitent la gestion d'un incident. Un pare-feu à rejet par défaut avec des compteurs montre ce qui a été tenté. Un serveur SSH par clés seules fait passer « quelqu'un a deviné le mot de passe » d'une cause probable à une cause improbable. Le journal, lu depuis un disque monté comme ci-dessus, donne la chronologie. Savoir si vous pouvez scanner, vous connecter à un système ou l'inspecter dépend de qui en est propriétaire et de ce pour quoi vous avez été autorisé : entraînez-vous donc sur vos propres machines et sur des labos.

## Points clés : première passe de durcissement

- Le moindre privilège, la défense en profondeur et un plan pour l'échec sont les trois idées derrière la liste de contrôle. Chaque couche échoue différemment, donc une passe n'est pas une garantie.
- Regardez les sockets à l'écoute avec `ss -lpntu`, et liez les services locaux au bouclage ou à un socket Unix, avant d'écrire des règles de pare-feu.
- Une politique nftables à rejet par défaut a besoin de `established, related`, du bouclage et des services que vous exposez. Sans la règle d'état, les connexions sortantes de la machine elle-même expirent, alors que les services entrants peuvent sembler fonctionner.
- `nft -c -f` vérifie un fichier sans l'appliquer, et `nft -f` charge un fichier de façon atomique : une faute de frappe laisse les anciennes règles en place. Un port rejeté ressemble à une expiration de délai, un port fermé à un refus.
- Pour SSH, faites d'abord fonctionner une clé, testez-la depuis une seconde session, puis désactivez les mots de passe. `sshd -t` valide un fichier et `sshd -T` montre ce que le serveur va faire.
- Écrivez les règles sudo dans des drop-in de `/etc/sudoers.d/` avec deux chiffres au début et validez-les avec `visudo -cf`. Un seul fichier cassé arrête sudo, et un root verrouillé peut ne laisser aucun chemin de retour.
- Le journal est persistant sur Arch, limité en taille par défaut, et lisible depuis un disque monté avec `journalctl -D`. Fixez la limite de taille en sachant que ce sont les anciennes entrées qui sont perdues.

```quiz
Après avoir supprimé la règle « ct state { established, related } accept » d'un jeu de règles à rejet par défaut qui autorisait encore le port 22, qu'a-t-on observé dans le test ?
- [ ] Rien n'a changé, puisque la règle explicite du port couvre tout le trafic
- [ ] Les clients ne pouvaient plus se connecter vers le port 22
- [x] Les connexions entrantes vers le port 22 fonctionnaient encore, mais une connexion sortante depuis la machine protégée expirait
> La règle du port acceptait tous les paquets à destination du port 22, y compris les réponses du client. Les réponses aux connexions que la machine avait elle-même lancées ne correspondaient à rien et étaient rejetées.
```

```quiz
Vous chargez un fichier nft qui commence par « flush ruleset » et contient une faute de frappe à la ligne 3. Quel est l'état du pare-feu ensuite ?
- [ ] Vide, parce que l'effacement s'est exécuté avant que l'erreur soit trouvée
- [ ] Chargé à moitié : les lignes avant la faute de frappe ont été appliquées
- [x] Inchangé, parce que le fichier est appliqué en entier ou pas du tout
> nft a signalé l'erreur de syntaxe, et les règles précédentes étaient toujours listées. C'est le comportement de rechargement atomique décrit sur le wiki.
```

```quiz
Vous voulez désactiver les connexions SSH par mot de passe sur un serveur distant. Quel est l'ordre le plus sûr ?
- [ ] Désactiver les mots de passe, redémarrer sshd, puis copier votre clé
- [x] Installer et tester la clé depuis une seconde session, puis désactiver les mots de passe et vérifier avec sshd -T
- [ ] Changer d'abord de port, puisque cela rend la clé inutile
> L'avertissement du wiki est que chaque compte ayant besoin d'un accès doit déjà avoir une authentification par clé qui fonctionne. Gardez la première session ouverte jusqu'à ce qu'une nouvelle connexion avec la clé réussisse.
```

```quiz
Pourquoi utiliser visudo -cf sur un fichier drop-in avant de le déplacer dans /etc/sudoers.d/ ?
- [ ] Parce que sudo refuse les fichiers qui n'ont pas été créés par visudo
- [x] Parce qu'un seul fichier avec une erreur de syntaxe empêche sudo de fonctionner, et que vous n'avez peut-être aucun autre accès root
- [ ] Parce que visudo chiffre les règles pour que les utilisateurs ne puissent pas les lire
> Dans le test, un fichier avec une mauvaise deuxième ligne a échoué avec une erreur de syntaxe et le code de sortie 1, tandis que le bon fichier était analysé OK. Le wiki avertit que les drop-in sont aussi fragiles que le fichier principal.
```

```flashcard
À quoi ressemble un port rejeté vu de l'extérieur, par rapport à un port fermé ?
---
Un port rejeté par la politique d'un pare-feu ne donne aucune réponse : le client expire. Un port fermé où rien n'écoute répond normalement par un refus. Dans le test, le client a vu une expiration sur le port 8080, et le compteur final de la chaîne input montrait les deux paquets SYN rejetés.
```

```flashcard
Quelle commande montre ce qu'un serveur SSH fera réellement, et laquelle ne fait que vérifier le fichier ?
---
sshd -T affiche la configuration effective, comme permitrootlogin et passwordauthentication, quoi que disent les fichiers. sshd -t ne fait que valider la configuration et n'affiche rien quand elle est valide. Lancez les deux avant de redémarrer le service.
```

```explain
Vous avez réglé une politique nftables à rejet par défaut, un SSH par clés seules et un mot de passe root verrouillé sur un serveur distant. Citez deux façons de vous enfermer dehors et comment vous vous y seriez préparé dans chaque cas.
---
Une première façon est une règle de pare-feu qui rejette votre propre session SSH ou les réponses aux connexions que le serveur lance, par exemple en l'absence de règle established, related. La préparation consiste à vérifier le fichier avec nft -c, à programmer un effacement automatique avant de le charger et à garder une seconde session ouverte jusqu'à avoir testé l'accès. Une seconde façon est un drop-in sudoers cassé, ou des connexions par mot de passe désactivées avant que la clé fonctionne, ce qui ne laisse aucun moyen de devenir root ni de se connecter. La préparation consiste à valider chaque fichier sudoers avec visudo -cf, à tester la clé depuis une seconde session avant de désactiver les mots de passe, et à garder une console ou un chemin de récupération vers la machine. Dans les deux cas, la défense est un chemin de retour testé avant que le changement devienne définitif.
```

```resources
- title: Security, ArchWiki
  url: https://wiki.archlinux.org/title/Security
  source: archwiki
  kind: reference
  why: La page de liste de contrôle derrière ce chapitre : concepts, mots de passe, restriction de root, durcissement du noyau, bacs à sable, pare-feux et ports ouverts, sécurité physique et paquets. Longue et tranchée : traitez chaque titre comme un sujet à étudier. (En anglais.)
  checked: 2026-12-20
- title: nftables, ArchWiki
  url: https://wiki.archlinux.org/title/Nftables
  source: archwiki
  kind: reference
  why: Tables, chaînes, règles et ensembles, rechargement atomique, et exemples prêts pour un poste et un serveur, plus limitation de débit, journalisation et surveillance. Commencez par l'exemple de poste et comparez-le au jeu de règles de ce chapitre. (En anglais.)
  checked: 2026-12-20
- title: OpenSSH, ArchWiki
  url: https://wiki.archlinux.org/title/OpenSSH
  source: archwiki
  kind: reference
  why: Configuration du serveur avec sshd -t, authentification forcée par clé publique, limitation de root et de qui peut se connecter, protection contre la force brute, tunnels et liste de dépannage. Lisez la section protection avant d'ouvrir le port 22 sur Internet. (En anglais.)
  checked: 2026-12-20
- title: sudo, ArchWiki
  url: https://wiki.archlinux.org/title/Sudo
  source: archwiki
  kind: reference
  why: Utiliser visudo, les drop-in de /etc/sudoers.d, des exemples de règles, les permissions des fichiers, la désactivation de la connexion root et des exemples de durcissement. Les avertissements sur les erreurs de syntaxe et les blocages sont à lire deux fois. (En anglais.)
  checked: 2026-12-20
- title: sshd_config(5), Arch manual pages
  url: https://man.archlinux.org/man/sshd_config.5
  source: manpage
  kind: reference
  why: Chaque directive du serveur avec sa valeur par défaut et ses valeurs acceptées, dont PermitRootLogin, PasswordAuthentication, AuthenticationMethods, AllowUsers et MaxAuthTries. Servez-vous-en pour confirmer ce que fait une ligne avant de la mettre dans un fichier. (En anglais.)
  checked: 2026-12-20
- title: Principle of least privilege, Wikipedia
  url: https://en.wikipedia.org/wiki/Principle_of_least_privilege
  source: wikipedia
  kind: detour
  why: Facultatif. Le principe général de sécurité derrière le chapitre, le même article que la page Security de l'ArchWiki cite à ce sujet. Lisez-le pour voir l'idée énoncée sans rien de propre à Linux, puis relisez la section sur sudo. (En anglais.)
  checked: 2026-12-20
```
