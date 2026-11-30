# Visite guidée du C

> Objectifs : lire et écrire de petits programmes C complets, et voir pourquoi `cat`, `wc` et `grep` sont construits avec les mêmes quelques idées.

## Pourquoi une visite d'abord

Ce chapitre montre tout le langage en miniature : variables, boucles, fonctions, tableaux et lecture de caractères. Chaque idée reviendra plus tard avec ses détails. Pour l'instant, le but est une impression : avec une trentaine de lignes, on construit déjà des outils que de vrais systèmes utilisent.

## Variables et arithmétique

Une variable est une boîte nommée en mémoire qui contient une valeur d'un seul type. Un compilateur fait la même chose avec *votre* programme : il garde une table qui associe chaque nom à un type et à un emplacement en mémoire. Quand vous déclarez `int seconds`, vous remplissez cette table.

```c
#include <stdio.h>

int main(void)
{
    int seconds = 7384;
    int hours = seconds / 3600;
    int minutes = (seconds % 3600) / 60;
    int rest = seconds % 60;

    printf("%d s = %d h %d min %d s\n", seconds, hours, minutes, rest);
    return 0;
}
```

`/` sur deux entiers divise et abandonne la partie décimale ; `%` donne le reste. Ce couple sert à calculer les horloges, les calendriers et la disposition des données sur un disque.

## Boucles et constantes symboliques

```c
#include <stdio.h>

#define LIMIT 5

int main(void)
{
    for (int i = 1; i <= LIMIT; i++)
        printf("%d squared is %d\n", i, i * i);
    return 0;
}
```

`for (départ; condition; pas)` répète tant que la condition est vraie. `#define LIMIT 5` donne un nom à un nombre : changer la taille de la table revient à changer une seule ligne, et le lecteur voit *pourquoi* ce 5 est là.

## Caractères en entrée, caractères en sortie

Le programme le plus simple qui lit une entrée la recopie en sortie, un caractère à la fois :

```c
#include <stdio.h>

int main(void)
{
    int c;                       /* int, pas char : voir plus bas */
    while ((c = getchar()) != EOF)
        putchar(c);
    return 0;
}
```

`getchar` renvoie le caractère suivant de l'entrée, ou la valeur spéciale `EOF` quand l'entrée se termine. Elle renvoie un `int` parce que `EOF` doit être différent de tout vrai caractère, et un `char` n'a pas de place pour une valeur de plus.

Cette petite boucle est au cœur d'une idée célèbre. Un programme Unix qui lit des caractères sur son entrée et en écrit sur sa sortie peut être branché sur un autre avec le tube `|`. Les tubes sont apparus dans Unix au début des années 1970 et c'est la raison pour laquelle de petits outils se combinent si bien : `cat` recopie, `wc` compte, `grep` filtre, et aucun ne connaît les autres.

## Compter : un petit `wc`

Ajoutez quelques compteurs et la boucle de copie devient un outil de comptage :

```c
#include <stdio.h>

int main(void)
{
    int c;
    long chars = 0, lines = 0;

    while ((c = getchar()) != EOF) {
        chars++;
        if (c == '\n')
            lines++;
    }
    printf("%ld characters, %ld lines\n", chars, lines);
    return 0;
}
```

Les mots sont plus difficiles : il faut se souvenir si le caractère précédent était dans un mot. Une variable qui retient une situation est un *état*, et un programme qui passe d'un état à un autre est une machine à états. Les analyseurs lexicaux, les analyseurs de protocoles réseau et le `wc` de votre ordinateur fonctionnent tous ainsi.

