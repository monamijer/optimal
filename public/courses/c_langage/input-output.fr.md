# Entrées et sorties

> Objectifs : lire et écrire du texte et des fichiers en sécurité, signaler les erreurs comme les autres programmes l'attendent, et faire en sorte que MiniBase se souvienne de ses données d'une exécution à l'autre.

## Pourquoi les entrées et les sorties décident de l'utilité d'un programme

Un programme qui ne peut ni recevoir de données ni livrer de résultats est une calculatrice sur laquelle personne ne peut appuyer. Et l'entrée est l'endroit où le monde confie à votre programme des *octets non fiables* : une erreur dans la façon de les lire est la source la plus courante de failles de sécurité en C.

Tout programme Unix démarre avec trois flux déjà ouverts :

- **stdin**, l'entrée (le clavier, ou un fichier, ou la sortie d'un autre programme) ;
- **stdout**, la sortie normale ;
- **stderr**, la sortie d'erreur, gardée séparée exprès.

Le shell connecte ces flux pour vous, sans que votre programme le sache :

```text
./count < book.txt              # stdin vient d'un fichier
./count > result.txt            # stdout va dans un fichier
./count 2> errors.txt           # seul stderr va dans un fichier
cat book.txt | ./count          # la sortie de cat devient l'entrée de count
```

