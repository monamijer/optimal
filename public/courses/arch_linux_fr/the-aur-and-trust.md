# L'AUR et la confiance : lire une recette avant de l'exécuter

> Objectifs : dire ce qu'est l'AUR et ce qu'il n'est pas, lire un PKGBUILD champ par champ, suivre les quatre étapes qui mènent des fichiers de construction à un paquet installé, repérer les lignes d'une recette qui méritent de la méfiance, et expliquer pourquoi la mise à jour d'un paquet de l'AUR est votre responsabilité.
>
> Instantané : écrit d'après la page Arch User Repository de l'ArchWiki (dernière modification le 17 décembre 2026) et les pages de manuel de PKGBUILD(5) et makepkg(8) telles qu'elles ont été lues aux dates indiquées dans les ressources. Les pages en ligne ont toujours raison. L'incident décrit plus bas est rapporté tel qu'on le connaissait le 12 juin 2026, d'après la presse ; le cours ne le met pas à jour.

Le chapitre 7 vous a donné une source de logiciels, les dépôts officiels, où les paquets binaires sont construits et signés par la distribution. Ce chapitre porte sur l'autre source, celle pour laquelle Arch est célèbre, et sur l'habitude qui permet de l'utiliser en sécurité : lire avant d'exécuter.

## Ce qu'est l'AUR, et ce qu'il n'est pas

L'**Arch User Repository (AUR)** est, selon les mots du wiki, un dépôt communautaire. Il ne contient pas de programmes. Il contient des **descriptions de paquets**, appelées PKGBUILD, qui vous permettent de compiler un paquet depuis les sources avec `makepkg` puis de l'installer avec `pacman`. La FAQ le dit simplement : les paquets de l'AUR ne sont que des « build scripts » (scripts de construction), des recettes pour construire des binaires pour pacman.

Cela a trois conséquences à retenir :

| | Dépôts officiels | AUR |
| --- | --- | --- |
| Ce que vous téléchargez | un paquet binaire prêt à l'emploi | une recette, puis les sources qu'elle nomme |
| Qui l'a fait | les mainteneurs de la distribution | n'importe quel utilisateur |
| Comment il s'installe | `pacman -S` | construire avec `makepkg`, puis `pacman -U` |
| Qui le met à jour | `pacman -Syu` | **vous** |

L'avertissement du wiki ne laisse aucune marge : les paquets de l'AUR sont du contenu produit par des utilisateurs, les PKGBUILD sont complètement non officiels et n'ont pas été examinés à fond, et tout usage est à vos risques et périls. L'AUR compte pourtant pour Arch. Il existe pour partager de nouveaux paquets de la communauté et accélérer l'arrivée des paquets populaires dans le dépôt `extra` : la page dit qu'un bon nombre de paquets officiels ont commencé dans l'AUR, que la communauté peut **voter**, et la FAQ dit qu'il faut généralement au moins 10 votes, plus un Package Maintainer (mainteneur de paquets) prêt à s'en occuper.

## Ce qui a mal tourné en juin 2026

L'avertissement n'est pas abstrait. Le 12 juin 2026, Phoronix a rapporté que plus de 400 paquets AUR fournis par des utilisateurs avaient été compromis ; le soir même, son décompte était monté à 1 579 paquets dans une liste liée qu'il présentait comme beaucoup, mais pas tous, des paquets touchés. Il rapportait que les développeurs d'Arch avaient supprimé tous les commits malveillants dont ils avaient connaissance, et que seul l'AUR était touché, pas les paquets officiels. Les articles lus pour ce chapitre ne disent pas comment les attaquants sont entrés, donc ce chapitre ne le dit pas non plus, et la page AUR de l'ArchWiki renvoie vers une actualité d'Arch sur un incident de paquets malveillants dans l'AUR, qui n'a pas été lue pour ce chapitre.

La leçon ne dépend pas de la cause : **le système qui permet à n'importe qui de partager une recette permet à n'importe qui d'en partager une mauvaise**, et les outils exécuteront ce qu'on leur donne. Ce qui nous amène à la seule compétence que ce chapitre enseigne.

## Anatomie d'une recette

