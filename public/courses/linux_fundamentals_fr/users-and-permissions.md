# Qui peut faire quoi : utilisateurs, groupes et permissions

> Objectifs : lire et modifier les permissions d'un fichier, expliquer comment le noyau décide si un processus peut y toucher, et dire ce que font setuid, setgid et le sticky bit.

## Utilisateurs, groupes et numéros

Chaque compte a un **identifiant d'utilisateur** (UID) et appartient à un ou plusieurs **groupes**, chacun avec un **identifiant de groupe** (GID). Le noyau travaille avec les nombres ; les noms sont pour les humains. Les bases de données des comptes sont des fichiers texte dans `/etc` (`/etc/passwd` et `/etc/group` ; les pages de manuel passwd(5) et group(5) les décrivent). Les mots de passe hachés ne sont pas conservés dans `/etc/passwd` : ils vivent dans `/etc/shadow`, que seuls l'administrateur et un groupe privilégié peuvent lire.

`id` affiche vos numéros et vos groupes, et `whoami` votre nom d'utilisateur. Le compte administrateur, **root**, a l'UID 0.

Un processus en cours d'exécution porte lui aussi ces identités. La page de manuel credentials(7) explique qu'un processus a un identifiant d'utilisateur et de groupe **réel**, qui dit à qui il appartient, un identifiant **effectif** que le noyau utilise pour ses décisions de permission, et une liste de **groupes supplémentaires**. Les mêmes identifiants décident de qui peut envoyer un signal à un processus, ce que le chapitre suivant utilise.

## Lire `ls -l`

```text
$ ls -l report.txt
-rw-r----- 1 ana staff 1204 Dec 14 10:05 report.txt
```

Le premier caractère est le type du fichier (`-` pour un fichier ordinaire, `d` pour un répertoire, `l` pour un lien symbolique). Les neuf suivants forment trois triplets : les permissions du **propriétaire** (`u`), du **groupe** (`g`) et des **autres** (`o`). Chaque triplet est `r` (lecture), `w` (écriture) et `x` (exécution). Viennent ensuite le nombre de liens, le propriétaire, le groupe, la taille, la date et le nom.

Sur un répertoire, les bits ont un autre sens : `r` permet de lister les noms, `w` permet de créer et de supprimer des entrées, et `x` permet d'entrer dans le répertoire et d'atteindre ce qu'il contient (le manuel dit « execute (or search for directories) »). Un répertoire avec `r` mais sans `x` montre des noms que vous ne pouvez pas utiliser.

## Changer les permissions avec `chmod`

`chmod` accepte un mode **symbolique** ou un mode **octal**. Symbolique : qui (`u`, `g`, `o`, `a`), un opérateur (`+` ajoute, `-` retire, `=` fixe exactement) et les permissions (`r`, `w`, `x`) :

```text
$ chmod u+x script.sh        # laisse le propriétaire l'exécuter
$ chmod g-r,o= report.txt    # le groupe perd la lecture, les autres perdent tout
```

Octal : lecture vaut 4, écriture 2 et exécution 1, additionnés par triplet. Ainsi `640` signifie propriétaire `rw-` (4+2), groupe `r--` (4) et autres rien, et `755` signifie `rwxr-xr-x`. Un `X` majuscule accorde l'exécution seulement aux répertoires, ou aux fichiers qui l'ont déjà pour quelqu'un, ce qui rend `chmod -R u+rwX,go-w dir` sûr à lancer sur une arborescence mixte. `-R` agit récursivement.

Erreur fréquente : `chmod -R 777` pour « que ça marche ». Cela donne à tout le monde l'accès en écriture à tout. Cherchez plutôt la vraie cause (un mauvais propriétaire, un `x` manquant sur un répertoire).

## Ce que reçoivent les nouveaux fichiers : `umask`

Les nouveaux fichiers sont créés avec des permissions que le **umask** rogne. Un bit à 1 dans le masque signifie que cette permission est retirée aux nouveaux fichiers. Avec le `022` habituel, les nouveaux fichiers sortent en `rw-r--r--` et les nouveaux répertoires en `rwxr-xr-x` ; avec `077`, seul le propriétaire garde l'accès (`rw-------` et `rwx------`). `umask` seul affiche le masque actuel. Il agit sur le shell courant, pas sur les autres programmes déjà en cours d'exécution.

## Les bits spéciaux

En plus de `rwx`, trois bits comptent :

