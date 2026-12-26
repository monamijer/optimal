# Automatiser son travail : les scripts shell

> Objectifs : écrire un petit script qui s'exécute tout seul, lire et utiliser les codes de sortie, mettre les variables entre guillemets pour que les noms avec des espaces survivent, tester des conditions, parcourir des arguments en boucle, et laisser un analyseur statique vérifier ce que vous avez écrit.

Vous tapez déjà les commandes une à une. Un **script shell** est ce même ensemble de commandes enregistré dans un fichier, pour pouvoir le relancer, le lancer sur de nombreuses machines et le transmettre à quelqu'un d'autre. Pour ceux qui défendent ou évaluent des systèmes, c'est l'outil de tous les jours : tout ce que contiennent les chapitres précédents devient reproductible une fois mis dans un script. Le seul piège est qu'un script fait exactement ce qu'il dit, y compris la mauvaise chose ; ce chapitre porte donc autant sur la façon d'échouer sans danger que sur la syntaxe.

## Un script est un fichier avec une première ligne

```bash
#!/usr/bin/env bash
# Salue les noms passés en arguments.
set -u
if [ "$#" -eq 0 ]; then
  echo "usage: $0 NAME..." >&2
  exit 2
fi
for name in "$@"; do
  echo "hello, $name"
done
```

La première ligne, `#!` suivi d'un programme, est le **shebang** (aussi appelé hashbang). Quand vous lancez un fichier exécutable qui commence par elle, le système démarre l'interpréteur nommé et lui passe le chemin du script ; l'interpréteur lui-même traite cette ligne comme un commentaire, puisque `#` en commence un. Les deux octets de `#!` jouent le rôle de nombre magique qui indique au `exec` du noyau que le fichier est un script. Si vous lancez le script en nommant vous-même l'interpréteur (`bash hello.sh`), la ligne n'est jamais lue.

`#!/usr/bin/env bash` demande à `env` de trouver `bash` dans votre `PATH`. C'est pratique quand l'interpréteur se trouve à des endroits différents selon les systèmes, mais ce n'est pas universel (quelques systèmes n'ont que `/bin/env`) et certains déconseillent cette forme dans les logiciels empaquetés, parce qu'elle fait confiance au `PATH` de l'utilisateur, quel qu'il soit. Un chemin fixe comme `#!/bin/bash` a le compromis inverse. Enregistrez le fichier sous `hello.sh` et donnez-lui la permission d'exécution rencontrée au chapitre 5 :

```text
$ ./hello.sh ana
bash: ./hello.sh: Permission denied
$ chmod +x hello.sh
$ ./hello.sh ana "Jean Paul"
hello, ana
hello, Jean Paul
```

## Le code de sortie : comment les commandes répondent

Chaque commande se termine par un **code de sortie** (*exit status*), un nombre de 0 à 255 qu'elle renvoie à celui qui l'a lancée. Par convention, `0` signifie le succès et tout le reste un échec, et le script ci-dessus utilise `exit 2` pour « mauvaise utilisation ». Le paramètre spécial `$?` contient le code de la dernière commande. Trois valeurs viennent du shell lui-même :

- **127** : la commande n'a pas été trouvée.
- **126** : la commande a été trouvée mais n'est pas exécutable (le `Permission denied` ci-dessus).
- **128 + n** : la commande a été terminée par le signal *n*. Un processus arrêté par `kill -TERM` (signal 15, chapitre 6) rapporte 143.

```text
$ nosuchcmd; echo $?
127
$ ./hello.sh; echo $?
usage: ./hello.sh NAME...
2
```

Le code pilote le flux de contrôle. Dans `command1 && command2`, `command2` s'exécute si, et seulement si, `command1` a renvoyé zéro ; avec `||`, elle ne s'exécute que si la première a échoué. Un `if` exécute ses commandes de test et prend la branche `then` quand leur code est zéro. Le test lui-même n'est qu'une commande :

```text
$ false && echo A || echo B
B
$ if grep -q ssh /etc/services; then echo "known"; fi
```

## Variables, arguments et guillemets

`name=value` définit une variable, sans espace autour du `=`, et `$name` la lit. Les arguments arrivent sous forme de **paramètres positionnels** : `$0` est le nom du script, `$1`, `$2`... sont les arguments, `$#` est leur nombre, et `"$@"` se développe en chaque argument comme un mot séparé. `${name:-fallback}` donne `fallback` quand `name` n'est pas défini ou est vide, ce qui est une façon peu coûteuse d'offrir des valeurs par défaut.

