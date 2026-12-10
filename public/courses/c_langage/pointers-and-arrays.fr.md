# Pointeurs et tableaux

> Objectifs : lire et écrire du code à pointeurs avec assurance, voir pourquoi tableaux et pointeurs sont deux visages d'une même idée, et utiliser les pointeurs de fonctions comme les vrais systèmes.

## Le chapitre qui fait du C ce qu'il est

Tous les autres langages que vous apprendrez peut-être vous cachent la mémoire. Le C la montre. Un **pointeur** est une variable qui contient une **adresse** : le numéro d'un endroit de la mémoire. Cette seule idée explique pourquoi le C est rapide, pourquoi il peut écrire un système d'exploitation, et pourquoi il peut aussi planter.

Où les pointeurs apparaissent dans les vrais systèmes :

- `argv`, la liste des mots tapés après une commande, est un tableau de pointeurs vers des chaînes.
- Le noyau Linux décrit un pilote de périphérique avec une `struct file_operations` : une table de **pointeurs de fonctions** (`open`, `read`, `write`, ...) que chaque pilote remplit avec son propre code. Le noyau appelle la table sans savoir quel pilote se cache derrière.
- `qsort`, dans la bibliothèque standard, trie n'importe quoi, parce que vous lui donnez un pointeur vers *votre* fonction de comparaison.
- Les listes chaînées, les arbres et les tables de hachage des bases de données sont faits de structures qui se pointent les unes les autres.

Analogie : une maison et son **adresse postale** sont deux choses différentes. Un pointeur, c'est l'adresse écrite sur un bout de papier. Vous pouvez recopier le papier, le donner à un ami, ou en écrire une fausse. Suivre l'adresse (`*p`), c'est aller sonner à la porte. Si l'adresse est fausse, vous sonnez à la mauvaise porte, et le C ne vous arrêtera pas.

## Adresses et pointeurs

`&x` est l'adresse de `x`. Une variable déclarée avec une `*` contient une adresse, et `*p` la suit :

```c
#include <stdio.h>

static void swap(int *a, int *b)
{
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

int main(void)
{
    int x = 3, y = 8;
    int *p = &x;                 /* p holds the address of x */

    printf("x = %d, *p = %d\n", x, *p);
    *p = 10;                     /* writes into x through the address */
    printf("x = %d\n", x);

    swap(&x, &y);
    printf("x = %d, y = %d\n", x, y);
    return 0;
}
```

Le type compte : un `int *` est « l'adresse d'un int », donc `*p` lit 4 octets (en général) comme un entier. Un pointeur vers rien s'écrit `NULL` ; le suivre fait planter tout de suite, ce qui est une bonne chose : mieux vaut échouer bruyamment que lire n'importe quoi.

### Les pointeurs comme arguments : la réponse à « par valeur »

Dans la visite guidée, vous avez vu que les arguments sont des copies, donc une fonction ne peut pas changer la variable de l'appelant. Donnez-lui l'**adresse** et elle le peut. C'est ce que fait `swap` ci-dessus, et c'est ainsi que `scanf("%d", &n)` range un nombre dans `n`.

## Tableaux et arithmétique d'adresses

Un nom de tableau, dans la plupart des expressions, devient l'adresse de son premier élément. Donc `a[i]` et `*(a + i)` veulent dire la même chose. **Ajouter 1 à un pointeur le déplace d'un élément, pas d'un octet** : pour un `int *`, `p + 1` est 4 octets plus loin. Le compilateur fait la multiplication pour vous, et c'est pourquoi le type du pointeur compte.

```c
#include <stdio.h>

static size_t length(const char *s)
{
    const char *start = s;
    while (*s != '\0')
        s++;
    return (size_t)(s - start);      /* the difference of two pointers counts elements */
}

static void copy(char *dst, const char *src)
{
    while ((*dst++ = *src++) != '\0')
        ;
}

int main(void)
{
    int a[] = {10, 20, 30, 40};
    int *p = a;                       /* the name of an array is the address of its first element */

    printf("%d %d %d\n", *p, *(p + 2), p[3]);   /* 10 30 40 */
    printf("%zu\n", length("pointer"));         /* 7 */

    char buf[16];
    copy(buf, "C");
    printf("%s\n", buf);
    return 0;
}
```

