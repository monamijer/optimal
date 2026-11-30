# Démarrer : compiler son premier programme

> Objectifs : installer un compilateur C, transformer un fichier texte en programme qui tourne, et lire les messages du compilateur sans crainte.

## Pourquoi ce cours commence par la machine

Vous allez écrire très peu de code dans ce chapitre. Le but est de voir, une fois, tout le trajet d'un fichier texte jusqu'à un programme, parce que tout le reste du cours s'appuie dessus.

Le C est le langage des couches sur lesquelles tout le reste est construit :

- **Linux**, le noyau qui fait tourner la plupart des serveurs et tous les téléphones Android, est écrit en grande partie en C.
- **CPython**, le programme qui exécute votre code Python, est écrit en C.
- **SQLite**, **Redis** et **Git** sont écrits en C.
- Les compilateurs, les bases de données, les piles réseau et le micrologiciel des petits appareils sont, pour une large part, du C.

Apprendre le C, ce n'est pas apprendre un vieux langage. C'est apprendre ce que fait la machine quand les autres langages disent « appelle simplement cette fonction ».

## Un peu d'histoire

Le C a été conçu par Dennis Ritchie aux Bell Labs au début des années 1970, pour que le système Unix puisse être réécrit dans un langage plus facile à porter que l'assembleur. Cette décision explique pourquoi Unix s'est répandu sur des machines très différentes, et pourquoi le C et Unix ont grandi ensemble. En 1978, Brian Kernighan et Dennis Ritchie publient *The C Programming Language* ; pendant des années, ce livre *était* la définition du langage, d'où l'expression « C K&R ».

Le langage a ensuite été normalisé : ANSI C en 1989, ISO C en 1990, puis des révisions appelées C99, C11, C17 et C23. Ce cours enseigne le C qu'on écrit aujourd'hui, et vous dit quand une chose vient de l'ancien temps.

## Du texte au programme

Un compilateur est un traducteur. Quand vous le lancez, quatre choses se passent dans l'ordre :

1. **Préprocesseur.** Les lignes qui commencent par `#` sont traitées : `#include <stdio.h>` colle le contenu de cet en-tête dans votre fichier.
2. **Compilation.** Ton C est traduit en assembleur, les instructions de votre processeur, sous forme de texte.
3. **Assemblage.** L'assembleur devient du code machine dans un *fichier objet*.
4. **Édition de liens.** Les fichiers objets et le code des bibliothèques (la partie de `printf` qui affiche vraiment) sont réunis en un seul exécutable.

Pensez à la construction d'une maison : le plan, c'est votre code ; le compilateur le transforme en briques ; l'éditeur de liens assemble les briques et les pièces standard (portes, tuyaux) en un bâtiment fini.

## Votre premier programme

Enregistrez ceci sous `hello.c` :

```c
#include <stdio.h>

int main(void)
{
    printf("Hello, world\n");
    return 0;
}
```

Compilez et lancez-le dans un terminal (Linux, macOS, ou Windows avec WSL ou MSYS2) :

```text
gcc -std=c17 -Wall -Wextra hello.c -o hello
./hello
```

Les options comptent :

- `-std=c17` demande une version précise du langage.
- `-Wall -Wextra` activent les avertissements. Un avertissement, c'est le compilateur qui dit « c'est légal, mais c'est probablement une erreur ». Traitez-en chacun comme un rapport de bug.
- `-o hello` donne un nom au programme.

`main` est l'endroit où le programme démarre. Sa valeur de retour est le **code de sortie** : `0` veut dire succès, toute autre valeur veut dire échec. Ce n'est pas un rituel : les scripts shell, `make` et tous les outils qui lancent votre programme lisent ce nombre.

## Voir les quatre étapes soi-même

Vous pouvez arrêter le compilateur après chaque étape :

```text
gcc -E hello.c    # préprocesseur seul : affiche votre fichier avec stdio.h collé dedans
gcc -S hello.c    # compilation seule : écrit hello.s, l'assembleur
gcc -c hello.c    # compilation et assemblage : écrit hello.o
gcc hello.o -o hello    # édition de liens
```

Ouvrez `hello.s` dans un éditeur. Il n'y a pas de magie : quelques dizaines de lignes qui déplacent des nombres entre les registres du processeur et appellent `printf`.