- **setuid** sur un exécutable le fait tourner avec l'identifiant d'utilisateur effectif du *propriétaire* du fichier. `/usr/bin/passwd` en est l'exemple classique : il affiche `-rwsr-xr-x`, le `s` à la place du `x` du propriétaire, parce qu'il doit modifier des fichiers que vous ne pouvez pas écrire.
- **setgid** fait de même pour le groupe ; sur un répertoire, il sert aussi à faire hériter les nouveaux fichiers du groupe du répertoire.
- Le **sticky bit** sur un répertoire empêche les utilisateurs sans privilège de supprimer ou de renommer des fichiers qui ne leur appartiennent pas, même quand le répertoire est modifiable par tous. `/tmp` l'a : `drwxrwxrwt`, le `t` final.

En octal, ils forment un quatrième chiffre en tête : 4 pour setuid, 2 pour setgid et 1 pour sticky.

## Agir comme un autre utilisateur : `sudo`

`sudo` permet à un utilisateur autorisé d'exécuter une commande en tant que superutilisateur ou qu'un autre utilisateur, selon ce que décide une **politique de sécurité** ; par défaut, cette politique est lue dans `/etc/sudoers`. `sudo -l` liste ce que vous avez le droit de lancer, et `sudo -u nom commande` lance une commande sous un autre utilisateur. Selon la politique, vous devrez peut-être taper votre mot de passe, et les tentatives, réussies ou non, peuvent être journalisées. Un système minimal tout neuf peut ne pas avoir `sudo` du tout ; le cours Arch Linux l'installe et le configure à la main.

L'idée qui le sous-tend est le **moindre privilège** : travailler en utilisateur ordinaire et ne prendre les droits d'administrateur que pour la seule commande qui en a besoin.

## Pratique : lire, changer, tester

```text
$ cd ~/lab
$ touch note.txt
$ ls -l note.txt
-rw-r--r-- 1 you you 0 Dec 14 10:30 note.txt
$ chmod 640 note.txt
$ chmod u+x,g-r note.txt
$ stat -c '%a %A' note.txt
700 -rwx------
$ (umask 077; touch private.txt; ls -l private.txt)
-rw------- 1 you you 0 Dec 14 10:31 private.txt
$ ls -l /usr/bin/passwd
-rwsr-xr-x 1 root root ... /usr/bin/passwd
$ ls -ld /tmp
drwxrwxrwt ... /tmp
```

Vos noms, tailles et dates seront différents, et le mode exact de `passwd` dépend de la distribution. Vérifiez-vous : pourquoi `700` est-il le résultat des deux commandes `chmod` ?

## Sur le terrain : quels programmes tournent avec les privilèges d'un autre ?

Un programme qui a le bit setuid tourne avec les privilèges de son propriétaire, donc une faille y peut valoir plus qu'une faille dans un programme ordinaire. C'est pourquoi ceux qui examinent la sécurité d'un système regardent d'abord la liste des fichiers setuid et se demandent pour chacun : pourquoi celui-ci est-il privilégié, et est-il nécessaire ? Dressez votre propre liste :

```text
$ find /usr/bin -maxdepth 1 -perm -4000 -type f 2>/dev/null
```

`find DIR` parcourt une arborescence ; `-type f` garde les fichiers ordinaires ; `-perm -4000` garde les fichiers dont le bit setuid est positionné ; `-maxdepth 1` reste dans ce répertoire ; et `2>/dev/null` écarte les messages d'erreur (l'erreur standard, vue au chapitre précédent). Ajoutez la sortie, et celle de `id`, à votre `machine-card.txt`. Lancez ceci uniquement sur votre propre machine virtuelle ou ordinateur.

## À retenir : les permissions

- Le noyau travaille avec des UID et des GID ; un processus a des identifiants réel et effectif, plus des groupes supplémentaires.
- `ls -l` montre le type et trois triplets `rwx` pour le propriétaire, le groupe et les autres ; sur un répertoire, `x` signifie « peut y entrer ».
- `chmod` accepte des modes symboliques ou octaux (r=4, w=2, x=1) ; n'utilisez jamais `-R 777` comme correctif.
- Le umask retire des bits aux nouveaux fichiers : `022` donne des fichiers `644` et des répertoires `755`.
- setuid et setgid lancent un programme avec l'identité de son propriétaire ou de son groupe ; le sticky bit protège les fichiers des répertoires partagés comme `/tmp`.
- `sudo` lance des commandes sous un autre utilisateur selon une politique ; le moindre privilège signifie ne l'utiliser qu'en cas de besoin.
- Examiner les programmes setuid est un contrôle de sécurité de base.

