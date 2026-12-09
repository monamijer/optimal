# Types, opérateurs et expressions

> Objectifs : choisir le bon type pour une valeur, prévoir ce que calcule une expression, et utiliser les opérations sur les bits comme le font les vrais systèmes.

## Pourquoi les types décident de tant de choses

En C, un type est une promesse sur **le nombre d'octets** qu'occupe une valeur et sur **la manière de lire ces octets**. Les mêmes huit bits peuvent être le nombre 65 ou la lettre `A` ; seul le type dit lequel.

Cette promesse a des conséquences partout :

- Un compilateur garde le type de chaque variable dans sa table des symboles et s'en sert pour choisir la bonne instruction machine.
- Un format de fichier ou un paquet réseau est une liste de champs aux tailles exactes. Un numéro de port de 16 bits rangé dans 8 bits est tout simplement faux.
- Le code du noyau Linux utilise des types de taille exacte, nommés `u8`, `u16`, `u32` et `u64`, parce que les registres matériels ont des tailles exactes. Les programmes utilisateurs ont les mêmes outils avec `<stdint.h>`.

## Types de base et leurs tailles

| Type | Ce qu'il contient | Taille sur laquelle on peut compter |
|---|---|---|
| `char` | un caractère ou un petit entier | exactement 1 octet |
| `int` | l'entier naturel de la machine | au moins 16 bits, souvent 32 |
| `long` | un entier plus grand | au moins 32 bits |
| `float`, `double` | des nombres avec une partie décimale | simple et double précision |

Le langage ne garantit que des tailles minimales. Quand la taille compte, dites-la :

```c
#include <stdint.h>

uint8_t  flags;     /* exactement 8 bits, non signé  */
uint32_t id;        /* exactement 32 bits, non signé */
int64_t  balance;   /* exactement 64 bits, signé     */
```

`sizeof` donne la taille en octets d'un type ou d'une variable, à la compilation. Utilisez-le plutôt que d'écrire des nombres à la main.

### Un bug qui attendait jusqu'en 2038

Beaucoup de systèmes comptent le temps en secondes écoulées depuis le 1er janvier 1970, dans un entier signé de 32 bits. Un tel compteur arrive au bout le 19 janvier 2038, puis repart sur une date de 1901. Ce n'est pas une hypothèse : choisir un type, c'est choisir une échéance. Les systèmes modernes utilisent un temps sur 64 bits pour cette raison.

## Signé, non signé et dépassement

Les types `unsigned` ne peuvent pas être négatifs et repartent de zéro quand ils dépassent : un `unsigned char` va de 0 à 255, et 255 + 1 donne 0. Pour les types *signés*, le dépassement n'est pas défini par le langage : le compilateur peut supposer qu'il n'arrive jamais, et votre programme peut se comporter étrangement. Dans les deux cas, considérez le dépassement comme un bug.

## Constantes

```c
int n = 42;          /* décimal */
int mask = 0x1F;     /* hexadécimal : 31 */
int mode = 0755;     /* octal : le 0 initial compte ! */
char letter = 'A';   /* une constante caractère a la valeur du caractère */
```

L'octal ressemble à une relique, mais il est vivant : les permissions des fichiers Unix s'écrivent en octal, comme dans `chmod 755`. Une constante chaîne comme `"hello"` est un tableau de caractères terminé par `'\0'`.

`enum` donne des noms à un ensemble de constantes entières :

```c
enum command { CMD_GET, CMD_SET, CMD_DELETE };
```

## Déclarations

Une déclaration dit ce qu'est un nom. `const` promet que vous ne changerez pas la valeur, et le compilateur vous y tient :

```c
const int max_keys = 1000;
```

Déclarez une variable là où vous l'utilisez pour la première fois, et donnez-lui une valeur tout de suite. Une variable locale non initialisée contient ce qui se trouvait en mémoire avant : la lire est un bug qui peut sembler correct pendant un mois.

## Opérateurs arithmétiques, relationnels et logiques

Les opérateurs arithmétiques sont `+ - * / %`. La division entière abandonne la partie décimale : `7 / 2` vaut 3 et `-7 / 2` vaut -3. `%` donne le reste et ne fonctionne que sur des entiers.

Les opérateurs relationnels (`< <= > >= == !=`) et logiques (`&&`, `||`, `!`) produisent 1 pour vrai et 0 pour faux. En C, **toute valeur non nulle compte comme vraie**. `&&` et `||` s'arrêtent dès que la réponse est connue :

```c
if (p != NULL && p->count > 0)   /* sûr : le second test ne s'exécute que si p est valide */
    use(p);
```