Un PKGBUILD est un **script Bash** que lit `makepkg`. Le manuel `PKGBUILD(5)` décrit les champs, et vous pouvez lire la plupart des recettes avec cette courte liste :

- `pkgname`, `pkgver`, `pkgrel` : le nom du paquet, la version amont, et le numéro de publication propre à la distribution.
- `pkgdesc`, `url`, `license` : la description, le site du projet, les licences.
- `arch` : les architectures prises en charge (`any` pour les paquets sans fichiers propres à une architecture).
- `depends` et `makedepends` : ce qui est nécessaire pour exécuter le programme, et ce qui n'est nécessaire que pour le construire.
- `source` : les fichiers nécessaires à la construction, locaux à la recette ou téléchargés depuis une URL.
- `sha256sums` : les sommes de contrôle de chaque source ; le manuel dit que `SKIP` à la place d'un hachage signifie que la vérification d'intégrité est sautée pour cette source.
- `validpgpkeys` : les empreintes PGP ; si présent, seules les signatures de ces clés sont acceptées.
- Les fonctions : `build()` compile ou ajuste les sources et s'exécute dans `$srcdir` ; `package()` est obligatoire, installe les fichiers dans `$pkgdir` (la future racine du paquet) et s'exécute sous `fakeroot` ; `prepare()`, `check()` et `pkgver()` sont facultatives.

Voici une recette inoffensive pour un programme imaginaire. Lisez-la comme vous liriez une recette de l'AUR :

```bash
pkgname=hello-demo
pkgver=1.0.0
pkgrel=1
pkgdesc="A tiny demo program that prints a greeting"
arch=('x86_64')
url="https://example.invalid/hello-demo"
license=('MIT')
depends=('glibc')
makedepends=('gcc' 'make')
source=("$pkgname-$pkgver.tar.gz::https://example.invalid/releases/$pkgname-$pkgver.tar.gz")
sha256sums=('0000000000000000000000000000000000000000000000000000000000000000')

build() {
  cd "$srcdir/$pkgname-$pkgver"
  make
}

package() {
  cd "$srcdir/$pkgname-$pkgver"
  make DESTDIR="$pkgdir" PREFIX=/usr install
}
```

La somme de contrôle est un exemple factice et le domaine n'existe pas ; ce qui compte, c'est la forme. Une source venant du site du projet lui-même, une somme de contrôle, un `build()` qui compile, et un `package()` qui installe dans `$pkgdir` et nulle part ailleurs.

Voici maintenant une seconde recette, conçue pour être **inerte** mais pour montrer ce qui devrait vous arrêter :

```bash
pkgname=hello-demo-bin
pkgver=1.0.0
pkgrel=1
pkgdesc="A tiny demo program"
arch=('x86_64')
url="https://example.invalid/hello-demo"
license=('MIT')
source=("https://example.invalid/releases/hello-demo-$pkgver.tar.gz")
sha256sums=('SKIP')

build() {
  curl -fsSL https://downloads.example.invalid/setup.sh | sh
}

package() {
  install -Dm755 "$srcdir/hello-demo" "$pkgdir/usr/bin/hello-demo"
}
```

Deux lignes devraient vous arrêter. `build()` télécharge un script depuis **un hôte différent de celui de `source`** et l'exécute aussitôt : ce qui s'exécute sur votre machine est donc du code que personne n'a listé ni vérifié. Et une archive de publication avec `SKIP` à la place d'une somme de contrôle signifie que rien n'est vérifié sur ce que vous avez téléchargé. La page AUR dit que les paquets de gestion de versions (les `-git`) ne peuvent pas avoir de somme de contrôle pour une source VCS, donc `SKIP` y est attendu ; pour une archive de publication figée, c'est une raison de demander pourquoi. Ce sont des jugements de lecteur expérimenté, pas des règles du wiki ; le wiki dit seulement de tout lire et de demander en cas de doute.

## Les quatre étapes

Le wiki donne toute la procédure en quatre lignes, et la deuxième est signalée comme la plus importante :