```quiz
Que signifie le mode 750 pour un fichier ordinaire ?
- [ ] Tout le monde peut le lire et l'exécuter ; seul le propriétaire peut écrire
- [x] Le propriétaire a rwx, le groupe r-x, et les autres n'ont aucun accès
- [ ] Le propriétaire a rwx, le groupe rwx, et les autres r-x
> 7 = 4+2+1 (rwx) pour le propriétaire, 5 = 4+1 (r-x) pour le groupe, et 0 signifie aucune permission pour les autres.
```

```quiz
Un répertoire a les permissions r-- pour vous et aucun bit x. Que pouvez-vous faire ?
- [ ] Y entrer et lire les fichiers qu'il contient
- [x] Voir les noms qu'il contient, mais ni les utiliser ni y entrer
- [ ] Rien du tout, le répertoire est caché
> La lecture sur un répertoire liste les noms. L'exécution (recherche) est nécessaire pour y entrer et atteindre ce qu'il contient.
```

```quiz
Avec un umask de 022, quelles permissions reçoit normalement un fichier nouvellement créé ?
- [ ] rwxr-xr-x
- [x] rw-r--r--
- [ ] rw-------
> Le masque efface le bit d'écriture pour le groupe et les autres. Les nouveaux fichiers ne démarrent pas avec l'exécution, ils sortent donc en 644 ; les nouveaux répertoires sortent en 755.
```

```quiz
Pourquoi /tmp affiche-t-il `drwxrwxrwt` ?
- [ ] Le t marque un montage temporaire
- [x] Le sticky bit empêche les utilisateurs de supprimer ou de renommer des fichiers qui ne leur appartiennent pas, bien que tout le monde puisse y écrire
- [ ] Le t signifie que le répertoire est un lien
> Le sticky bit sur un répertoire modifiable par tous limite la suppression et le renommage au propriétaire du fichier ou du répertoire (et à l'administrateur).
```

```flashcard
Que fait le bit setuid sur un exécutable ?
---
Il fait tourner le programme avec l'identifiant d'utilisateur effectif du propriétaire du fichier au lieu de celui de l'utilisateur qui l'a lancé, par exemple `/usr/bin/passwd`, qui appartient à root.
```

```flashcard
Comment lit-on le mode octal 640 ?
---
Propriétaire 6 = rw-, groupe 4 = r--, autres 0 = aucun accès.
```

```explain
Avec vos propres mots : pourquoi `chmod -R 777` est-il généralement le mauvais correctif, et que vérifieriez-vous à la place quand un programme dit « permission denied » ?
---
777 donne à tous les utilisateurs du système l'accès en écriture à tout ce qui est dans l'arborescence, ce qui supprime la protection pour laquelle les permissions existent et peut aussi exposer des secrets. À la place, je regarderais à qui appartient le fichier et sous quel utilisateur tourne le programme (avec `ls -l` et `id`), je vérifierais que chaque répertoire du chemin a le bit x pour cet utilisateur, et je corrigerais le propriétaire, le groupe ou l'unique bit manquant.
```

```resources
- title: chmod(1), change file mode bits
  url: https://www.man7.org/linux/man-pages/man1/chmod.1.html
  source: manpage
  kind: reference
  why: Les règles exactes des modes symboliques et octaux, du X majuscule et des trois bits spéciaux, y compris le fonctionnement du sticky bit sur les répertoires. (En anglais.)
  checked: 2026-12-14
- title: credentials(7), process identifiers
  url: https://man7.org/linux/man-pages/man7/credentials.7.html
  source: manpage
  kind: reference
  why: Explique les identifiants réel, effectif et sauvegardé et les groupes supplémentaires ; lisez-la pour voir ce que le noyau compare réellement quand il vérifie une permission. (En anglais.)
  checked: 2026-12-14
- title: umask, the POSIX page
  url: https://man7.org/linux/man-pages/man1/umask.1p.html
  source: manpage
  kind: reference
  why: Définit le masque de création et la façon dont ses bits retirent des permissions aux nouveaux fichiers ; la page avertit que Linux peut différer du texte POSIX. (En anglais.)
  checked: 2026-12-14
- title: sudo(8)
  url: https://man7.org/linux/man-pages/man8/sudo.8.html
  source: manpage
  kind: reference
  why: Ce que fait sudo, comment la politique décide qui peut lancer quoi, et ce que font -l et -u. (En anglais.)
  checked: 2026-12-14
- title: setuid
  url: https://en.wikipedia.org/wiki/Setuid
  source: wikipedia
  kind: detour
  why: Le bit a été inventé par Dennis Ritchie et figure dans la première version d'Unix ; Bell Labs l'a breveté en 1972 et a versé le brevet dans le domaine public. Explique aussi pourquoi un programme setuid défectueux est dangereux. (En anglais.)
  checked: 2026-12-14
```