Cette règle d'évaluation paresseuse est un outil, pas un détail : elle permet d'écrire le test sûr et le test dangereux sur une seule ligne.

Un piège classique : `=` affecte et `==` compare. `if (x = 5)` affecte 5 à `x` et est toujours vrai ; `-Wall` le signale.

## Conversions de types

Quand deux opérandes ont des types différents, le C convertit le plus petit vers le plus grand. Quand on affecte une valeur large à une variable étroite, des bits de poids fort sont perdus :

```c
int big = 300;
unsigned char small = big;    /* 300 ne tient pas sur 8 bits : small vaut 44 */

double average = 7 / 2;       /* 3.0 : la division a eu lieu sur des entiers d'abord */
double better  = 7 / 2.0;     /* 3.5 */
```

En 1996, le premier lancement de la fusée Ariane 5 a été perdu après qu'une valeur flottante de 64 bits a été convertie en un entier de 16 bits trop petit pour elle. Ce logiciel était écrit en Ada, pas en C, mais la leçon est exactement celle de cette section : une conversion qui perd de l'information est une décision, prenez-la donc en connaissance de cause et vérifiez l'intervalle.

Un *cast* demande une conversion explicite : `(double) total / count`.

## Incrémentation, décrémentation et affectation

`i++` ajoute 1 après l'utilisation de la valeur, `++i` ajoute 1 avant. `x += 5` veut dire `x = x + 5`. Utilisés seuls, ce sont des raccourcis ; ne combinez pas deux d'entre eux sur la même variable dans une seule expression, parce que le langage ne dit pas dans quel ordre ils ont lieu.

## Opérateurs sur les bits

| Opérateur | Sens | Exemple |
|---|---|---|
| `&` | ET : garde les bits à 1 dans les deux | `5 & 3` vaut 1 |
| `\|` | OU : bits à 1 dans l'un ou l'autre | `5 \| 3` vaut 7 |
| `^` | OU exclusif : bits différents | `5 ^ 3` vaut 6 |
| `~` | NON : inverse chaque bit | `~0` : tous les bits à 1 |
| `<<` `>>` | décalage à gauche ou à droite | `1 << 4` vaut 16 |

Les bits servent aux systèmes à ranger beaucoup de oui/non dans un seul nombre. Une permission Unix, ce sont trois groupes de trois bits (lecture, écriture, exécution pour le propriétaire, le groupe et les autres). L'octal `0755` veut dire `rwxr-xr-x` : 7 est `111`, 5 est `101`.

Un décodeur de mode de permissions, avec des masques :

```c
#include <stdio.h>

#define READ  4
#define WRITE 2
#define EXEC  1

static void show(int bits)
{
    putchar(bits & READ  ? 'r' : '-');
    putchar(bits & WRITE ? 'w' : '-');
    putchar(bits & EXEC  ? 'x' : '-');
}

int main(void)
{
    int mode = 0755;
    show((mode >> 6) & 7);   /* propriétaire */
    show((mode >> 3) & 7);   /* groupe */
    show(mode & 7);          /* autres */
    putchar('\n');           /* affiche rwxr-xr-x */
    return 0;
}
```

Le schéma *décaler pour amener le champ à droite, puis masquer* est la façon dont le code lit les champs des en-têtes réseau, des formats de fichiers et des registres matériels.

## L'expression conditionnelle et les priorités

`condition ? a : b` est une expression qui donne `a` quand la condition est vraie et `b` sinon, comme ci-dessus. Les opérateurs ont des priorités (`*` avant `+`, `&&` avant `||`), et la table est longue. Ne la mémorisez pas : mettez des parenthèses partout où un lecteur pourrait hésiter. `(mode & READ) != 0` vaut mieux que de compter sur les règles.

## MiniBase, étape 2 : un enregistrement aux tailles exactes

MiniBase va stocker des enregistrements. Décidez dès maintenant de leur disposition, avec des types exacts :

```c
#include <stdint.h>

#define FLAG_DELETED 0x01
#define FLAG_PINNED  0x02

struct record_header {
    uint32_t id;       /* 4 octets */
    uint16_t key_len;  /* 2 octets */
    uint8_t  flags;    /* 1 octet : bit 0 = supprimé, bit 1 = épinglé */
};
```

Marquer un enregistrement comme supprimé s'écrit `flags |= FLAG_DELETED;`, le tester s'écrit `flags & FLAG_DELETED`, et l'effacer s'écrit `flags &= ~FLAG_DELETED;`. Vous donnerez à la structure une vraie place dans le chapitre sur les structures ; ici, l'essentiel est que les *types* décident déjà du nombre d'octets qu'un enregistrement coûte sur le disque. Les trois champs font 7 octets, et pourtant `sizeof(struct record_header)` vaut 8 sur une machine courante : le compilateur ajoute du *remplissage* pour aligner les champs. Le pourquoi, et la façon de le maîtriser, relèvent du chapitre sur les structures.