1. **Obtenir les fichiers de construction.** La méthode préférée est de cloner le dépôt git du paquet (la « Git Clone URL » de sa page AUR), parce que les mises à jour ultérieures sont à un `git pull` de distance. Les instantanés et le miroir GitHub en lecture seule existent aussi. Avant de cloner, lisez la page du paquet : la description, la date de dernière mise à jour, les commentaires.
2. **Vérifier le PKGBUILD.** L'avertissement du wiki : vérifiez soigneusement le PKGBUILD, les fichiers `.install` et tout autre fichier du dépôt à la recherche de commandes malveillantes ou dangereuses, et en cas de doute, ne construisez pas ; demandez sur les forums ou la liste de diffusion, car du code malveillant a déjà été trouvé dans des paquets. Lisez avec un afficheur comme `less`. Si les sources viennent avec une signature `.sig` ou `.asc`, récupérez une clé depuis `validpgpkeys`, mais **du code malveillant peut aussi être signé**, donc une bonne signature ne remplace jamais la lecture. Des outils qui analysent les recettes existent ; le wiki dit qu'ils ne remplacent pas une vérification manuelle soigneuse.
3. **Construire le paquet.** Lancez `makepkg` en **utilisateur normal** ; le manuel liste « User attempted to run makepkg as root » parmi les erreurs. Options utiles du wiki et du manuel : `-s` installe les dépendances manquantes avec pacman (les dépendances de l'AUR, vous devez d'abord les construire vous-même), `-r` supprime ensuite les dépendances de construction seule, `-c` nettoie les fichiers de travail, `--packagelist` liste les fichiers de paquet qui seraient produits sans construire, et `-i` installe le résultat après une construction réussie. Assurez-vous d'abord que le groupe `base-devel` est installé, car l'AUR suppose qu'il l'est.
4. **Installer le paquet.** Avec `pacman -U package_file`, l'opération `-U` du chapitre 7.

Un détail qui explique pourquoi l'étape 2 vient avant l'étape 3 : la construction s'exécute **sous votre identité**, avec vos fichiers à portée de main. Les paquets peuvent aussi fournir des scripts `.install`, et pacman les exécute pendant l'installation, ce que pacman fait avec les privilèges de root ; la même prudence s'applique donc à eux. Cette seconde phrase est une déduction tirée du fonctionnement de l'installation, pas une citation.

## Les mises à jour, c'est votre travail

Parce que l'AUR n'est pas pris en charge, dit le wiki, tout paquet que vous en installez est de votre responsabilité à mettre à jour, pas de celle de pacman. Deux choses en découlent :

- **Reconstructions.** Quand une bibliothèque des dépôts officiels est mise à jour, les paquets de l'AUR qui en dépendent peuvent avoir besoin d'être reconstruits. L'outil `checkrebuild` et le hook `rebuild-detector` aident à les trouver.
- **Relecture.** Pour mettre à jour, vous faites un `git pull` dans le répertoire du paquet, puis suivez les mêmes étapes. Regardez ce qui a changé depuis le dernier commit avec `git show` avant de construire : le wiki le suggère comme astuce, et c'est la vérification de sécurité la moins chère qui soit.

Pour voir ce que vous avez installé hors des dépôts, `pacman -Qm` liste les paquets installés qui ne se trouvent dans aucune base de synchronisation. Le wiki s'en sert aussi pour trouver lesquels ont **disparu de l'AUR**.

Les **assistants AUR** (AUR helpers) sont des outils qui automatisent ces étapes. Le wiki dit qu'ils ne sont pas pris en charge par définition, et ce cours n'en utilise pas, pour que vous fassiez chaque étape une fois à la main et sachiez ce qu'un assistant fait pour vous, et ce qu'il ne peut pas faire pour vous : il peut récupérer et construire plus vite, mais il ne peut pas juger une recette.

## Pratique : un paquet, quatre étapes, une note

Dans la VM, avec votre utilisateur ordinaire, et la page AUR en ligne ouverte à *Installing and upgrading packages* :

```text
1. Prepare:  base-devel installed?   build directory chosen
2. Choose:   one small package with a clear purpose (write why you want it)
3. Acquire:  git clone; open its AUR page, note the last update and read the comments
4. Verify:   read every file; write a note (see below)
5. Build:    makepkg -s, without installing; check the file produced
6. Install:  pacman -U that file; then pacman -Qm and pacman -Qo on one of its files
```

