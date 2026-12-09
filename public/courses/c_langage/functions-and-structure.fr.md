# Fonctions et structure d'un programme

> Objectifs : découper un programme en fonctions et en fichiers, contrôler ce que chaque partie peut voir, et comprendre la récursivité et le préprocesseur.

## Pourquoi la structure est un super-pouvoir

Un programme de 20 lignes tient dans la tête. Un programme de 20 000 lignes, comme une base de données ou un système d'exploitation, n'y tient pas, et personne ne le lit de haut en bas. Il fonctionne parce qu'il est découpé en morceaux qu'on peut comprendre, tester et remplacer un par un, chacun cachant ses détails derrière une petite surface.

Le C vous donne trois outils pour cela : les **fonctions** (découpage par tâche), les **fichiers** (découpage par sujet) et les **règles de visibilité** (qui peut toucher à quoi). Le noyau Linux compte des dizaines de milliers de fichiers ; il reste maîtrisable parce que chaque fichier garde la plupart de ses noms privés.

## Fonctions et prototypes

Une fonction a un type de retour, un nom, des paramètres et un corps :

```c
double average(const int values[], int n)
{
    long sum = 0;
    for (int i = 0; i < n; i++)
        sum += values[i];
    return n > 0 ? (double) sum / n : 0.0;
}
```

Le compilateur lit un fichier de haut en bas. Pour appeler une fonction définie plus bas, ou dans un autre fichier, il lui faut un **prototype** : la déclaration du nom et des types, sans le corps.

```c
double average(const int values[], int n);   /* prototype, d'habitude dans un en-tête */
```

Une fonction qui ne renvoie rien a le type `void` ; une fonction qui ne prend rien s'écrit `(void)`. Sans prototype, l'ancien C supposait que la fonction renvoyait un `int`, une supposition qui cassait les programmes en silence ; les compilateurs modernes avertissent, et `-Wall` vous le dira. Une fonction qui renvoie autre chose qu'un `int`, comme un `double`, doit être déclarée avant d'être utilisée, sinon son résultat est lu avec le mauvais type.

## Ordre d'évaluation : un piège

Un appel de fonction est un endroit où le C ne promet **pas** d'ordre. Regardez ceci :

```c
static int next_id(void)
{
    static int last = 0;
    return ++last;
}

printf("%d %d %d\n", next_id(), next_id(), next_id());
```

Sur un compilateur cela affiche `1 2 3`, sur un autre `3 2 1` : l'ordre d'évaluation des arguments n'est pas spécifié. La règle du chapitre précédent s'applique : ne dépendez pas de l'ordre au sein d'une même expression. Écrivez trois instructions, un appel chacune.

## Portée, variables externes et static

L'endroit où un nom est déclaré décide de qui peut le voir :

- **Dans un bloc** : visible seulement là, jusqu'à l'accolade fermante.
- **En dehors de toute fonction** : une variable *externe* (globale), visible dans le reste du fichier et, si elle est déclarée avec `extern`, dans d'autres fichiers.
- **`static` hors d'une fonction** : le nom est privé à son fichier. C'est le mot-clé le plus important du chapitre.
- **`static` dans une fonction** : la variable garde sa valeur entre les appels, comme `last` ci-dessus.

Pourquoi la confidentialité compte-t-elle ? Imaginez deux fichiers qui définissent tous deux une fonction auxiliaire nommée `find_index`. Sans `static`, l'éditeur de liens voit deux fonctions de même nom et refuse (ou pire, en choisit une). Avec `static`, chaque fichier a la sienne et personne n'entre en collision. C'est ainsi que les projets de milliers de fichiers évitent les conflits de noms.

Préférez les paramètres et les valeurs de retour aux variables externes : une fonction qui n'utilise que ce qu'on lui donne se comprend seule.

## Fichiers d'en-tête et gardes d'inclusion

Un **en-tête** (`.h`) contient ce que les autres fichiers doivent savoir : prototypes, types et constantes. Le `.c` correspondant contient l'implémentation. Un en-tête doit se protéger contre une double inclusion, qui définirait tout deux fois :

```c
#ifndef STORE_H
#define STORE_H
/* ... déclarations ... */
#endif
```

`#include "store.h"` utilise des guillemets pour vos propres en-têtes ; `#include <stdio.h>` utilise des chevrons pour ceux du système.

## Initialisation

Une variable à *stockage statique* (externe, ou déclarée `static`) vaut zéro si vous ne lui donnez pas de valeur. Une variable locale ordinaire contient n'importe quoi. Cette différence explique beaucoup de bugs « ça marche chez moi » : initialisez toujours vos variables locales vous-même.

## Structure en blocs et variables register

On peut déclarer des variables au début de n'importe quel bloc, même dans une boucle, et elles disparaissent à sa fin. Le mot-clé `register`, dans le livre, demandait au compilateur de garder une variable dans un registre du processeur. Les compilateurs modernes en décident bien mieux qu'un humain : vous ne l'écrirez presque jamais, mais vous pouvez encore le lire dans du vieux code.

## Récursivité