Les **guillemets** sont l'endroit où naissent la plupart des bogues et des failles de scripts. Les guillemets doubles gardent la valeur littérale de tout ce qu'ils contiennent, sauf `$`, les apostrophes inverses et les barres obliques inverses, donc `"$name"` reste un seul mot même s'il contient des espaces. Sans guillemets, le shell découpe la valeur en mots et y développe les jokers. Essayez avec un fichier appelé `two words.txt` :

```text
$ for f in $(ls *.txt); do echo "<$f>"; done
<data.txt>
<two>
<words.txt>
$ for f in *.txt; do echo "<$f>"; done
<data.txt>
<two words.txt>
```

La première boucle a coupé un fichier en deux. La seconde laisse le shell développer lui-même le motif et garde les noms entiers. La règle qui en découle : mettez entre guillemets toute variable que vous développez (`"$var"`, `"$@"`) sauf si vous voulez le découpage, et bouclez sur des motifs, jamais sur la sortie de `ls`.

## Tests, conditions et boucles

`[ ... ]` (la commande `test`) et `[[ ... ]]` évaluent une condition et renvoient un code. Les espaces autour de chaque élément comptent : `[ -f "$file" ]` fonctionne, `[[ $x==0 ]]` est toujours vrai, parce que sans espaces c'est une seule chaîne non vide. `help test` liste les opérateurs ; les plus courants sont :

```text
[ -f FILE ]    existe et est un fichier ordinaire
[ -d FILE ]    existe et est un répertoire
[ -z STRING ]  la chaîne est vide
[ "$a" = "$b" ]   les chaînes sont égales      [ "$n" -eq 3 ]   les entiers sont égaux
```

Dans `[[ ]]`, `=` et `==` sont identiques, et `<` et `>` comparent les chaînes selon la locale courante. Utilisez `-eq`, `-lt` et leurs semblables pour les nombres. Deux boucles couvrent la plupart des besoins. `for name in words...; do ...; done` s'exécute une fois par mot, et sans `in` une fois par paramètre positionnel. `while command; do ...; done` répète tant que la commande réussit :

```bash
while read -r line; do
  echo "line: $line"
done < /etc/hostname
```

## Échouer sans danger

Par défaut, un script continue après une erreur, et c'est ainsi qu'un `cd` raté se transforme en `rm` dans le mauvais répertoire. Trois réglages changent cela, et le manuel de Bash décrit chacun dans son entrée sur la commande interne `set` :

- `set -u` traite une variable non définie comme une erreur lorsqu'elle est développée, de sorte qu'une faute de frappe dans un nom arrête le script au lieu de se développer en rien : `bash: line 1: undefined_var: unbound variable`.
- `set -e` fait quitter le shell immédiatement quand un pipeline renvoie un code non nul. Lisez son entrée complète avant de vous y fier ; elle a des conditions, et elle ne remplacera pas la vérification des codes qui comptent.
- `set -o pipefail` fait du code d'un pipeline le dernier code non nul de l'une de ses commandes, au lieu du seul code de sa dernière commande.

```text
$ bash -c 'false | true; echo "without pipefail: $?"'
without pipefail: 0
$ bash -c 'set -o pipefail; false | true; echo "with pipefail: $?"'
with pipefail: 1
```

**ShellCheck** attrape beaucoup de ces erreurs avant que vous n'exécutiez quoi que ce soit. C'est un outil d'analyse statique qui donne des avertissements et des suggestions pour les scripts bash et sh : lancez `shellcheck yourscript` dans un terminal, dans une intégration d'éditeur ou dans une chaîne de compilation. Il est empaqueté pour apt, pacman, emerge, dnf, zypper et Nix, entre autres. Sur les pièges ci-dessus, il dit :

```text
$ shellcheck bad.sh
SC2045 (error): Iterating over ls output is fragile. Use globs.
SC2077 (error): You need spaces around the comparison operator.
```

Traitez sa sortie comme celle d'un relecteur qui ne se fatigue jamais : lisez chaque message et corrigez la cause plutôt que de le faire taire.

## D'où s'exécutent les scripts : `PATH`