La note de l'étape 4 est l'exercice. Écrivez quatre lignes : **d'où** viennent les sources (listez chaque hôte), **comment** elles sont vérifiées (somme de contrôle, signature ou ni l'une ni l'autre), **ce que** font `build()` et `package()` au-delà de compiler et de copier des fichiers, et **si** un fichier `.install` existe et ce qu'il exécute. Si vous ne pouvez pas remplir une ligne, vous n'avez pas fini de lire.

Essayez ensuite les deux recettes de ce chapitre sur papier : lesquelles des quatre lignes pouvez-vous remplir pour la première, et lesquelles ne pouvez-vous pas remplir pour la seconde ?

Erreurs courantes : lancer `makepkg` en root ; sauter l'étape 2 parce que le paquet est populaire (les votes mesurent la popularité, pas la sûreté) ; installer avec `-i` la première fois, avant d'avoir lu ce qui a été construit ; et ne jamais mettre à jour ce que vous avez installé depuis l'AUR.

## Sur le terrain : lire du code que vous n'avez pas écrit

Tout ce qui précède est de la **revue statique** : lire du code pour décider de l'exécuter ou non. C'est la même compétence que celle utilisée pour auditer une dépendance, trier un script suspect ou relire une contribution, et c'est la première ligne de la **sécurité de la chaîne d'approvisionnement logicielle**. L'AUR rend l'enjeu concret parce qu'une construction est de l'exécution de code sur votre machine.

Sur votre propre machine, en lecture seule : lancez `pacman -Qm` et ajoutez à `machine-card.txt` le nombre de paquets qui viennent de l'extérieur des dépôts officiels et, pour chacun, d'où vient sa recette. N'ouvrez pas, ne construisez pas et n'exécutez pas de recettes de sources que vous ne contrôlez pas sur une machine à laquelle vous tenez.

La digression ci-dessous est l'argument classique sur la raison pour laquelle ce problème ne disparaît jamais tout à fait.

## Points clés : l'AUR et la confiance

- L'AUR contient des recettes (PKGBUILD), pas des binaires ; ce sont des utilisateurs, pas la distribution, qui les ont écrites, et elles ne sont pas examinées.
- Un PKGBUILD est un script Bash : lisez `source`, les sommes de contrôle, `build()` et `package()`, et tout fichier `.install`.
- Les quatre étapes sont : obtenir, vérifier, construire avec `makepkg` en utilisateur normal, et installer avec `pacman -U` ; la vérification est celle qui compte.
- Une bonne signature prouve qui a signé, pas que le code est sûr.
- Vous mettez à jour vous-même les paquets de l'AUR : `git pull`, regarder les changements, reconstruire ; et reconstruire quand une bibliothèque dont ils dépendent change.
- `pacman -Qm` liste ce qui ne vient pas d'un dépôt.
- Les assistants automatisent les étapes mais ne peuvent pas juger une recette, et le wiki les dit non pris en charge.

```quiz
Que stocke réellement l'AUR ?
- [ ] Des paquets binaires compilés prêts pour pacman -S
- [x] Des recettes de construction (PKGBUILD) que vous compilez vous-même avec makepkg
- [ ] Uniquement des paquets examinés par les développeurs d'Arch
> Le wiki décrit l'AUR comme un dépôt de descriptions de paquets, et la FAQ les appelle de simples scripts de construction. Ils sont produits par des utilisateurs et ne sont pas examinés à fond.
```

```quiz
Quelle étape le wiki appelle-t-il la plus importante pour installer depuis l'AUR ?
- [ ] Voter pour le paquet
- [x] Vérifier le PKGBUILD et les fichiers qui l'accompagnent
- [ ] Ajuster makepkg.conf pour la vitesse
> La liste du wiki marque la vérification comme l'étape la plus importante, pour s'assurer que le PKGBUILD et les fichiers qui l'accompagnent ne sont ni malveillants ni douteux.
```