La soustraction `s - start` compte les éléments entre deux pointeurs dans le même tableau. C'est le modèle derrière [Algorithmes : ce qu'est un tableau](/courses/algorithms#quest-ce-quun-tableau) et la raison pour laquelle [l'accès direct est en O(1)](/courses/algorithms#acces-direct-en-o1) : l'adresse de l'élément `i` est le début plus `i` fois la taille d'un élément, une multiplication et une addition quel que soit `i`.

La différence importante : un tableau est un bloc de mémoire, un pointeur est une variable qui contient une adresse. `sizeof a` donne la taille du tableau entier, `sizeof p` donne la taille d'une adresse.

### La faille qui lisait la mémoire des autres

En 2014, la bibliothèque OpenSSL avait un bug, appelé **Heartbleed**. Une requête « heartbeat » disait : « renvoie-moi ce texte, qui fait N octets ». Le serveur faisait confiance à N sans le comparer à la taille réelle du texte, et répondait avec N octets à partir de l'adresse du texte, y compris tout ce qui se trouvait en mémoire après lui : mots de passe, clés, données privées. C'était un pointeur et une longueur sans vérification. Le C lira volontiers au-delà de la fin d'un tableau ; **vous** êtes le vérificateur de bornes. C'est aussi pourquoi [la taille fixe d'un tableau](/courses/algorithms#taille-fixe-et-debordement) compte.

## Pointeurs de caractères et chaînes

Une constante chaîne est un tableau de caractères, donc `const char *s = "hello";` pointe dessus. Ne modifiez pas une constante chaîne ; déclarez un tableau quand vous devez changer le texte : `char s[] = "hello";`. La fonction `copy` ci-dessus est l'idiome classique en une ligne : copier un caractère, avancer les deux pointeurs, s'arrêter après avoir copié le zéro.

## Tableaux de pointeurs et pointeurs de pointeurs

Un tableau de pointeurs est la façon dont un programme range une liste de chaînes de longueurs différentes, et c'est exactement le type de `argv` :

```c
int main(int argc, char *argv[]);   /* argv est un tableau de pointeurs vers char */
```

`argc` compte les mots et `argv[0]` est le nom du programme. Un tableau de pointeurs n'est pas un tableau à deux dimensions : dans `char *words[5]`, chaque élément pointe vers une chaîne de longueur quelconque, alors que `int grid[2][3]` est un seul bloc de six entiers rangés ligne après ligne.

Un argument comme `char **argv` veut dire « un pointeur vers un pointeur » : l'adresse d'une adresse. Vous en rencontrez chaque fois qu'une fonction doit modifier un pointeur qui appartient à son appelant.

## Pointeurs de fonctions

Une fonction a aussi une adresse. On peut la ranger, la transmettre et l'appeler plus tard, ce qui permet à un programme de choisir son comportement à l'exécution. Un pointeur vers une fonction qui prend un `const char *` et renvoie un `int` s'écrit `int (*handler)(const char *)`. Un `typedef` le rend lisible.

### Un exemple avancé : une table de commandes

Au lieu d'un `switch`, une table associe le nom d'une commande à la fonction qui l'exécute. C'est le cœur de tous les shells, de toutes les boucles REPL et de toutes les tables de répartition du noyau :

```c
#include <stdio.h>
#include <string.h>

typedef int (*handler)(const char *arg);

static int do_hello(const char *arg) { printf("hello, %s\n", arg); return 0; }
static int do_count(const char *arg) { printf("%zu letters\n", strlen(arg)); return 0; }

struct command { const char *name; handler run; };

static const struct command table[] = {
    { "hello", do_hello },
    { "count", do_count },
};

int main(int argc, char *argv[])
{
    if (argc < 3) {
        fprintf(stderr, "usage: %s command word\n", argv[0]);
        return 2;
    }
    for (size_t i = 0; i < sizeof table / sizeof table[0]; i++)
        if (strcmp(argv[1], table[i].name) == 0)
            return table[i].run(argv[2]);

    fprintf(stderr, "unknown command: %s\n", argv[1]);
    return 1;
}
```

Ajouter une commande, c'est ajouter une ligne à la table ; le code qui cherche et appelle ne change pas. Le `file_operations` du noyau est ce même schéma à grande échelle.

### Passer sa propre comparaison à qsort

`qsort` ne sait rien de vos données : vous lui donnez l'adresse du tableau, le nombre d'éléments, la taille d'un élément, et une fonction qui compare deux éléments. Trier des mots par longueur :

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int by_length(const void *a, const void *b)
{
    const char *const *x = a;
    const char *const *y = b;
    size_t lx = strlen(*x), ly = strlen(*y);
    return (lx > ly) - (lx < ly);
}

int main(void)
{
    const char *words[] = { "kernel", "c", "pointer", "bit", "stack" };
    size_t n = sizeof words / sizeof words[0];

    qsort(words, n, sizeof words[0], by_length);
    for (size_t i = 0; i < n; i++)
        printf("%s ", words[i]);
    putchar('\n');
    return 0;
}
```

La fonction reçoit des `const void *` parce que `qsort` travaille avec n'importe quel type, et elle reconvertit vers ce qu'elle sait être là. Voir [Algorithmes : pourquoi trier](/courses/algorithms#pourquoi-trier) pour le coût d'un tri, et le [tri fusion](/courses/algorithms#le-tri-fusion) pour voir comment il fonctionne.

## Lire des déclarations compliquées

Lisez une déclaration à partir du nom, vers l'extérieur, en vous rappelant que `[]` et `()` lient plus fort que `*` :

| Déclaration | Lecture |
|---|---|
| `int *p` | p est un pointeur vers int |
| `int a[10]` | a est un tableau de 10 int |
| `int *a[10]` | a est un tableau de 10 pointeurs vers int |
| `int (*a)[10]` | a est un pointeur vers un tableau de 10 int |
| `int (*f)(int)` | f est un pointeur vers une fonction qui prend un int et renvoie un int |
| `char **argv` | argv est un pointeur vers un pointeur vers char |

Quand une déclaration devient difficile à lire, nommez les morceaux avec un `typedef`.

## MiniBase, étape 5 : la table de commandes et argv

MiniBase utilise maintenant une table de commandes au lieu du `switch` de l'étape 3, accepte le nom d'un fichier de données sur sa ligne de commande (`./minibase data.mb`), et passe le reste de la ligne à chaque commande sous le nom `args`. Une commande renvoie une valeur non nulle pour arrêter la boucle :

```c
#include <stdio.h>
#include <string.h>

typedef int (*handler)(const char *args);

static int cmd_get(const char *args)  { printf("get %s\n", args); return 0; }
static int cmd_set(const char *args)  { printf("set %s\n", args); return 0; }
static int cmd_quit(const char *args) { (void)args; return 1; }   /* non-zero: stop the loop */

static const struct { const char *name; handler run; } commands[] = {
    { "get", cmd_get }, { "set", cmd_set }, { "quit", cmd_quit },
};

int main(int argc, char *argv[])
{
    const char *path = argc > 1 ? argv[1] : "minibase.dat";
    char line[256], word[32];

    printf("data file: %s\n", path);
    while (printf("minibase> "), fgets(line, sizeof line, stdin) != NULL) {
        char *args = line + strspn(line, " \t");           /* skip leading blanks */
        if (sscanf(args, "%31s", word) != 1)
            continue;
        args += strlen(word);
        args += strspn(args, " \t");
        args[strcspn(args, "\n")] = '\0';                  /* drop the newline */

        int known = 0, stop = 0;
        for (size_t i = 0; i < sizeof commands / sizeof commands[0]; i++)
            if (strcmp(word, commands[i].name) == 0) {
                known = 1;
                stop = commands[i].run(args);
                break;
            }
        if (!known)
            puts("unknown command");
        if (stop)
            break;
    }
    return 0;
}
```

Les commandes se contentent encore d'afficher ce qu'elles feraient. Dans les prochains chapitres, les données qu'elles manipulent prendront une vraie structure, et `cmd_set` et `cmd_get` commenceront à ranger et à retrouver des valeurs.

## Pratique : suivre les pointeurs

```exercise
Après int a[] = {10, 20, 30}; int *p = a; que donne *(p + 2) ? Répondez par le nombre.
--- answer
30
--- explain
p + 2 pointe deux éléments plus loin, sur le troisième élément, qui vaut 30.
--- hint
L'arithmétique des pointeurs compte des éléments, pas des octets.
```

```exercise
Un pointeur p vers int contient l'adresse 1000 et un int fait 4 octets. Quelle adresse contient p + 3 ? Répondez par le nombre.
--- answer
1012
--- explain
Le compilateur multiplie par la taille de l'élément : 1000 + 3 × 4 = 1012.
--- hint
Ajouter 1 à un pointeur le déplace de la taille de l'élément.
```

```exercise
Une fonction reçoit seulement la valeur d'une variable int, pas son adresse. Peut-elle modifier la variable de l'appelant ? Répondez par oui ou non.
--- answer
non
--- explain
Les arguments sont passés par valeur : la fonction travaille sur une copie. Il lui faut l'adresse pour modifier l'original.
--- hint
Pensez à l'adresse postale écrite sur un papier.
```

## À retenir : pointeurs et tableaux

- Un pointeur contient une adresse ; `&` prend une adresse, `*` la suit.
- Pour qu'une fonction modifie une variable, passez son adresse.
- `a[i]` est `*(a + i)` ; ajouter à un pointeur déplace d'éléments entiers.
- Le C ne vérifie pas les bornes : Heartbleed était une vérification manquante sur une longueur.
- `argv` est un tableau de pointeurs vers des chaînes.
- Un pointeur de fonction permet à un programme, et au noyau, de choisir son comportement à l'exécution ; des tables de tels pointeurs remplacent de longs `switch`.

```quiz
`int a[] = {10, 20, 30}; int *p = a;` Que vaut `p[1]` ?
- [ ] 10
- [x] 20
- [ ] 30
- [ ] L'adresse du deuxième élément
> p[1] est *(p + 1), le deuxième élément.
```

```quiz
Un pointeur vers int contient l'adresse 1000. Que contient `p + 1`, si un int fait 4 octets ?
- [ ] 1001
- [x] 1004
- [ ] 1008
- [ ] 1000
> Ajouter un à un pointeur le déplace de la taille du type pointé.
```

```quiz
En quoi consistait le bug Heartbleed ?
- [ ] Un mot de passe stocké en clair
- [x] Une réponse qui faisait confiance à une longueur envoyée par le client et lisait la mémoire au-delà des vraies données
- [ ] Un point-virgule manquant
- [ ] Un algorithme de chiffrement cassé
> Une vérification de bornes manquante laissait le serveur renvoyer de la mémoire qui n'appartenait pas à la requête.
```

```quiz
Que représente `int (*f)(int)` ?
- [ ] Un tableau de pointeurs vers int
- [ ] Une fonction qui renvoie un pointeur
- [x] Un pointeur vers une fonction qui prend un int et renvoie un int
- [ ] Un pointeur vers un pointeur
> Les parenthèses autour de *f font de f un pointeur, et le (int) qui suit en fait un pointeur de fonction.
```

```quiz
Pourquoi `qsort` prend-il un pointeur de fonction ?
- [ ] Pour trier plus vite
- [x] Pour pouvoir trier n'importe quel type de données, avec la comparaison que vous fournissez
- [ ] Pour éviter d'utiliser de la mémoire
- [ ] Parce que le C n'a pas de boucles
> qsort ne sait rien de vos données ; votre fonction dit quel élément passe en premier.
```

```flashcard
Que font `&` et `*` avec les pointeurs ?
---
`&` prend l'adresse d'une variable. `*` suit un pointeur jusqu'à la valeur pointée.
```

```flashcard
Comment permettre à une fonction de modifier une variable de l'appelant ?
---
Lui passer son adresse. La fonction écrit à travers le pointeur avec `*`.
```

```explain
Avec vos mots : pourquoi une fonction C ne peut-elle pas modifier la variable de l'appelant quand on la passe directement, et que passe-t-on à la place ?
---
Le C passe les arguments par valeur : la fonction travaille sur une copie et la variable de l'appelant reste inchangée. Pour qu'elle puisse modifier l'original, on passe l'adresse de la variable (`&x`) ; la fonction reçoit un pointeur et le suit avec `*p` pour écrire dans l'original.
```