Le coût est facile à énoncer : le programme lit chaque caractère une fois, donc doubler l'entrée double le travail. C'est un temps linéaire, O(n) ; voir [Algorithmes : pourquoi mesurer la complexité](/courses/algorithms#pourquoi-mesurer-la-complexite).

## Tableaux

Un tableau est une rangée de boîtes du même type, côte à côte. Compter combien de fois chaque chiffre apparaît dans l'entrée :

```c
#include <stdio.h>

int main(void)
{
    int c, counts[10] = {0};

    while ((c = getchar()) != EOF)
        if (c >= '0' && c <= '9')
            counts[c - '0']++;

    for (int d = 0; d < 10; d++)
        printf("%d: %d\n", d, counts[d]);
    return 0;
}
```

`c - '0'` transforme le caractère `'7'` en nombre 7, parce que les chiffres ont des codes consécutifs. Remarquez que ce programme ne vérifie jamais lui-même que `d` reste dans `0..9` : le C ne vous empêchera pas d'écrire en dehors d'un tableau. Le fonctionnement des tableaux en mémoire, et ce que cela coûte, est le sujet de [Algorithmes : travailler avec les tableaux](/courses/algorithms#quest-ce-quun-tableau).

## Fonctions

Une fonction donne un nom à un morceau de travail et permet de le réutiliser :

```c
int power(int base, int n)
{
    int result = 1;
    for (int i = 0; i < n; i++)
        result *= base;
    return result;
}
```

Le C passe les arguments **par valeur** : la fonction reçoit des *copies*. Si `power` modifiait `n`, la variable de l'appelant resterait la même. C'est une protection, et dans un chapitre ultérieur vous verrez comment donner à une fonction l'*adresse* d'une variable quand vous voulez vraiment qu'elle la modifie.

## Les chaînes sont des tableaux de caractères

Une chaîne en C est un tableau de `char` qui se termine par le caractère `'\0'` (la valeur zéro). Il n'existe pas de type chaîne séparé : une fonction qui veut savoir où une chaîne se termine parcourt le tableau jusqu'à trouver le zéro.

```c
int length(const char s[])
{
    int i = 0;
    while (s[i] != '\0')
        i++;
    return i;
}
```

Oubliez le zéro final et une fonction continuera à lire une mémoire qui n'est pas la vôtre. De nombreuses failles de sécurité réelles commencent exactement ainsi.

## Variables externes et portée

Une variable déclarée dans une fonction n'existe que là. Une variable déclarée en dehors de toute fonction est visible dans tout le fichier (et, avec précaution, dans d'autres). Les variables globales sont pratiques et dangereuses : n'importe quelle fonction peut les modifier, donc on ne peut pas comprendre une fonction sans lire les autres. Préférez passer les valeurs en entrée et en sortie.

## MiniBase, étape 1 : une invite qui écoute

À partir d'ici, le cours construit **MiniBase**, une petite base de données clé-valeur. Sa première version lit seulement des commandes, une par ligne, et répète ce qu'elle a compris :

```c
#include <stdio.h>

#define MAXLINE 256

int main(void)
{
    char line[MAXLINE];
    int count = 0;

    printf("minibase> ");
    while (fgets(line, sizeof line, stdin) != NULL) {
        count++;
        printf("command %d: %s", count, line);
        printf("minibase> ");
    }
    printf("\nbye after %d commands\n", count);
    return 0;
}
```

Vous reconnaissez la forme : lire une ligne, agir, recommencer. C'est la forme d'un shell, d'un client SQL et de la ligne de commande de Redis. Chaque chapitre suivant ajoute une capacité à cette boucle.

## Pratique : suivre le programme à la main

```exercise
Qu'affiche ce fragment ? Répondez par les chiffres seulement : `for (int i = 0; i < 4; i++) printf("%d", i * 2);`
--- answer
0246
--- explain
i prend les valeurs 0, 1, 2, 3 : le programme affiche donc 0, 2, 4 et 6 sans rien entre eux.
--- hint
La boucle s'arrête avant que i atteigne 4.
```


```exercise
Une fonction reçoit un paramètre `int` nommé `n`, lui ajoute 1, puis se termine. La variable de l'appelant valait 7 avant l'appel. Quelle est sa valeur après l'appel ? Répondez par le nombre.
--- answer
7
--- explain
Les arguments sont passés par valeur : la fonction a modifié sa propre copie.
--- hint
La fonction a-t-elle la variable de l'appelant, ou une copie ?
```


```exercise
De combien d'éléments `char` le tableau a-t-il besoin pour stocker la chaîne "C" (la lettre et tout ce qu'exige une chaîne) ? Répondez par le nombre.
--- answer
2
--- explain
Un élément pour la lettre et un pour le '\0' final.
--- hint
Les chaînes se terminent par un caractère spécial.
```


## À retenir : visite guidée

- Un programme, c'est des variables, des boucles, des fonctions et des tableaux ; avec eux on écrit déjà `cat`, `wc` et une boucle de base de données.
- `getchar` renvoie un `int` pour que `EOF` puisse différer de tout caractère.
- Les programmes qui lisent et écrivent des caractères peuvent être chaînés avec des tubes.
- Les arguments sont passés par valeur ; une chaîne est un tableau de `char` qui finit par `'\0'`.
- Le C ne vérifie pas les bornes des tableaux. Cette liberté est la raison pour laquelle vous devez le faire.

```quiz
Pourquoi `getchar` renvoie-t-elle un `int` et non un `char` ?
- [ ] Parce que les caractères sont plus grands que les entiers
- [x] Parce que EOF doit être une valeur qu'aucun vrai caractère ne peut avoir
- [ ] Parce que `char` ne peut pas contenir de lettres
- [ ] Parce que c'est plus rapide
> Un char n'a pas de valeur en réserve ; un int a la place de EOF en plus de tous les caractères.
```

```quiz
Que donne `7384 % 3600` ?
- [ ] 2
- [x] 184
- [ ] 7384
- [ ] 3784
> 7384 = 2 × 3600 + 184, et % renvoie le reste.
```

```quiz
Une fonction reçoit un paramètre `int` et le modifie. Qu'arrive-t-il à la variable de l'appelant ?
- [x] Rien : la fonction travaille sur une copie
- [ ] Elle change aussi
- [ ] Le compilateur refuse
- [ ] Elle devient nulle
> Le C passe les arguments par valeur.
```

```quiz
Quel est le caractère de fin d'une chaîne C ?
- [ ] Un retour à la ligne
- [ ] Une espace
- [x] Le caractère de valeur zéro, écrit '\0'
- [ ] EOF
> Les fonctions trouvent la fin d'une chaîne en cherchant ce zéro.
```