Une fonction peut s'appeler elle-même. Chaque appel reçoit sa propre copie des paramètres et des variables locales, empilée sur les précédentes (voir [Algorithmes : la pile d'appels](/courses/algorithms#la-pile-dappels) et [ce qu'est la récursivité](/courses/algorithms#une-fonction-qui-sappelle-elle-meme)). Une fonction récursive a besoin d'un **cas de base** qui l'arrête, et chaque appel doit s'en rapprocher.

La récursivité est l'outil naturel quand les données forment un arbre : un répertoire contient des répertoires, une expression contient des expressions. Le tri par diviser pour régner fonctionne de la même façon : le [tri fusion](/courses/algorithms#le-tri-fusion) trie deux moitiés puis les fusionne.

### Un exemple avancé : une calculatrice en 60 lignes

Une parenthèse contient une expression entière : une fonction qui lit une expression doit donc pouvoir s'appeler elle-même. Trois fonctions, une par niveau de priorité, suffisent pour lire `2 * (3 + (4 - 1))` :

```c
#include <ctype.h>
#include <stdio.h>

static const char *p;                 /* the text still to read */

static double expression(void);

static void skip_spaces(void)
{
    while (isspace((unsigned char)*p))
        p++;
}

static double factor(void)            /* a number, or ( expression ) */
{
    skip_spaces();
    if (*p == '(') {
        p++;
        double v = expression();      /* recursion: a parenthesis contains a whole expression */
        skip_spaces();
        if (*p == ')')
            p++;
        return v;
    }
    double v = 0;
    int n = 0;
    sscanf(p, "%lf%n", &v, &n);
    p += n;
    return v;
}

static double term(void)              /* factor { (*|/) factor } */
{
    double v = factor();
    for (;;) {
        skip_spaces();
        if (*p == '*')      { p++; v *= factor(); }
        else if (*p == '/') { p++; v /= factor(); }
        else return v;
    }
}

static double expression(void)        /* term { (+|-) term } */
{
    double v = term();
    for (;;) {
        skip_spaces();
        if (*p == '+')      { p++; v += term(); }
        else if (*p == '-') { p++; v -= term(); }
        else return v;
    }
}

int main(void)
{
    char line[256];
    while (fgets(line, sizeof line, stdin) != NULL) {
        p = line;
        printf("%g\n", expression());
    }
    return 0;
}
```

La grammaire du langage est *encodée dans la structure des fonctions* : `expression` appelle `term`, `term` appelle `factor`, et `factor` rappelle `expression` pour une parenthèse. L'ordre des appels est ce qui fait que `*` lie plus fort que `+`. Cette technique, appelée **descente récursive**, est la façon dont s'écrivent beaucoup de vrais analyseurs, y compris des parties de compilateurs ; les variables d'un programme sont exactement ce qu'un compilateur mémorise quand il lit ce genre de texte.

## Le préprocesseur

Avant la compilation, le préprocesseur remplace du texte. `#define` crée des constantes et des macros :

```c
#define MAX_ITEMS 100
#define SQUARE_BAD(x) x * x
#define SQUARE(x) ((x) * (x))

SQUARE_BAD(1 + 2)   /* devient 1 + 2 * 1 + 2, soit 5 */
SQUARE(1 + 2)       /* devient ((1 + 2) * (1 + 2)), soit 9 */
```

Une macro est une **substitution de texte**, pas une fonction : mettez entre parenthèses chaque paramètre et le corps entier, et rappelez-vous qu'un argument avec un effet de bord (`SQUARE(i++)`) est évalué deux fois.

L'inclusion conditionnelle permet à un seul source de produire plusieurs programmes :

```c
#ifdef DEBUG
    fprintf(stderr, "reached step %d\n", step);
#endif
```

Le noyau Linux est configuré avec ce mécanisme : des options comme `CONFIG_NET` décident quelles parties du code sont compilées. Compiler avec `gcc -DDEBUG` active l'affichage de débogage sans toucher au source.

## MiniBase, étape 4 : trois fichiers

MiniBase devient maintenant un petit projet : un en-tête qui montre la partie publique, un fichier source dont les détails internes restent privés, et un `main.c` qui les utilise. L'en-tête `store.h` :

```c
#ifndef STORE_H
#define STORE_H

#define MAX_ITEMS 100

/* The public face of the module: only these two functions are visible. */
int  store_set(const char *key, const char *value);   /* 0 on success, -1 if full */
const char *store_get(const char *key);               /* NULL if the key is unknown */

#endif
```

L'implémentation `store.c` garde son tableau et sa fonction auxiliaire `static` :

```c
#include <string.h>
#include "store.h"

struct item { char key[32]; char value[64]; };

static struct item items[MAX_ITEMS];    /* private: invisible outside this file */
static int count;

static int find_index(const char *key)  /* private helper */
{
    for (int i = 0; i < count; i++)
        if (strcmp(items[i].key, key) == 0)
            return i;
    return -1;
}

int store_set(const char *key, const char *value)
{
    int i = find_index(key);
    if (i < 0) {
        if (count == MAX_ITEMS)
            return -1;
        i = count++;
        strncpy(items[i].key, key, sizeof items[i].key - 1);
    }
    strncpy(items[i].value, value, sizeof items[i].value - 1);
    return 0;
}

const char *store_get(const char *key)
{
    int i = find_index(key);
    return i < 0 ? NULL : items[i].value;
}
```

Et `main.c` ne voit que les deux fonctions publiques :

```c
#include <stdio.h>
#include "store.h"

int main(void)
{
    store_set("language", "C");
    const char *v = store_get("language");
    printf("%s\n", v ? v : "(none)");
    return 0;
}
```

Compilez les trois fichiers ensemble avec `gcc -std=c17 -Wall -Wextra main.c store.c -o minibase`. Si `main.c` essayait d'appeler `find_index`, le compilateur avertirait qu'elle est inconnue : la confidentialité est appliquée pour vous.

## Pratique : lire le code

```exercise
À quoi vaut l'appel de macro SQUARE_BAD(1 + 2), avec la définition #define SQUARE_BAD(x) x * x ? Répondez par le nombre.
--- answer
5
--- explain
Le texte devient 1 + 2 * 1 + 2, et la multiplication a lieu en premier : 1 + 2 + 2 = 5.
--- hint
Écrivez le texte remplacé en entier et appliquez les priorités habituelles.
```

```exercise
Une fonction déclare static int count = 0; et exécute count++; puis renvoie count. Que renvoie le troisième appel ? Répondez par le nombre.
--- answer
3
--- explain
Une variable locale statique garde sa valeur entre les appels : les appels renvoient donc 1, 2 et 3.
--- hint
count est-il remis à 0 à chaque appel ?
```

```exercise
Une fonction récursive n'a pas de cas de base. Que finit-il par arriver au programme ? Répondez par deux mots, en anglais : le nom de la zone mémoire qui s'épuise, puis le mot overflow.
--- answer
stack overflow
--- explain
Chaque appel ajoute un cadre à la pile d'appels, et sans cas de base la pile grandit jusqu'à déborder.
--- hint
Chaque appel empile ses variables sur celles des appels précédents.
```

## À retenir : fonctions et structure

- Découpez un programme par tâche (fonctions) et par sujet (fichiers) ; gardez l'intérieur de chaque fichier privé avec `static`.
- Un prototype dans un en-tête permet aux autres fichiers d'appeler une fonction ; une garde d'inclusion protège l'en-tête.
- Le stockage statique commence à zéro ; les variables locales ordinaires commencent avec n'importe quoi.
- Ne dépendez pas de l'ordre d'évaluation des arguments.
- La récursivité a besoin d'un cas de base ; elle convient aux données en arbre, et un analyseur à descente récursive est la façon dont beaucoup de compilateurs lisent les expressions.
- Une macro est une substitution de texte : mettez des parenthèses partout.

```quiz
Que fait `static` sur une fonction définie au niveau du fichier ?
- [ ] Elle s'exécute plus vite
- [x] Son nom devient privé à ce fichier
- [ ] Elle garde son résultat entre les appels
- [ ] Elle devient récursive
> Cela limite la visibilité du nom au fichier, ce qui évite les collisions de noms entre fichiers.
```

```quiz
Pourquoi un fichier d'en-tête commence-t-il par `#ifndef STORE_H` ?
- [ ] Pour accélérer le compilateur
- [x] Pour éviter de tout définir deux fois si l'en-tête est inclus deux fois
- [ ] Pour choisir la version du C
- [ ] Pour déclarer une macro
> La garde rend la seconde inclusion vide.
```

```quiz
Une variable locale `int x;` est déclarée puis lue avant toute affectation. Que contient-elle ?
- [ ] Toujours zéro
- [ ] Toujours un
- [x] Ce qui se trouvait en mémoire avant : elle est indéfinie
- [ ] Le compilateur refuse de compiler
> Seules les variables à stockage statique commencent à zéro.
```

```quiz
Quel est le cas de base d'une factorielle récursive ?
- [ ] n * factorial(n - 1)
- [x] n <= 1 renvoie 1
- [ ] factorial(n + 1)
- [ ] n est négatif
> Le cas de base termine la récursion sans nouvel appel.
```

```quiz
Pourquoi `#define SQUARE(x) x * x` est-il dangereux ?
- [ ] Les macros ne peuvent pas avoir de paramètres
- [x] Le texte est substitué sans parenthèses : SQUARE(1 + 2) devient 1 + 2 * 1 + 2
- [ ] Il est évalué à l'exécution
- [ ] Il ne peut pas être utilisé avec des entiers
> Mettez entre parenthèses chaque paramètre et l'expression entière.
```

```flashcard
À quoi servent un prototype dans un en-tête et une garde d'inclusion ?
---
Le prototype permet aux autres fichiers d'appeler la fonction. La garde d'inclusion empêche l'en-tête d'être inclus deux fois dans un même fichier.
```

```flashcard
Quelle est la valeur initiale d'une variable à stockage statique, et d'une variable locale ordinaire ?
---
Le stockage statique démarre à zéro. Une variable locale ordinaire contient n'importe quoi tant qu'on ne lui affecte rien.
```