Vous avez tapé `./hello.sh` avec un chemin. Un `hello.sh` seul est cherché dans les répertoires de votre variable `PATH`, une liste séparée par des deux-points. Voyez la vôtre avec `echo "$PATH" | tr ':' '\n'`, et demandez où se trouve une commande avec `command -v NAME`. Le répertoire courant n'est en général pas dans la liste, donc un script qui s'y trouve doit être appelé avec `./`. C'est bon pour la sécurité : cela empêche un fichier hostile, nommé comme une commande courante, de s'exécuter par accident dans un répertoire que vous visitez. Pour lancer vos propres scripts par leur nom, mettez-les dans un répertoire comme `~/bin` et ajoutez-le à `PATH`.

## Pratique : votre premier script

```text
$ mkdir -p ~/lab && cd ~/lab
$ nano hello.sh                     # collez le script du début de ce chapitre
$ ./hello.sh ana                    # échoue : pas encore de permission d'exécution
$ echo $?                           # 126
$ chmod +x hello.sh
$ ./hello.sh ana "Jean Paul"        # deux lignes, le nom avec espace est intact
$ ./hello.sh; echo $?               # message d'utilisation et 2
$ shellcheck hello.sh               # pas de sortie : aucun constat
$ echo "$PATH" | tr ':' '\n' | grep -c '^\.$'    # 0 si « . » n'est pas dans votre PATH
```

Cassez-le ensuite exprès : retirez les guillemets autour de `$name` et de `"$@"`, lancez-le avec `"Jean Paul"`, et observez la différence. Relancez `shellcheck` et lisez ce qu'il dit.

## Sur le terrain : un script qui vous audite

Le chapitre 10 s'est terminé par une revue des ports en écoute. Transformez-la en script pour pouvoir la lancer chaque semaine et comparer. Enregistrez ceci sous `~/lab/audit.sh` :

```bash
#!/usr/bin/env bash
# Ajoute à la fiche machine le nombre de sockets ouvertes sur toutes les adresses IPv4.
set -u
card="${1:-$HOME/lab/machine-card.txt}"
exposed=$(ss -tuln | grep -c '0\.0\.0\.0:')
echo "listening on all IPv4 addresses: $exposed" >> "$card"
if [ "$exposed" -gt 0 ]; then
  echo "warning: $exposed socket(s) listen on 0.0.0.0" >&2
  exit 1
fi
```

Rendez-le exécutable, lancez-le, et vérifiez `echo $?` et la dernière ligne de la fiche. Démarrez un écouteur jetable dans un autre terminal (`python3 -m http.server 8000 --bind 0.0.0.0`), relancez le script, et regardez le compte monter de un. Remarquez ce que le script fait bien : il met entre guillemets chaque développement, lit sa valeur par défaut avec `${1:-...}`, envoie son avertissement sur l'erreur standard, et rend compte par son code de sortie, de sorte qu'un autre script ou un ordonnanceur peut agir. Lancez `shellcheck` dessus avant de lui faire confiance. Ne le lancez que sur votre propre machine ou machine virtuelle.

## À retenir : les scripts shell

- Un script est un fichier exécutable dont la première ligne, le shebang, nomme son interpréteur ; lancé par `bash fichier`, la ligne est ignorée.
- Un code de sortie est 0 pour le succès ; 126 signifie trouvé mais non exécutable, 127 introuvable, 128+n tué par le signal n. `$?` contient le dernier.
- `&&` et `||` se branchent sur le code de sortie, tout comme `if`.
- Mettez les développements entre guillemets (`"$var"`, `"$@"`), bouclez sur des globs plutôt que sur la sortie de `ls`, et donnez ses espaces à `[ ]`.
- `set -u`, `set -o pipefail` et une lecture attentive de `set -e` font échouer les scripts bruyamment au lieu de continuer.
- ShellCheck lit votre script comme un relecteur ; lancez-le à chaque fois.
- `PATH` liste les endroits où sont cherchés les noms de commandes simples ; le répertoire courant n'y est en général pas.

```quiz
Une commande rapporte le code de sortie 127. Qu'est-ce que cela signifie ?
- [ ] Elle a été tuée par un signal
- [x] Le shell n'a pas trouvé la commande
- [ ] Elle a été trouvée mais n'est pas exécutable
> 127 est le code d'une commande introuvable, 126 celui d'une commande trouvée mais non exécutable, et 128+n celui d'une commande terminée par le signal n.
```