## Pratique : évaluer à la main

```exercise
En C, quelle est la valeur de l'expression `7 / 2` ? Répondez par le nombre.
--- answer
3
--- explain
Les deux opérandes sont des entiers : la division est entière et la partie décimale est abandonnée.
--- hint
Aucun des deux opérandes n'a de virgule.
```


```exercise
Quelle est la valeur de `5 & 3` ? Répondez par le nombre.
--- answer
1
--- explain
5 s'écrit 101 et 3 s'écrit 011 en binaire ; seul le dernier bit est à 1 dans les deux, le résultat est donc 001.
--- hint
Écrivez les deux nombres en binaire et gardez les bits à 1 dans les deux.
```


```exercise
Quelle est la valeur de `1 << 4` ? Répondez par le nombre.
--- answer
16
--- explain
Décaler de 4 vers la gauche multiplie par 2 quatre fois : 1 × 16.
--- hint
Chaque décalage à gauche double la valeur.
```


```exercise
Un `unsigned char` contient 255 et vous ajoutez 1. Que contient-il maintenant ? Répondez par le nombre.
--- answer
0
--- explain
Les types non signés bouclent : 256 ne tient pas sur 8 bits, la valeur repart donc à 0.
--- hint
Le maximum d'une valeur non signée sur 8 bits est 255.
```


## À retenir : types et expressions

- Un type fixe la taille d'une valeur et la façon de lire ses octets. Choisissez-le comme on choisit un format.
- Utilisez les types de `<stdint.h>` (`uint8_t`, `uint32_t`, ...) quand la taille exacte compte.
- La division entière abandonne la partie décimale ; les conversions mixtes peuvent perdre des bits sans bruit.
- `&&` et `||` s'arrêtent tôt ; `=` n'est pas `==`.
- Les opérateurs de bits rangent et lisent beaucoup d'indicateurs dans un seul nombre : décaler, masquer, tester.
- En cas de doute sur les priorités, ajoutez des parenthèses.

```quiz
Quel type choisir pour un champ qui doit faire exactement 16 bits dans un format de fichier ?
- [ ] `int`
- [ ] `long`
- [x] `uint16_t`
- [ ] `char`
> `int` et `long` ne garantissent que des tailles minimales ; `uint16_t` fait exactement 16 bits.
```

```quiz
Que range `double average = 7 / 2;` dans `average` ?
- [ ] 3,5
- [x] 3,0
- [ ] 4,0
- [ ] Cela ne compile pas
> La division est faite d'abord sur des entiers (ce qui donne 3), puis convertie en double.
```

```quiz
Pourquoi `if (p != NULL && p->count > 0)` est-il sûr ?
- [ ] Le compilateur ajoute une vérification cachée
- [x] `&&` s'arrête au premier opérande faux : `p->count` n'est lu que si `p` n'est pas NULL
- [ ] NULL vaut 1
- [ ] Les deux côtés s'exécutent toujours, mais les erreurs sont ignorées
> L'évaluation paresseuse permet au second test de s'appuyer sur le premier.
```

```quiz
Comment effacer le bit `FLAG_DELETED` dans `flags` sans toucher aux autres bits ?
- [ ] `flags = FLAG_DELETED;`
- [ ] `flags |= FLAG_DELETED;`
- [x] `flags &= ~FLAG_DELETED;`
- [ ] `flags ^= flags;`
> `~FLAG_DELETED` a tous les bits à 1 sauf celui-là ; le ET garde tous les autres.
```

```quiz
Dans `chmod 755 file`, que signifie le chiffre 5 (le second) ?
- [ ] Lecture et écriture
- [ ] Écriture et exécution
- [x] Lecture et exécution, pour le groupe
- [ ] Lecture seule, pour tout le monde
> 5 vaut 101 en binaire : lecture (4) plus exécution (1). Les trois chiffres sont propriétaire, groupe et autres.
```

```flashcard
Pourquoi utiliser les types de `<stdint.h>` comme `uint8_t` ou `uint32_t` ?
---
Quand la taille exacte compte : leur largeur est fixe, alors que la taille de `int` ou de `long` dépend de la plateforme.
```

```flashcard
Que fait `if (x = 3)` ?
---
Elle affecte 3 à `x`, puis teste le résultat : 3 est non nul, la condition est donc toujours vraie. On voulait probablement écrire `==`.
```
