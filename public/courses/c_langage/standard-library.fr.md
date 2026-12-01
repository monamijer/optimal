# Annexe B : la bibliothèque standard, en-tête par en-tête

> Objectifs : savoir ce que propose chaque en-tête standard, et les trois ou quatre pièges qui l'accompagnent.

La bibliothèque standard est assez petite pour être connue par cœur. Chaque fonction ci-dessous est déclarée dans l'en-tête qui nomme son groupe. Les exemples ont été compilés et exécutés avec `gcc -std=c17 -Wall -Wextra`.

## stdio.h : entrées et sorties

`printf`, `fprintf`, `snprintf`, `fgets`, `sscanf`, `fopen`, `fclose`, `fread`, `fwrite`, `perror`. Voir [la sortie formatée](/courses/c_langage#sortie-formatee-avec-printf).

Piège : `snprintf` renvoie la longueur que le texte **aurait eue**, pas le nombre d'octets écrits. Un résultat plus grand que le tampon veut dire que le texte a été coupé :

```c
char small[8];
int would = snprintf(small, sizeof small, "%s", "kernel panic");
printf("%d [%s]\n", would, small);   /* 12 [kernel ] */
```

Elle écrit toujours le zéro final : le tampon contient donc au plus 7 caractères. Comparez le résultat avec `sizeof small` pour détecter une coupure.

## string.h : texte et mémoire brute

| Fonction | Usage |
|---|---|
| `strlen(s)` | longueur, sans le zéro final |
| `strcmp(a, b)` | négatif, nul ou positif : comparer, jamais `==` |
| `strncpy`, `strncat` | copies bornées ; lisez leurs règles avant usage, `strncpy` peut ne pas écrire de zéro final |
| `strchr`, `strstr` | chercher un caractère ou un texte |
| `memcpy(d, s, n)` | copier des octets ; les zones ne doivent **pas** se chevaucher |
| `memmove(d, s, n)` | copier des octets ; chevauchement permis |
| `memcmp`, `memset` | comparer ou remplir des octets |

Le chevauchement est le piège. Décaler du texte dans le même tampon demande `memmove` :

```c
char buf[16];
memcpy(buf, "abc", 4);
memmove(buf + 1, buf, 4);   /* buf vaut maintenant "aabc" */
```

## stdlib.h : mémoire, conversion, sortie

- `malloc`, `calloc`, `realloc`, `free` : [l'allocateur du chapitre 8](/courses/c_langage#un-exemple-avance--comment-fonctionne-malloc) montre ce qu'elles font.
- `exit`, `abort`, `atexit` ; `qsort`, `bsearch` : [pointeurs vers des fonctions](/courses/c_langage#pointeurs-de-fonctions).
- `strtol`, `strtod` convertissent du texte en nombres. Contrairement à `atoi`, elles disent où elles se sont arrêtées et si le nombre était trop grand :

```c
char *end;
errno = 0;
long v = strtol("42abc", &end, 10);    /* v vaut 42, end pointe sur "abc" */
v = strtol("99999999999999999999", &end, 10);
/* v vaut LONG_MAX et errno == ERANGE */
```

Mettez `errno` à 0 avant l'appel : une fonction ne le remet jamais à zéro pour vous, elle ne fait que le positionner en cas d'échec.

## ctype.h : classer les caractères

`isdigit`, `isalpha`, `isalnum`, `isspace`, `isupper`, `islower`, `toupper`, `tolower`. Elles travaillent sur un caractère, passé comme un `int` dont la valeur est celle d'un `unsigned char`. Avec un `char` simple, qui peut être négatif, convertissez d'abord : `isalpha((unsigned char)c)`. Les résultats sont non nuls pour vrai, pas forcément 1.

## math.h : mathématiques

`sqrt`, `pow`, `fabs`, `floor`, `ceil`, `sin`, `cos`, `log`, `exp`. Sous Linux, ajoutez `-lm` à l'édition de liens. Elles travaillent sur des `double` ; `sqrt(16.0)` vaut `4.0`. Ne comparez jamais deux `double` avec `==` après un calcul : comparez la différence à une petite tolérance.

## stdint.h et limits.h : tailles exactes et limites

`int32_t`, `uint8_t`, `uint64_t` portent leur largeur dans leur nom. `INT_MAX`, `LONG_MAX`, `CHAR_BIT`, `SIZE_MAX` donnent les limites de la machine. Utilisez-les plutôt que d'écrire 2147483647. Voir [types de base et leurs tailles](/courses/c_langage#types-de-base-et-leurs-tailles).

## stdarg.h : fonctions à nombre variable d'arguments

`va_list`, `va_start`, `va_arg`, `va_end` permettent d'écrire une fonction comme `printf`. La fonction doit avoir un moyen de savoir combien d'arguments il y a et de quel type ; le compilateur ne peut pas le vérifier, c'est pourquoi les formats de `printf` sont vérifiés à part par `-Wall`.

## assert.h et errno.h : bugs et échecs

- `assert(cond)` arrête un programme quand un **bug** est détecté ; `-DNDEBUG` la supprime : [assert](/courses/c_langage#assert--dire-ce-qui-doit-etre-vrai).
- `errno` contient la raison du dernier appel échoué, `strerror(errno)` la transforme en texte, `perror("open")` affiche les deux : `No such file or directory` pour `ENOENT`.

## Comment choisir

1. Lire ou écrire du texte ? `stdio.h`.
2. Comparer, copier ou chercher du texte ou des octets ? `string.h`.
3. De la mémoire, une conversion ou un tri ? `stdlib.h`.
4. Regarder un caractère ? `ctype.h`.
5. Autre chose (fichiers de bas niveau, répertoires, processus) ? Ce n'est plus la bibliothèque C mais le système, voir [l'interface avec Unix](/courses/c_langage#ou-sarrete-votre-programme-et-ou-commence-le-noyau).

## Pratique : choisir la fonction

```exercise
Quelle fonction copie des octets entre deux zones qui peuvent se chevaucher ? Répondez par le nom.
--- answer
memmove
--- explain
memcpy exige des zones séparées ; memmove gère correctement le chevauchement.
--- hint
Le nom dit qu'elle déplace de la mémoire.
```

```exercise
On appelle snprintf(small, 8, "%s", "kernel panic"). Que renvoie-t-elle ? Répondez par le nombre.
--- answer
12
--- explain
Elle renvoie la longueur que le texte complet aurait eue : « kernel panic » fait 12 caractères, même si seulement 7 plus le zéro final ont été rangés.
--- hint
Comptez les caractères du texte, pas ceux du tampon.
```

```exercise
Quel en-tête déclare strtol ? Répondez par le nom du fichier.
--- answer
stdlib.h
<stdlib.h>
--- explain
Les conversions comme strtol, avec malloc, qsort et exit, sont dans stdlib.h.
--- hint
L'en-tête à usage général.
```

## À retenir : la bibliothèque standard

- Un en-tête par thème : `stdio`, `string`, `stdlib`, `ctype`, `math`, `stdint`, `limits`, `stdarg`, `assert`, `errno`.
- `snprintf` donne la longueur qu'il aurait fallu ; `strtol` dit où elle s'est arrêtée et positionne `errno` ; `memmove` gère le chevauchement, `memcpy` non.
- Convertissez en `unsigned char` avant les fonctions de `ctype`, et liez `-lm` pour la bibliothèque mathématique.
- Tout ce qui touche aux fichiers de bas niveau ou aux processus relève du système, pas de la bibliothèque C.

```quiz
`snprintf` renvoie 15 et le tampon contient 8 octets. Que s'est-il passé ?
- [ ] L'appel a échoué
- [x] Le texte a été coupé : il fallait 15 caractères, et seuls 7 plus un zéro final ont été rangés
- [ ] Le tampon a grandi
- [ ] 15 octets ont été écrits au-delà de la fin
> snprintf n'écrit jamais au-delà de la taille donnée ; la valeur renvoyée indique la taille qui aurait été nécessaire.
```

```quiz
Pourquoi préférer `strtol` à `atoi` ?
- [ ] Elle est plus rapide
- [x] Elle indique où la conversion s'est arrêtée et détecte les valeurs hors limites
- [ ] Elle accepte toutes les langues
- [ ] Elle n'a pas besoin d'en-tête
> atoi renvoie 0 pour « 0 » comme pour un texte invalide ; strtol permet de les distinguer.
```

```quiz
Quel appel est un bug quand les zones se chevauchent ?
- [ ] `memmove(buf + 1, buf, 4)`
- [x] `memcpy(buf + 1, buf, 4)`
- [ ] `strlen(buf)`
- [ ] `memset(buf, 0, 4)`
> memcpy a un comportement indéfini sur des zones qui se chevauchent ; memmove est fait pour elles.
```

```quiz
Vous compilez un programme qui appelle `sqrt` et l'éditeur de liens signale une référence indéfinie. Quel est le remède habituel sous Linux ?
- [ ] Inclure stdio.h
- [x] Ajouter `-lm` à la fin de la commande de compilation
- [ ] Utiliser `float` au lieu de `double`
- [ ] Ajouter `-Wall`
> Les fonctions mathématiques sont dans une bibliothèque séparée qu'il faut lier.
```
