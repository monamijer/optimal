# Annexe A : l'aide-mémoire du C

> Objectifs : retrouver n'importe quelle règle du cours en quelques secondes, et savoir quel chapitre l'explique.

Cette page est une carte, pas une leçon. Chaque ligne donne la règle et la section qui l'explique.

## Compiler et lancer

| Je veux | Commande |
|---|---|
| compiler avec vérifications | `gcc -std=c17 -Wall -Wextra -g prog.c -o prog` |
| déboguer les erreurs mémoire | ajouter `-fsanitize=address,undefined` |
| lier la bibliothèque mathématique | ajouter `-lm` à la fin |
| voir le code de sortie | `echo $?` juste après l'exécution |

Détails : [voir soi-même les quatre étapes](/courses/c_langage#voir-les-quatre-etapes-soi-meme) et [étape zéro : le compilateur sait déjà](/courses/c_langage#etape-zero--le-compilateur-sait-deja).

## Types et opérateurs

| Règle | Où |
|---|---|
| `char` fait 1 octet ; les tailles de `int`, `long`, `size_t` dépendent de la machine : utilisez `<stdint.h>` pour des tailles exactes | [types de base et leurs tailles](/courses/c_langage#types-de-base-et-leurs-tailles) |
| le dépassement d'un entier signé est indéfini ; le non signé revient à zéro | [signé, non signé et dépassement](/courses/c_langage#signe-non-signe-et-depassement) |
| `&` `\|` `^` `~` `<<` `>>` travaillent sur les bits | [opérateurs sur les bits](/courses/c_langage#operateurs-sur-les-bits) |
| `a = b == c` est `a = (b == c)` ; en cas de doute, mettez des parenthèses | [l'expression conditionnelle et la précédence](/courses/c_langage#lexpression-conditionnelle-et-les-priorites) |
| une expression de types mélangés est convertie vers le plus grand type | [conversions de types](/courses/c_langage#conversions-de-types) |

## Le flux de contrôle

- `if`, `else`, `while`, `for`, `do ... while`, `switch`, `break`, `continue`, `goto` : [chapitre 3](/courses/c_langage#pourquoi-le-controle-du-flux-est-tout-le-jeu).
- Un cas de `switch` continue dans le suivant sauf si vous écrivez `break` : [switch](/courses/c_langage#switch).
- `goto` sert à une seule chose, une sortie unique de nettoyage : [goto et étiquettes](/courses/c_langage#goto-et-etiquettes).

## Fonctions et préprocesseur

- Une fonction est déclarée par un **prototype** avant d'être utilisée : [fonctions et prototypes](/courses/c_langage#fonctions-et-prototypes).
- L'ordre d'évaluation des arguments n'est pas défini : [ordre d'évaluation : un piège](/courses/c_langage#ordre-devaluation--un-piege).
- `static` sur une globale la cache aux autres fichiers ; dans une fonction, elle garde sa valeur : [portée, variables externes et static](/courses/c_langage#portee-variables-externes-et-static).
- Chaque en-tête a besoin d'une garde d'inclusion : [fichiers d'en-tête et gardes d'inclusion](/courses/c_langage#fichiers-den-tete-et-gardes-dinclusion).
- Les macros remplacent du texte, pas des valeurs ; mettez des parenthèses autour de chaque paramètre : [le préprocesseur](/courses/c_langage#le-preprocesseur).

## Pointeurs et mémoire

| Expression | Sens |
|---|---|
| `&x` | l'adresse de `x` |
| `*p` | l'objet désigné par `p` |
| `a[i]` | la même chose que `*(a + i)` |
| `p + 1` | l'objet suivant, pas l'octet suivant |
| `char *s` / `char s[]` | un pointeur vers du texte / un tableau qui possède le texte |
| `int (*f)(int)` | un pointeur vers une fonction |

Lisez les déclarations du nom vers l'extérieur : [lire les déclarations compliquées](/courses/c_langage#lire-des-declarations-compliquees). Pointeurs de fonctions : [pointeurs vers des fonctions](/courses/c_langage#pointeurs-de-fonctions).

Chaque `malloc` demande un `free`, une chaîne demande un octet de plus pour son zéro final, et un pointeur est comparé à `NULL` avant d'être utilisé.

## Des enregistrements avec struct

- `struct`, `.` et `->` : [déclarer et utiliser une structure](/courses/c_langage#declarer-et-utiliser-une-structure).
- Un pointeur vers la même structure fait des listes et des arbres : [structures auto-référentes](/courses/c_langage#structures-auto-referentes--construire-une-liste-chainee).
- `union` partage une zone de mémoire ; les champs de bits regroupent de petites valeurs : [unions et champs de bits](/courses/c_langage#unions-et-champs-de-bits).

## Lire et écrire

- Lisez une ligne avec `fgets`, convertissez avec `sscanf` ou `strtol` ; jamais `gets` : [entrée formatée](/courses/c_langage#entree-formatee-et-pourquoi-scanf-est-dangereuse).
- Les erreurs vont sur `stderr`, le succès est le code de sortie 0 : [erreurs, stderr et code de sortie](/courses/c_langage#erreurs-stderr-et-code-de-sortie).
- En dessous : les descripteurs 0, 1, 2 et `read`/`write` : [descripteurs de fichiers](/courses/c_langage#descripteurs-de-fichiers).

## Les dix erreurs qui coûtent le plus cher

1. Oublier le zéro final d'une chaîne.
2. Lire ou écrire un élément au-delà de la fin d'un tableau.
3. Utiliser un pointeur après `free`, ou libérer deux fois.
4. Utiliser une variable avant de lui donner une valeur.
5. Écrire `=` là où `==` était voulu.
6. Comparer des chaînes avec `==` au lieu de `strcmp`.
7. Ignorer le résultat de `fopen`, `malloc`, `read` ou `scanf`.
8. Compter sur la taille de `int`, ou sur le dépassement signé.
9. Une macro sans parenthèses autour de ses paramètres.
10. Ne pas compiler avec `-Wall -Wextra` et ne pas lire ce qu'il dit.

Les outils du [chapitre sur le débogage](/courses/c_langage#une-methode-qui-marche) en trouvent presque toutes.

## Pratique : utiliser l'aide-mémoire

```exercise
Quelle option du compilateur lie la bibliothèque mathématique ? Répondez par l'option exacte.
--- answer
-lm
--- explain
-lm demande à l'éditeur de liens la bibliothèque mathématique, et se place après les fichiers source sur la ligne de commande.
--- hint
Elle commence par -l.
```

```exercise
a est un tableau et i un entier. Écrivez l'expression égale à a[i] avec un pointeur et sans crochets. Écrivez-la sans espaces, par exemple *(a+i).
--- answer
*(a+i)
*(i+a)
--- explain
a[i] est défini comme *(a + i) : l'arithmétique d'adresses du chapitre 5 multiplie i par la taille d'un élément.
--- hint
Ajoutez l'indice à l'adresse, puis déréférencez.
```

## À retenir : l'aide-mémoire

- Compilez avec `-std=c17 -Wall -Wextra -g`, et ajoutez les sanitizers pendant le développement.
- `a[i]` est `*(a + i)` ; `p + 1` avance d'un objet.
- Prototypes, gardes d'inclusion, macros parenthésées et `static` gardent en ordre un programme de plusieurs fichiers.
- Vérifiez chaque résultat qui peut échouer, et envoyez les erreurs sur `stderr`.

```quiz
Quelle expression est exactement équivalente à `a[3]` ?
- [ ] `&a + 3`
- [x] `*(a + 3)`
- [ ] `a + 3`
- [ ] `(*a) + 3`
> L'indice est ajouté à l'adresse, multiplié par la taille de l'élément, et le résultat est déréférencé.
```

```quiz
Pourquoi un paramètre de macro doit-il être entre parenthèses dans le texte de remplacement ?
- [ ] Pour rendre la macro plus rapide
- [x] Parce que l'argument est collé comme du texte, et que la précédence des opérateurs peut changer son sens
- [ ] Parce que le préprocesseur l'exige
- [ ] Pour en faire une fonction
> SQUARE(a+1) avec x*x donne a+1*a+1 ; avec (x)*(x) on obtient le produit voulu.
```

```quiz
Une fonction renvoie 0 en cas de succès. Où un script lit-il cette valeur ?
- [ ] Dans stdout
- [x] Dans le code de sortie, `$?` dans le shell
- [ ] Dans errno
- [ ] Dans argv
> Le code de sortie est la valeur renvoyée par main, que le shell range dans `$?`.
```
