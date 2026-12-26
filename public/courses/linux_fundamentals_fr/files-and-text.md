# Travailler avec les fichiers et le texte

> Objectifs : créer, copier, déplacer et supprimer des fichiers en toute sécurité, lire des fichiers texte de plusieurs façons, et enchaîner de petits programmes avec les redirections et les tubes.

## Créer et modifier des fichiers

Quelques commandes couvrent l'essentiel du travail quotidien :

| Commande | Ce qu'elle fait |
|---|---|
| `mkdir -p a/b` | crée un répertoire, et ses parents s'ils manquent |
| `touch f` | crée un fichier vide, ou met à jour la date de modification d'un fichier existant |
| `cp src dst` | copie un fichier (`cp -r` copie un répertoire et son contenu) |
| `mv src dst` | déplace ou renomme un fichier ou un répertoire |
| `rm f` | supprime un fichier (`rm -r` supprime un répertoire et tout ce qu'il contient) |

**Il n'y a pas de corbeille derrière `rm`.** Un fichier supprimé est perdu. Avant une commande destructrice, lancez `ls` avec le même motif pour voir ce qui serait touché, et entraînez-vous dans un répertoire de travail jetable. Le laboratoire de la fin de ce chapitre reste dans `~/lab`.

## Les jokers appartiennent au shell

Avant qu'une commande ne s'exécute, le shell développe des motifs appelés **globs** : `*` correspond à n'importe quelle suite de caractères, `?` à exactement un, et `[abc]` à l'un des caractères listés. Ainsi `ls a?.txt` liste `a1.txt` et `a2.txt`, mais pas `b1.txt`. Le programme ne voit jamais l'étoile : il reçoit la liste de noms déjà développée. Mettez le motif entre guillemets (`'*.txt'`) lorsque vous voulez que ce soit le programme, et non le shell, qui l'interprète.

## Lire du texte

- `cat file` affiche un fichier entier ; avec plusieurs noms, il les concatène.
- `less file` affiche un fichier un écran à la fois : Espace avance, `b` recule, `/mot` cherche, `q` quitte.
- `head -n 2 file` et `tail -n 2 file` affichent les premières ou les dernières lignes.
- `wc -l file` compte les lignes (`-w` les mots, `-c` les octets).
- `grep word file` affiche les lignes qui contiennent un motif (`-c` les compte, `-i` ignore la casse, `-n` montre les numéros de ligne).
- `sort file` ordonne les lignes, et `uniq` fusionne les lignes répétées *adjacentes*, ce qui explique qu'on l'utilise en général après `sort`.

## Flux, redirections et tubes

Chaque programme démarre avec trois flux ouverts : l'**entrée standard** (numéro 0), la **sortie standard** (1) et l'**erreur standard** (2). Par défaut, l'entrée vient du clavier et les deux sorties vont au terminal. Le shell peut les rebrancher :

```text
command > file      écrit la sortie standard dans un fichier (en remplaçant son contenu)
command >> file     ajoute la sortie standard à la fin d'un fichier
command < file      lit l'entrée standard depuis un fichier
command 2> file     écrit l'erreur standard dans un fichier
a | b               envoie la sortie standard de a vers l'entrée standard de b
```

L'opérateur `>` **vide** un fichier existant avant d'écrire. Une erreur fréquente est d'écrire `sort data.txt > data.txt` : le shell vide le fichier avant que `sort` ne le lise, et les données sont perdues.

Le tube est ce qui rend les petits outils puissants. Les programmes qui lisent du texte sur l'entrée standard, le transforment et écrivent le résultat s'appellent des **filtres** ; `sort`, `grep`, `head` et `wc` en sont des exemples. Les tubes ont été proposés par Douglas McIlroy et installés dans Unix en 1972. Ils sont la forme pratique d'une idée de conception : écrire des programmes qui font une seule chose bien et qui coopèrent par du texte brut.

## Pratique : un petit laboratoire

Faites ceci dans un répertoire de travail jetable.

```text
$ mkdir -p ~/lab && cd ~/lab
$ printf 'banana\napple\ncherry\napple\n' > fruits.txt
$ sort fruits.txt | uniq -c
      2 apple
      1 banana
      1 cherry
$ grep -c apple fruits.txt
2
$ wc -l fruits.txt
4 fruits.txt
$ ls /nonexistent 2> errors.txt
$ cat errors.txt
ls: cannot access '/nonexistent': No such file or directory
$ echo cherry >> fruits.txt
$ wc -l < fruits.txt
5
```

La formulation exacte d'un message d'erreur peut différer selon les versions et les langues. Remarquez les deux dernières commandes : `wc -l fruits.txt` affiche le nom du fichier, alors que `wc -l < fruits.txt` ne l'affiche pas, parce que `wc` lit l'entrée standard et n'a pas de nom à afficher.

Essayez ensuite seul : comment listeriez-vous les trois lignes les plus fréquentes d'un fichier ? (Indice : `sort | uniq -c | sort -n | tail -n 3`.)

## Sur le terrain : les journaux sont du texte, les tubes sont votre microscope

La plupart des preuves sur un système sont du texte : journaux, configuration, sortie de commandes. Les filtres que vous venez d'apprendre sont les outils de tous les jours pour le lire. Voici un petit exercice sur un journal **inventé** ; les adresses viennent des plages réservées à la documentation, elles n'appartiennent donc à personne.

```text
$ printf '%s\n' \
'Dec 14 10:01 sshd: Failed password for admin from 203.0.113.7' \
'Dec 14 10:02 sshd: Failed password for root from 203.0.113.7' \
'Dec 14 10:02 sshd: Failed password for root from 198.51.100.4' \
'Dec 14 10:03 sshd: Accepted password for ana from 192.0.2.10' \
'Dec 14 10:04 sshd: Failed password for admin from 203.0.113.7' > auth.log
$ grep -c "Failed password" auth.log
4
$ grep "Failed password" auth.log | cut -d' ' -f10 | sort | uniq -c | sort -rn
      3 203.0.113.7
      1 198.51.100.4
```

Lisez le pipeline de gauche à droite : garder les échecs, extraire le dixième champ séparé par des espaces (l'adresse), trier, compter les répétitions, puis mettre le plus grand compte en premier. Vous venez de classer les sources de connexions échouées, ce qui est une vraie étape d'analyse, réalisée avec cinq petits programmes. Un vrai journal a d'autres formats : regardez donc toujours quelques lignes avant de choisir le champ.

## À retenir : fichiers et texte

- `cp`, `mv` et `rm` n'ont pas d'annulation ; vérifiez d'abord avec `ls` et entraînez-vous dans un répertoire jetable.
- Le shell développe les globs (`*`, `?`, `[...]`) avant le démarrage du programme.
- Chaque programme a une entrée, une sortie et une erreur standard (0, 1, 2) ; `>`, `>>`, `<`, `2>` et `|` les rebranchent.
- `>` vide d'abord un fichier existant : ne redirigez donc jamais la sortie d'une commande vers son propre fichier d'entrée.
- Les filtres comme `sort`, `uniq`, `grep`, `head` et `wc` se combinent par des tubes en tâches plus grandes.
- Analyser un journal est la même compétence : filtrer les lignes, extraire un champ, trier, compter.

```quiz
Que liste `ls a?.txt` lorsque le répertoire contient a1.txt, a2.txt, ab12.txt et b1.txt ?
- [ ] Les quatre fichiers
- [x] a1.txt et a2.txt
- [ ] Seulement ab12.txt
> `?` correspond à exactement un caractère, donc `a?.txt` correspond à a1.txt et a2.txt, mais pas à ab12.txt (deux caractères) ni à b1.txt (commence par b).
```

```quiz
Pourquoi `sort data.txt > data.txt` est-il une erreur ?
- [ ] `sort` ne peut pas lire un fichier deux fois
- [x] Le shell vide data.txt avant que sort ne le lise, donc les données sont perdues
- [ ] `>` ajoute à la fin, donc le fichier contiendrait deux fois son contenu
> `>` vide la cible au moment où le shell met en place la redirection, avant l'exécution du programme. Utilisez un autre fichier de sortie, puis renommez-le.
```

```quiz
Que fait `command 2> errors.txt` ?
- [ ] Redirige la sortie standard vers errors.txt
- [x] Redirige l'erreur standard vers errors.txt
- [ ] Lance la commande deux fois
> Le nombre avant `>` choisit le flux : 1 est la sortie standard (par défaut) et 2 l'erreur standard.
```

```quiz
Pourquoi `uniq` s'utilise-t-il normalement après `sort` ?
- [x] Parce qu'il ne fusionne que les lignes identiques qui sont côte à côte
- [ ] Parce qu'il a besoin d'un fichier trié pour l'ouvrir
- [ ] Parce que sort supprime les espaces que uniq ne sait pas lire
> `uniq` compare chaque ligne à la précédente. Le tri place les lignes identiques côte à côte, si bien qu'elles sont comptées ou fusionnées.
```

```flashcard
Quelle est la différence entre `>` et `>>` ?
---
`>` remplace le contenu du fichier ; `>>` ajoute à la fin du fichier.
```

```flashcard
Qu'est-ce qu'un filtre ? Citez-en trois.
---
Un programme qui lit du texte sur l'entrée standard, le transforme et l'écrit sur la sortie standard, de sorte qu'il peut prendre place dans un tube. Par exemple `sort`, `grep`, `head` et `wc`.
```

```explain
Avec vos propres mots : que fait le tube `|`, et pourquoi rend-il de petits programmes plus utiles qu'un seul gros programme ?
---
Le tube relie la sortie standard d'un programme à l'entrée standard du suivant, si bien que les données passent de l'un à l'autre sans fichier temporaire. Il permet d'assembler un nouvel outil à partir de petits programmes qui font chacun une seule chose bien, comme trier, compter et filtrer, au lieu d'avoir besoin d'un gros programme qui fait tous les travaux.
```

```resources
- title: GNU Coreutils manual
  url: https://www.gnu.org/software/coreutils/manual/coreutils.html
  source: other
  kind: reference
  why: Le manuel officiel de cp, mv, sort, uniq, wc, head et des autres outils de base ; son chapitre sur les options communes explique --help, --version et le -- isolé qui termine les options. (En anglais.)
  checked: 2026-12-14
- title: The Linux Command Line, by William Shotts
  url: https://www.linuxcommand.org/tlcl.php
  source: book
  kind: tutorial
  why: Ses chapitres sur la manipulation des fichiers et sur les redirections donnent beaucoup d'autres exercices sur exactement cette matière. (En anglais.)
  checked: 2026-12-14
- title: Unix philosophy
  url: https://en.wikipedia.org/wiki/Unix_philosophy
  source: wikipedia
  kind: detour
  why: D'où viennent « faire une seule chose bien » et « coopérer par des flux de texte », avec la citation de Pike et Kernighan sur les relations entre programmes. (En anglais.)
  checked: 2026-12-14
```