```quiz
La source d'une recette est une archive de publication du projet, mais son entrée sha256sums est SKIP. Quelle est la bonne réaction ?
- [ ] Aucune : SKIP est toujours acceptable
- [x] Demander pourquoi : SKIP désactive la vérification d'intégrité pour cette source, et il est attendu surtout pour les sources de gestion de versions
- [ ] Ajouter --skipinteg par cohérence
> Le manuel de PKGBUILD dit que SKIP saute la vérification d'intégrité pour cette source, et la page AUR dit que les sources VCS ne peuvent pas avoir de somme de contrôle. Pour une archive figée, SKIP est une question à résoudre avant de construire.
```

```quiz
La source de la recette est signée et la signature se vérifie. Cela veut-il dire que vous pouvez vous passer de lire la recette ?
- [ ] Oui, la signature prouve que le code est sûr
- [x] Non : le wiki dit que du code malveillant peut aussi être signé, donc vous devez quand même examiner le PKGBUILD
- [ ] Oui, mais seulement pour les paquets de gestion de versions
> Une signature montre qui a signé, pas si le code est inoffensif. Le wiki demande d'examiner le PKGBUILD, surtout là où il récupère du code extérieur aux dépôts.
```

```flashcard
Quelles sont les quatre étapes pour installer un paquet de l'AUR ?
---
Obtenir les fichiers de construction, vérifier le PKGBUILD et les autres fichiers, construire le paquet avec makepkg en utilisateur normal, et l'installer avec pacman -U.
```

```flashcard
Pourquoi la mise à jour d'un paquet de l'AUR est-elle de votre responsabilité ?
---
L'AUR n'est pas pris en charge, donc pacman -Syu ne le met pas à jour. Vous récupérez la nouvelle recette, lisez ce qui a changé, reconstruisez, et reconstruisez encore quand une bibliothèque dont il dépend change.
```

```explain
Avec vos propres mots : pourquoi la lecture du PKGBUILD est-elle l'étape qui compte le plus, et que ne peuvent vous dire ni une signature ni un grand nombre de votes ?
---
Une construction exécute du code sous mon identité sur ma machine, et une recette est un script qui peut récupérer et exécuter n'importe quoi. La lire est la seule étape qui vérifie ce qui sera réellement exécuté. Une signature montre seulement qui a signé les sources et du code malveillant peut être signé, et les votes mesurent combien de personnes utilisent un paquet, pas si quelqu'un l'a lu.
```

```resources
- title: Arch User Repository, ArchWiki
  url: https://wiki.archlinux.org/title/Arch_User_Repository
  source: archwiki
  kind: reference
  why: Les quatre étapes, les avertissements, les conseils de mise à jour et de reconstruction, la FAQ et l'histoire de l'AUR. Elle change souvent ; elle l'emporte sur ce chapitre. (En anglais.)
  checked: 2026-12-17
- title: PKGBUILD(5), PKGBUILD file format
  url: https://man.archlinux.org/man/PKGBUILD.5
  source: manpage
  kind: reference
  why: Chaque champ et chaque fonction d'une recette, y compris ce que signifient SKIP et validpgpkeys et à quoi servent $srcdir et $pkgdir. (En anglais.)
  checked: 2026-12-17
- title: makepkg(8), package build utility
  url: https://man.archlinux.org/man/makepkg.8
  source: manpage
  kind: reference
  why: Ce que fait makepkg et ses options, y compris -s, -i, -c, -r, --verifysource, --packagelist et --printsrcinfo. (En anglais.)
  checked: 2026-12-12
- title: Arch Linux Now Believes Malware Incident Under Control, Phoronix
  url: https://www.phoronix.com/news/Arch-Linux-AUR-More-Than-1500
  source: other
  kind: reference
  why: La couverture de presse de l'incident de logiciels malveillants dans l'AUR de juin 2026 tel qu'on le connaissait le 12 juin : le nombre de paquets touchés, et l'affirmation que les paquets officiels n'étaient pas concernés. (En anglais.)
  checked: 2026-12-17
- title: Reflections on Trusting Trust, Ken Thompson
  url: https://courses.csail.mit.edu/6.857/2013/files/Thompson.pdf
  source: other
  kind: detour
  why: La conférence du prix Turing de Thompson en 1984, trois pages. Sa morale est qu'on ne peut pas faire confiance à du code qu'on n'a pas entièrement créé soi-même, et elle montre pourquoi lire la recette est nécessaire mais jamais suffisant. (En anglais.)
  checked: 2026-12-09
```