```quiz
Un fichier appelé `two words.txt` est coupé en `two` et `words.txt` par `for f in $(ls *.txt)`. Quel changement règle le problème ?
- [ ] Ajouter `set -e` en haut du script
- [x] Boucler sur le motif lui-même : `for f in *.txt`, et mettre `"$f"` entre guillemets quand on l'utilise
- [ ] Utiliser `[[ ]]` au lieu de `[ ]`
> Une substitution de commande sans guillemets est découpée en mots, ce qui casse les noms qui contiennent des espaces. Laisser le shell développer le motif garde chaque nom de fichier en un seul mot.
```

```quiz
Dans `build && deploy`, quand `deploy` s'exécute-t-il ?
- [ ] Toujours, après la fin de `build`
- [ ] Seulement quand `build` échoue
- [x] Seulement quand `build` renvoie le code de sortie zéro
> Avec `&&`, la seconde commande s'exécute si, et seulement si, la première renvoie zéro. Avec `||`, elle ne s'exécute que si la première a échoué.
```

```quiz
`./hello.sh` affiche `Permission denied` et `echo $?` montre 126. Qu'est-ce qui manque ?
- [ ] Une ligne shebang
- [x] La permission d'exécution, par exemple `chmod +x hello.sh`
- [ ] Le répertoire dans votre `PATH`
> 126 signifie que la commande a été trouvée mais n'est pas exécutable. Sans la permission, lancer `bash hello.sh` fonctionnerait, parce que le fichier n'est alors que des données pour bash.
```

```flashcard
Que signifient les codes de sortie 0, 126, 127 et 143 ?
---
0 est le succès. 126 signifie que la commande a été trouvée mais n'est pas exécutable, 127 qu'elle n'a pas été trouvée. 143 vaut 128+15, une commande terminée par le signal 15 (TERM).
```

```flashcard
Que changent `set -u` et `set -o pipefail` ?
---
`set -u` fait de l'expansion d'une variable non définie une erreur au lieu d'utiliser silencieusement une chaîne vide. `set -o pipefail` fait du code d'un pipeline le dernier code non nul de l'une de ses commandes, pas seulement de la dernière.
```

```explain
Avec vos propres mots : pourquoi les guillemets et la vérification des codes de sortie sont-ils au cœur d'un script shell sûr ?
---
Le shell découpe les valeurs sans guillemets en mots et y développe les jokers, donc une variable sans guillemets peut devenir plusieurs arguments ou aucun, et un nom avec une espace devient deux noms. Un script continue aussi après les erreurs par défaut, si bien qu'un échec non vérifié peut mener à l'exécution d'une commande dangereuse au mauvais endroit. Mettre entre guillemets chaque développement et agir sur les codes de sortie (avec set -u, pipefail et des tests if explicites) fait faire au script ce qu'il dit sur les données qu'il reçoit vraiment, et le fait s'arrêter bruyamment quand quelque chose ne va pas.
```

```resources
- title: Bash Reference Manual
  url: https://www.gnu.org/software/bash/manual/bash.html
  source: other
  kind: reference
  why: Le texte de référence sur le code de sortie, les constructions conditionnelles et de boucle, les guillemets, l'expansion des paramètres et la commande interne set. Servez-vous de la table des matières ; les sections citées dans ce chapitre sont courtes. (En anglais.)
  checked: 2026-12-16
- title: ShellCheck, a static analysis tool for shell scripts
  url: https://chromium.googlesource.com/chromiumos/third_party/shellcheck/+/HEAD/README.md
  source: other
  kind: tutorial
  why: Ce que vérifie ShellCheck, comment le lancer dans un terminal, un éditeur ou une CI, la liste des gestionnaires de paquets qui le fournissent et une galerie d'erreurs courantes. C'est le miroir ChromiumOS du README du projet. (En anglais.)
  checked: 2026-12-16
- title: Debian Reference
  url: https://www.debian.org/doc/manuals/debian-reference/index.en.html
  source: other
  kind: reference
  why: Le chapitre 12 traite de la programmation sous Debian, y compris les scripts shell ; utile sur toute distribution pour les parties propres au shell. (En anglais.)
  checked: 2026-12-16
- title: Shebang (Unix)
  url: https://en.wikipedia.org/wiki/Shebang_(Unix)
  source: wikipedia
  kind: detour
  why: Comment Dennis Ritchie a ajouté le mécanisme `#!` à la Version 8 d'Unix en janvier 1980, pourquoi il n'a jamais reçu de vrai nom, et pourquoi les chemins d'interpréteur posent des problèmes de portabilité. (En anglais.)
  checked: 2026-12-16
```