## Lire les messages d'erreur

Un message donne un fichier, une ligne et une plainte. Par exemple, si vous oubliez le point-virgule après `printf(...)`, GCC affiche quelque chose comme :

```text
hello.c:5:5: error: expected ';' before 'return'
```

Trois habitudes aident plus que n'importe quelle astuce :

- Corrigez seulement la **première** erreur, puis recompile. Les suivantes sont souvent des conséquences de la première.
- Regardez la ligne *avant* celle indiquée : un `;` manquant est remarqué à la ligne suivante.
- Lisez les avertissements. `-Wall` vous signalera une variable inutilisée, un `return` oublié, ou un format de `printf` qui ne correspond pas à son argument.

Les mots exacts changent d'un compilateur et d'une version à l'autre ; la structure (fichier, ligne, plainte) ne change pas.

## Quelle version du C ?

Les vrais projets fixent une version avec `-std=`. Ce cours prend le C17 comme base parce qu'il est pris en charge partout, et ne mentionne des nouveautés du C23 que lorsqu'elles simplifient quelque chose. Quand un chapitre montre une vieille habitude du livre (comme déclarer toutes les variables en haut d'une fonction), il dit ce que fait le code moderne à la place.

## Pratique : le trajet du texte au programme

```exercise
Laquelle des quatre étapes remplace la ligne `#include <stdio.h>` par le contenu de cet en-tête ? Répondez par un seul mot.
--- answer
préprocesseur
preprocesseur
préprocessing
preprocessing
--- explain
Le préprocesseur traite toutes les lignes qui commencent par # avant que le compilateur proprement dit voie le code.
--- hint
Elle a lieu avant la compilation elle-même.
```


```exercise
Un programme se termine par `return 0;` dans `main`. Quel code de sortie reçoit le shell ? Répondez par le nombre.
--- answer
0
--- explain
Par convention, 0 veut dire succès ; toute autre valeur signale une erreur aux scripts et aux outils.
--- hint
Le succès a la plus petite valeur possible.
```


## À retenir : démarrer

- Le C est sous Linux, l'interpréteur de Python, les bases de données et les compilateurs : c'est pour cela qu'il vaut la peine d'être appris.
- Compiler, ce sont quatre étapes : préprocesseur, compilation, assemblage, édition de liens.
- Compilez toujours avec les avertissements (`-Wall -Wextra`) et une version du langage (`-std=c17`).
- `main` renvoie un code de sortie : 0 veut dire succès.
- Corrigez d'abord la première erreur ; lisez la ligne avant celle indiquée.

```quiz
Dans quel ordre la chaîne de compilation traite-t-elle votre fichier ?
- [ ] Édition de liens, compilation, préprocesseur, assemblage
- [x] Préprocesseur, compilation, assemblage, édition de liens
- [ ] Compilation, préprocesseur, édition de liens, assemblage
- [ ] Assemblage, préprocesseur, compilation, édition de liens
> Le texte est prétraité, traduit en assembleur, assemblé en fichier objet, puis lié au code des bibliothèques.
```

```quiz
Que fait l'option `-Wall -Wextra` ?
- [ ] Elle rend le programme plus rapide
- [x] Elle active des avertissements sur du code légal mais probablement faux
- [ ] Elle arrête le compilateur après la première étape
- [ ] Elle choisit la version du C
> Les avertissements n'arrêtent pas la compilation, mais chacun désigne un bug probable.
```

```quiz
Un script lance votre programme et vérifie s'il a réussi. Que lit-il ?
- [ ] Le texte affiché par `printf`
- [ ] Le nom du fichier
- [x] Le code de sortie renvoyé par `main`
- [ ] La taille de l'exécutable
> 0 veut dire succès ; toute autre valeur veut dire échec. Les outils en dépendent.
```

```quiz
Le compilateur signale dix erreurs. Que devez-vous faire d'abord ?
- [ ] Corriger la dernière
- [x] Corriger la première et recompiler
- [ ] Supprimer le fichier et recommencer
- [ ] Les ignorer et lancer le programme
> Les erreurs suivantes sont souvent des conséquences de la première : une correction peut faire disparaître beaucoup de messages.
```