C'est pourquoi le petit `wc` de la visite guidée est déjà un vrai outil : il travaille sur un fichier, sur un tube ou sur un clavier, sans aucun changement. Son coût est linéaire en la taille de l'entrée, voir [Algorithmes : pourquoi mesurer la complexité](/courses/algorithms#pourquoi-mesurer-la-complexite).

## Sortie formatée avec printf

`printf` construit du texte à partir d'une **chaîne de format** : les caractères ordinaires sont copiés, et chaque conversion en `%` consomme un argument.

```c
#include <stdio.h>

int main(void)
{
    int n = 42;
    double pi = 3.14159265;
    const char *name = "Ada";
    size_t size = sizeof n;

    printf("[%d] [%5d] [%-5d] [%05d]\n", n, n, n, n);      /* width, left-justify, zero padding */
    printf("[%x] [%o] [%c]\n", 255, 8, 'A');                /* hexadecimal, octal, character */
    printf("[%f] [%.2f] [%8.3f]\n", pi, pi, pi);            /* floating point and precision */
    printf("[%s] [%10s] [%-10s]\n", name, name, name);      /* strings */
    printf("[%zu] [%%]\n", size);                           /* size_t, and a literal percent sign */
    return 0;
}
```

Les conversions les plus utiles sont `%d` (int), `%u` (unsigned), `%ld` (long), `%zu` (`size_t`, le type de `sizeof`), `%f` (double), `%c` (caractère), `%s` (chaîne), `%x` (hexadécimal) et `%%`. Le compilateur ne peut pas toujours vérifier qu'une conversion correspond à son argument, mais `-Wall` vérifie les formats de `printf` : un `%d` donné à un `double` est un bug qu'il signalera.

### Fonctions à nombre variable d'arguments

`printf` est elle-même une fonction ordinaire, qui prend un format puis un nombre quelconque d'arguments. Vous pouvez écrire les vôtres avec `<stdarg.h>` ; `vfprintf` transmet les arguments :

```c
#include <stdarg.h>
#include <stdio.h>

/* Like printf, but writes to stderr with a prefix: a function with a variable number of arguments. */
static void log_msg(const char *fmt, ...)
{
    va_list ap;
    va_start(ap, fmt);
    fputs("[minibase] ", stderr);
    vfprintf(stderr, fmt, ap);
    fputc('\n', stderr);
    va_end(ap);
}

int main(void)
{
    log_msg("loaded %d keys from %s", 3, "data.mb");
    log_msg("done");
    return 0;
}
```

Un vrai programme s'en sert pour écrire des lignes de journal avec un préfixe commun, sur `stderr`.

## Entrée formatée, et pourquoi scanf est dangereuse

`scanf` lit et convertit directement l'entrée, ce qui paraît pratique et est un champ de mines : elle s'arrête au premier caractère qui ne convient pas, le laisse dans l'entrée, et un `%s` sans largeur écrit autant de caractères qu'il en reçoit, au-delà de la fin de votre tableau. Le schéma sûr est de lire une **ligne entière** avec une limite de taille, puis de la convertir :

```c
#include <stdio.h>

int main(void)
{
    char line[64];
    int age;

    printf("age? ");
    if (fgets(line, sizeof line, stdin) == NULL)         /* read a whole line: never overflows */
        return 1;
    if (sscanf(line, "%d", &age) != 1) {                 /* sscanf returns how many values it converted */
        fprintf(stderr, "not a number: %s", line);
        return 1;
    }
    printf("next year: %d\n", age + 1);
    return 0;
}
```

`fgets` n'écrit jamais plus de `sizeof line` octets, et `sscanf` renvoie le nombre de valeurs converties : une mauvaise entrée est donc détectée au lieu d'être ignorée.

### La fonction qui a été retirée du langage

La norme a eu `gets(line)`, qui lit une ligne *sans aucune limite*. En 1988, le ver Morris, l'un des premiers programmes à se propager sur Internet, a utilisé un appel à `gets` dans le service `fingerd` pour déborder un tampon et prendre le contrôle de machines. La fonction a été déclarée obsolète puis retirée du langage dans le C11, et les compilateurs avertissent encore quand on l'utilise. La leçon est générale : **toute lecture doit connaître la taille de l'endroit où elle écrit**.

## Fichiers

`fopen` ouvre un fichier et renvoie un `FILE *`, ou `NULL` en cas d'échec. Le mode est `"r"` (lecture), `"w"` (écriture, en effaçant le fichier) ou `"a"` (ajout). Testez toujours le résultat, et fermez avec `fclose`. Une écriture peut échouer tard : un programme soigneux vérifie donc aussi le résultat de `fclose`.

Lire un fichier ligne par ligne est la même boucle que lire le clavier, avec `f` à la place de `stdin`. `perror` affiche votre message suivi de la raison donnée par le système, sur `stderr`.

## Erreurs, stderr et code de sortie

Un programme bien élevé dit la vérité de deux façons : un message sur `stderr` pour un humain, et un **code de sortie** pour le programme qui l'a lancé. Par convention `0` veut dire succès et une valeur non nulle veut dire échec. `grep`, par exemple, renvoie 0 s'il a trouvé une correspondance, 1 s'il n'en a pas trouvé, et 2 si une erreur est survenue. Un script peut alors écrire `if grep -q error log; then ...`.

Voici un petit `grep` qui suit la même convention :

```c
#include <stdio.h>
#include <string.h>

/* usage: mygrep WORD FILE...   exit status: 0 = match found, 1 = no match, 2 = error */
int main(int argc, char *argv[])
{
    if (argc < 3) {
        fprintf(stderr, "usage: %s WORD FILE...\n", argv[0]);
        return 2;
    }

    int found = 0, failed = 0;
    for (int i = 2; i < argc; i++) {
        FILE *f = fopen(argv[i], "r");
        if (f == NULL) {
            perror(argv[i]);                 /* "name: No such file or directory" on stderr */
            failed = 1;
            continue;
        }
        char line[1024];
        while (fgets(line, sizeof line, f) != NULL)
            if (strstr(line, argv[1]) != NULL) {
                printf("%s: %s", argv[i], line);
                found = 1;
            }
        fclose(f);
    }
    return failed ? 2 : found ? 0 : 1;
}
```

Essayez-le. Remarquez qu'un fichier manquant est signalé sur `stderr` sans empêcher la lecture des autres, et que le code final permet à un script de distinguer « aucune correspondance » de « quelque chose s'est cassé » :

```text
./mygrep kernel notes.txt ; echo "status $?"
```

### Tampons : pourquoi la sortie apparaît parfois en retard

`stdout` est tamponnée : le texte est collecté et écrit par blocs. Sur un terminal, elle est vidée à chaque retour à la ligne ; quand elle est redirigée vers un fichier ou un tube, elle n'est vidée que lorsque le tampon est plein, quand le programme se termine, ou quand il appelle `fflush(stdout)`. `stderr` n'est pas tamponnée : les messages d'erreur apparaissent tout de suite. Si un programme plante, tout ce qui restait dans le tampon de `stdout` est perdu, ce qui est une raison classique du « il manque la dernière ligne ».

## La bibliothèque standard en un coup d'œil

Vous en avez déjà rencontré la plus grande partie. Comme une carte :

| En-tête | Ce qu'il offre |
|---|---|
| `<stdio.h>` | entrées et sorties, fichiers, familles `printf` et `scanf` |
| `<string.h>` | copier et comparer des chaînes et de la mémoire : `strlen`, `strcmp`, `strcpy`, `memcpy` |
| `<ctype.h>` | classer des caractères : `isdigit`, `isalpha`, `toupper` |
| `<stdlib.h>` | `malloc` et `free`, `exit`, `qsort`, conversions comme `strtol` |
| `<math.h>` | `sqrt`, `pow`, `sin` ; lier avec `-lm` sous Linux |

Préférez `strtol` à `atoi` pour convertir un texte en nombre : elle vous dit si le texte était valide.

## MiniBase, étape 7 : une mémoire qui survit

MiniBase peut maintenant sauvegarder ses entrées dans un fichier texte et les relire au démarrage. L'idée est un format assez simple pour être lu à l'œil nu : une entrée par ligne, la clé, une tabulation, la valeur. Le stockage reçoit une fonction qui visite chaque entrée (elle prend un pointeur de fonction, comme au chapitre 5), et `store_save` et `store_load` s'en servent :

```c
/* Calls fn(key, value, ctx) for every entry: a function pointer, as in chapter 5. */
void store_each(void (*fn)(const char *key, const char *value, void *ctx), void *ctx)
{
    for (int i = 0; i < BUCKETS; i++)
        for (const struct entry *e = table[i]; e != NULL; e = e->next)
            fn(e->key, e->value, ctx);
}

static void write_entry(const char *key, const char *value, void *ctx)
{
    fprintf((FILE *)ctx, "%s\t%s\n", key, value);      /* one entry per line, key and value separated by a tab */
}

int store_save(const char *path)
{
    FILE *f = fopen(path, "w");
    if (f == NULL)
        return -1;
    store_each(write_entry, f);
    return fclose(f) == 0 ? 0 : -1;                    /* fclose reports write errors too */
}

int store_load(const char *path)
{
    FILE *f = fopen(path, "r");
    if (f == NULL)
        return -1;                                     /* no file yet: not an error for the caller */
    char line[256];
    while (fgets(line, sizeof line, f) != NULL) {
        line[strcspn(line, "\n")] = '\0';
        char *tab = strchr(line, '\t');
        if (tab == NULL)
            continue;                                  /* skip a damaged line */
        *tab = '\0';
        store_set(line, tab + 1);
    }
    fclose(f);
    return 0;
}
```

Ajoutez une commande `save` à la table, appelez `store_load(path)` au démarrage (un fichier absent veut simplement dire une nouvelle base), et affichez `loaded <path>` sur `stderr` en cas de succès. Vérifiez :

```text
printf 'set name Ada Lovelace\nsave\nquit\n' | ./minibase
cat minibase.dat
printf 'get name\nquit\n' | ./minibase
```

La deuxième exécution affiche `Ada Lovelace` : les données ont survécu. C'est le principe de toute base de données, avec un format de fichier bien plus soigné.

## Pratique : entrées et sorties

```exercise
Un programme se termine par return 2. Qu'en conclut conventionnellement un script : succès ou échec ? Répondez par un mot.
--- answer
échec
echec
--- explain
Seul 0 veut dire succès. Toute autre valeur signale une erreur, et la valeur peut dire de quel type.
--- hint
Quel code de sortie veut dire succès ?
```

```exercise
Qu'affiche printf("[%5d]", 42), crochets compris ? Répondez par le texte exact, avec les espaces.
--- answer
[   42]
--- explain
La largeur 5 complète le nombre à gauche avec des espaces : trois espaces puis 42.
--- hint
Le nombre est affiché dans un champ de 5 caractères.
```

```exercise
Vers quel flux un message d'erreur doit-il aller : stdout ou stderr ? Répondez par un mot.
--- answer
stderr
--- explain
Les erreurs vont sur stderr : elles ne se mélangent pas à la sortie qu'un autre programme peut lire, et elles apparaissent encore quand stdout est redirigée.
--- hint
C'est le flux gardé séparé exprès.
```

## À retenir : entrées et sorties

- Un programme démarre avec stdin, stdout et stderr ; le shell peut les relier à des fichiers et à d'autres programmes.
- `printf` formate du texte ; ses conversions doivent correspondre à ses arguments (`-Wall` vérifie).
- Lisez une ligne avec `fgets` et convertissez-la avec `sscanf` ; ne lisez jamais dans un tampon sans limite de taille. `gets` a été retirée du langage pour cette raison.
- Testez chaque `fopen`, fermez ce que vous ouvrez, et signalez les échecs avec `perror` sur stderr.
- Renvoyez 0 en cas de succès et une valeur non nulle en cas d'échec, pour que les scripts puissent compter sur vous.
- `stdout` est tamponnée, `stderr` ne l'est pas.

```quiz
Pourquoi préférer `fgets` à `gets` ?
- [ ] fgets est plus rapide
- [x] fgets reçoit la taille du tampon : elle ne peut pas écrire au-delà de sa fin
- [ ] gets n'existe pas en C
- [ ] fgets retire le retour à la ligne
> gets n'a aucune limite de taille ; elle a été retirée du langage parce qu'elle ne peut pas être utilisée sans danger.
```

```quiz
Que renvoie `sscanf(line, "%d", &n)` quand le texte est « abc » ?
- [ ] 1
- [x] 0
- [ ] -1
- [ ] La valeur de n
> Elle renvoie le nombre de valeurs converties : aucune ici, ce qui permet au programme de détecter l'entrée invalide.
```

```quiz
Un script lance votre programme et vérifie `$?`. Que veut dire 0 ?
- [ ] Le programme n'a rien affiché
- [x] Le programme a réussi
- [ ] Le programme a planté
- [ ] Le programme n'a lu aucune entrée
> Le code de sortie 0 veut dire succès, par convention.
```

```quiz
Pourquoi vaut-il mieux écrire un message d'erreur sur stderr que sur stdout ?
- [ ] stderr est plus rapide
- [x] Il reste séparé de la sortie normale, qui peut être redirigée ou envoyée dans un tube vers un autre programme
- [ ] stdout ne peut pas afficher de texte
- [ ] stderr est toujours en couleur
> Rediriger stdout vers un fichier ne cache pas les erreurs à l'utilisateur.
```

```quiz
Un programme affiche une ligne avec printf puis plante, et la ligne n'apparaît jamais quand sa sortie va dans un fichier. Quelle est la raison la plus probable ?
- [ ] printf a échoué en silence
- [x] La ligne était encore dans le tampon de stdout et a été perdue dans le plantage
- [ ] Le fichier était en lecture seule
- [ ] stderr l'a avalée
> La sortie vers un fichier n'est vidée que quand le tampon est plein, à la fin, ou avec fflush.
```

```flashcard
Quelle est la façon sûre de lire une ligne ?
---
La lire avec `fgets`, qui prend une taille maximale, puis la convertir avec `sscanf`. `gets` a été retiré du langage parce qu'il ne peut pas limiter la taille.
```

```flashcard
Quelle est la différence de mise en tampon entre `stdout` et `stderr` ?
---
`stdout` est mis en tampon, `stderr` ne l'est pas : les messages d'erreur apparaissent tout de suite, alors que la sortie normale peut apparaître plus tard.
```
