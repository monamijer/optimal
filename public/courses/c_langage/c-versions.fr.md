# Annexe C : du C de K&R au C23

> Objectifs : savoir ce qui a changé à chaque version du C, ce que le livre que vous avez peut-être entre les mains ne contient pas, et quelle norme choisir pour compiler.

## Pourquoi il y a des versions

Le C a été conçu par Dennis Ritchie au début des années 1970 aux laboratoires Bell. Un langage qui vit cinquante ans dans les systèmes d'exploitation, les bases de données et les microcontrôleurs doit évoluer lentement, en prenant grand soin de ne pas casser le vieux code. Chaque version est une **norme** : un document qui dit ce que tout compilateur doit accepter et faire.

## Le C de K&R (1978)

*The C Programming Language*, de Brian Kernighan et Dennis Ritchie, première édition, a été la définition du C pendant dix ans. Les fonctions n'avaient pas de prototypes : l'ancienne forme déclarait les paramètres après le nom, et le compilateur ne vérifiait pas les arguments d'un appel.

## ANSI C, C89 / C90 (1989, 1990)

La première norme officielle (ANSI en 1989, adoptée par l'ISO en 1990). Elle a apporté les **prototypes**, `void`, `const`, la bibliothèque standard telle que ce cours la décrit, et `<stdarg.h>`. La seconde édition de K&R (1988) décrit ce langage. Ce cours en suit la structure.

## C99 (1999)

La version qui a rendu le C confortable. Tout cela se compile avec `-std=c99` :

```c
int squares[4] = { [2] = 9, [3] = 16 };     /* initialisations désignées */
for (int i = 0; i < 4; i++) { ... }          /* une variable déclarée dans la boucle */
// un commentaire de ligne
long long big = 1LL << 40;                   /* au moins 64 bits */
```

Aussi nouveaux : `<stdbool.h>` (`bool`), `<stdint.h>` (tailles exactes), `inline`, et les tableaux de taille variable (`int a[n];`, rendus optionnels ensuite parce qu'ils peuvent faire déborder la pile sans avertissement : évitez-les).

## C11 (2011)

Le support standard des threads et des opérations atomiques, plus deux petits outils à connaître :

```c
static_assert(sizeof(int) >= 4, "this program needs 32-bit ints");   /* vérifié à la compilation */
#define TYPE_NAME(x) _Generic((x), int: "int", double: "double", char *: "string", default: "other")
```

`TYPE_NAME(2.5)` donne `"double"` : `_Generic` choisit une expression selon le type de son argument. C'est aussi la version qui a **retiré `gets`**, comme l'explique le chapitre 7.

## C17 (2018)

Une édition de correction de bugs du C11 : aucune nouveauté, seulement des corrections. C'est la version que ce cours utilise (`-std=c17`).

## C23 (2024)

La plus récente norme. Elle rend le langage plus moderne et plus sûr. Avec un compilateur récent (GCC 13 l'accepte sous le nom `-std=c2x`) :

```c
constexpr int LIMIT = 8;
int *p = nullptr;                /* une vraie constante de pointeur nul */
bool ready = true;               /* bool, true et false sont des mots-clés : pas d'en-tête */
int mask = 0b1010'0101;          /* littéraux binaires et séparateurs de chiffres */
auto total = LIMIT * 2;          /* le type est déduit de l'initialisation */
typeof(total) copy = total;      /* typeof est standard */
int zeroed[4] = {};              /* l'initialisation vide */
```

Le support dépend du compilateur et de sa version : vérifiez avant de vous y fier dans un projet que d'autres personnes compilent.

## Laquelle utiliser

| Situation | Choix |
|---|---|
| apprendre, et code neuf | `-std=c17` avec `-Wall -Wextra` |
| noyau Linux | son propre dialecte (GNU C), que vous ne choisissez pas |
| vieux code qui doit compiler tel quel | la version pour laquelle il a été écrit, souvent `-std=gnu89` ou `-std=c99` |
| vous voulez les dernières nouveautés | `-std=c2x` après vérification de votre compilateur |

Les options qui commencent par `gnu` (`-std=gnu17`) ajoutent à la norme les extensions du système. Un code qui doit fonctionner partout doit se compiler avec la forme `c` simple.

## Pratique : dater la fonctionnalité

```exercise
Quelle version du C a retiré la fonction gets ? Répondez par la version, par exemple C99.
--- answer
C11
--- explain
La norme de 2011 a retiré gets parce qu'on ne peut pas l'utiliser en sécurité : elle n'a aucune limite sur la taille qu'elle écrit.
--- hint
Elle est venue après C99.
```

```exercise
Quelle est la constante de pointeur nul standard ajoutée en C23 ? Répondez par le mot-clé.
--- answer
nullptr
--- explain
Le C23 ajoute nullptr, une constante de pointeur nul de son propre type, à la place de l'entier 0 ou de la macro NULL.
--- hint
Il ressemble au mot-clé du C++.
```

## À retenir : les versions du C

- Le C de K&R (1978) n'avait pas de prototypes ; le C89/C90 les a ajoutés et a défini la bibliothèque de ce cours.
- Le C99 a ajouté les déclarations n'importe où, les initialisations désignées, `bool`, `long long`, `<stdint.h>` et les commentaires `//`.
- Le C11 a ajouté `_Generic`, `static_assert`, les threads, et retiré `gets` ; le C17 n'a fait que corriger le C11.
- Le C23 ajoute `nullptr`, `constexpr`, `auto`, `typeof`, les littéraux binaires et le mot-clé `bool`.
- Pour apprendre et pour du code neuf, compilez avec `-std=c17 -Wall -Wextra`.

```quiz
Quelle version a rendu officiels pour la première fois la bibliothèque standard et les prototypes ?
- [ ] Le C de K&R (1978)
- [x] C89 / C90
- [ ] C99
- [ ] C23
> La première norme ANSI (1989), adoptée par l'ISO comme C90, a introduit les prototypes et défini la bibliothèque.
```

```quiz
Que fait `int a[4] = { [2] = 9 };` ?
- [ ] Elle ne compile pas
- [x] Elle met l'élément 2 à 9 et les autres à 0 (une initialisation désignée du C99)
- [ ] Elle met tous les éléments à 9
- [ ] Elle crée un tableau de 2 éléments
> Les initialisations désignées nomment l'élément ; ceux qui ne sont pas nommés valent zéro.
```

```quiz
Quelle option de compilation choisit la norme utilisée par ce cours ?
- [ ] `-std=c89`
- [ ] `-std=c2x`
- [x] `-std=c17`
- [ ] `-std=k&r`
> Le C17 est le C11 corrigé, géré par tous les compilateurs récents.
```
