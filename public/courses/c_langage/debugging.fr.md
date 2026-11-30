# Déboguer comme un professionnel

> Objectifs : transformer des erreurs mémoire invisibles en rapports lisibles, lire un plantage au lieu de le craindre, et garder MiniBase honnête grâce à une compilation qui se vérifie elle-même.

## Pourquoi ce chapitre existe

Les chapitres précédents vous ont donné beaucoup de puissance : pointeurs, `malloc`, accès direct à la mémoire. Le prix à payer est que le C ne vous arrête pas quand vous vous en servez mal. Une écriture hors des bornes peut ne pas planter à la ligne qui la cause ; elle peut abîmer quelque chose qui échoue dix secondes plus tard, ailleurs. C'est pourquoi les débutants ont peur des pointeurs.

La réponse n'est pas d'être plus prudent. C'est d'avoir **des outils qui voient ce que vous ne voyez pas**. Tout programmeur C sérieux, dans le noyau Linux ou dans une petite entreprise, utilise les mêmes quelques-uns : les avertissements du compilateur, les détecteurs (sanitizers), `valgrind`, `gdb` et les tests. Ce chapitre transforme la peur en routine.

Toutes les sorties ci-dessous sont réelles : j'ai exécuté ces programmes sur une machine Linux. Les adresses et les numéros de processus changent d'une exécution à l'autre, et les chemins sont raccourcis.

## Étape zéro : le compilateur sait déjà

Compilez avec `-g` (garder les noms et les numéros de ligne pour les outils), `-Wall -Wextra`, et sans optimisation (`-O0`) pendant le débogage. Plusieurs bugs de ce chapitre sont annoncés avant même que le programme s'exécute :

```text
d1.c:7:5: warning: '__builtin_memcpy' writing 6 bytes into a region of size 5 overflows the destination
d2.c:9:8: warning: 'total' is used uninitialized [-Wuninitialized]
```

(Le second avertissement apparaît avec l'optimisation activée ; en `-O0` le compilateur cherche moins loin. Une raison de plus pour essayer les deux.) Un avertissement est le rapport de bug le moins cher que vous obtiendrez jamais. Lisez-les tous.

## Les détecteurs (sanitizers) : le programme se vérifie lui-même

`-fsanitize=address,undefined` ajoute des vérifications à votre programme à la compilation. Il s'exécute plus lentement : on l'utilise en développement et pour les tests, pas dans la version finale. Voici un bug du chapitre 6, une erreur d'un cran : `"Linus"` demande 6 octets (cinq lettres et le zéro final), et seulement 5 ont été alloués.

```c
#include <stdlib.h>
#include <string.h>

int main(void)
{
    char *name = malloc(5);          /* room for "Ada" plus... */
    strcpy(name, "Linus");           /* ...but "Linus" needs 6 bytes with the final zero */
    free(name);
    return 0;
}
```

```text
==295==ERROR: AddressSanitizer: heap-buffer-overflow on address 0x502000000015 ...
WRITE of size 6 at 0x502000000015 thread T0
    #0 0x... in memcpy ...
    #1 0x... in main d1.c:7
0x502000000015 is located 0 bytes after 5-byte region [0x502000000010,0x502000000015)
allocated by thread T0 here:
    #0 0x... in malloc ...
    #1 0x... in main d1.c:6
```

Lisez-le comme un détective : *quoi* (une écriture de 6 octets), *où* (`d1.c`, ligne 7), *quelle mémoire* (juste après un bloc de 5 octets), et *qui l'a allouée* (ligne 6). Le programme s'arrête à la première erreur au lieu d'échouer plus tard.

Le même outil attrape l'utilisation d'une mémoire déjà libérée :

```text
==246==ERROR: AddressSanitizer: heap-use-after-free on address 0x502000000010 ...
READ of size 4 at 0x502000000010 thread T0
    #0 0x... in main d5.c:9
0x502000000010 is located 0 bytes inside of 4-byte region [0x502000000010,0x502000000014)
freed by thread T0 here:
```

Avec `-fsanitize=undefined`, l'outil signale aussi les dépassements d'entiers signés, les décalages trop grands et les autres comportements indéfinis du chapitre 2.

## Valgrind : quand on ne peut pas recompiler

`valgrind` exécute un programme non modifié dans un processeur simulé et surveille chaque accès mémoire. Il est encore plus lent, mais n'exige aucune compilation spéciale, et il trouve les fuites :

```c
#include <stdio.h>

int main(void)
{
    int total;                       /* never initialized */
    int values[3] = {1, 2, 3};
    for (int i = 0; i < 3; i++)
        total += values[i];
    if (total > 5)
        puts("big");
    return 0;
}
```

```text
$ valgrind ./d2
==254== Conditional jump or move depends on uninitialised value(s)
==254==    at 0x1091BC: main (d2.c:9)
```

Le programme affiche « big » ou non selon des valeurs au hasard, et rien ne plante : seul un outil peut le remarquer. Pour les fuites, lancez `valgrind --leak-check=full ./minibase` : il liste chaque bloc alloué et jamais libéré, avec la pile d'appels de l'allocation. Un programme sans fuite et sans erreur est ce que l'on vise ; la table de hachage du chapitre 6 y parvient.

## gdb : arrêter le temps

Un débogueur permet d'arrêter un programme et de regarder dedans. Voici un plantage typique. La fonction `find` renvoie `NULL` quand le nom n'est pas trouvé, et `age_of` utilise le résultat sans le vérifier :

```c
#include <stdio.h>

struct user { char name[16]; int age; };

static int age_of(const struct user *u)
{
    return u->age;                   /* what if u is NULL? */
}

static const struct user *find(const struct user *users, int n, const char *name)
{
    for (int i = 0; i < n; i++)
        if (users[i].name[0] == name[0])
            return &users[i];
    return NULL;                     /* not found */
}

int main(void)
{
    struct user users[2] = { { "Ada", 36 }, { "Linus", 55 } };
    printf("%d\n", age_of(find(users, 2, "Grace")));
    return 0;
}
```

Lancez-le et le shell affiche :

```text
Segmentation fault
```

et son code de sortie est 139, soit 128 plus 11, le numéro du signal `SIGSEGV` : un processus tué par un signal donne 128 plus le numéro du signal. Demandez maintenant à `gdb` ce qui s'est passé :

```text
$ gdb ./d3
(gdb) run
Program received signal SIGSEGV, Segmentation fault.
0x... in age_of (u=0x0) at d3.c:7
7	    return u->age;
(gdb) bt
#0  0x... in age_of (u=0x0) at d3.c:7
#1  0x... in main () at d3.c:21
(gdb) print u
$1 = (const struct user *) 0x0
```

Trois lignes racontent toute l'histoire : le plantage est dans `age_of` à la ligne 7, appelée depuis la ligne 21 de `main`, et `u` vaut `0x0`, un pointeur nul. La cause n'est pas dans `age_of` mais chez l'appelant, qui n'a jamais testé le résultat de `find`. La commande `bt` (backtrace) montre comment le programme est arrivé là ; on trouve le coupable en remontant la chaîne d'appels.

Les commandes à connaître :

| Commande | Ce qu'elle fait |
|---|---|
| `run` | démarrer le programme (`run < input.txt` pour rediriger) |
| `break file.c:20` ou `break function` | s'arrêter quand cette ligne ou cette fonction est atteinte |
| `next`, `step` | exécuter une ligne ; `step` entre dans un appel de fonction |
| `continue` | reprendre jusqu'au prochain point d'arrêt |
| `print x`, `print *p`, `print a[2]` | afficher une valeur |
| `bt`, `frame N` | la pile d'appels ; aller à un niveau de celle-ci |
| `watch x` | s'arrêter quand `x` change |
| `quit` | quitter |

C'est aussi ainsi que l'on suit une fonction récursive : un point d'arrêt dedans et `bt` montrent la pile d'appels que vous avez dessinée à la main dans [Algorithmes : suivre les appels](/courses/algorithms#pratique-suivre-les-appels).

## assert : dire ce qui doit être vrai

`assert(condition)` arrête le programme avec un message quand la condition est fausse. Utilisez-la pour ce qui ne peut être faux qu'à cause d'**un bug du programme** (une fonction appelée avec `n` égal à zéro), jamais pour ce qui peut arriver à l'exécution (un fichier qui n'existe pas) :

```c
#include <assert.h>
#include <stdio.h>

static double average(const int *v, int n)
{
    assert(n > 0);                   /* states what the function requires: a violated assumption stops here */
    long sum = 0;
    for (int i = 0; i < n; i++)
        sum += v[i];
    return (double)sum / n;
}

int main(void)
{
    int v[] = { 2, 4, 6 };
    printf("%.1f\n", average(v, 3));
    printf("%.1f\n", average(v, 0));
    return 0;
}
```

```text
d4: d4.c:6: average: Assertion `n > 0' failed.
```

Le message donne le fichier, la ligne et la fonction, et vous vous arrêtez à l'endroit où l'hypothèse s'est brisée, pas bien plus tard. Compiler avec `-DNDEBUG` supprime tous les `assert`, c'est pourquoi ils ne doivent jamais contenir de code qui a un effet de bord.

## Une méthode qui marche

Un outil n'est utile qu'à l'intérieur d'une routine :

1. **Reproduire** le problème de façon fiable. Un bug que l'on déclenche à la demande est à moitié résolu.
2. **Réduire** : retirer des entrées et du code jusqu'à obtenir le plus petit programme qui échoue encore. Le bug devient souvent évident en chemin.
3. **Supposer** une hypothèse, et la **vérifier** avec un outil ou un affichage sur `stderr`, au lieu de modifier le code au hasard.
4. **Corriger une seule chose**, relancer, et écrire un test pour qu'il ne revienne jamais.

Suivre à la main est aussi un savoir-faire de débogage : [suivre une recherche dichotomique](/courses/algorithms#pratique-suivre-une-recherche-dichotomique) entraîne la même habitude de suivre les valeurs pas à pas.

## MiniBase, étape 9 : une compilation qui se vérifie

MiniBase a maintenant tout ce qu'il faut pour être un vrai projet. Un `Makefile` donne deux compilations : la rapide, et une de débogage avec les détecteurs. Une règle `test` exécute la version de débogage sur une session fixe et compare la sortie à ce que vous attendez :

```text
CC     = gcc
CFLAGS = -std=c17 -Wall -Wextra

minibase: minibase.c
	$(CC) $(CFLAGS) -O2 $< -o $@

minibase-debug: minibase.c
	$(CC) $(CFLAGS) -g -O0 -fsanitize=address,undefined $< -o $@

test: minibase-debug
	sh test.sh ./minibase-debug

clean:
	rm -f minibase minibase-debug

.PHONY: test clean
```

Le script de test (un programme shell : le code de sortie de la comparaison est le code de sortie du test) :

```text
#!/bin/sh
# Smoke test: run a fixed session and compare the output with what we expect.
bin=${1:-./minibase}
data=$(mktemp)
rm -f "$data"

actual=$(printf 'set name Ada Lovelace\nget name\ndel name\nget name\nquit\n' | "$bin" "$data" 2>&1)
expected='minibase> OK
minibase> Ada Lovelace
minibase> OK
minibase> (nil)
minibase> '

if [ "$actual" = "$expected" ]; then
    echo "PASS"
else
    echo "FAIL"
    echo "--- expected"; echo "$expected"
    echo "--- actual";   echo "$actual"
    exit 1
fi
```

Lancez `make test`. Il affiche `PASS`, et les détecteurs l'auraient arrêté si une commande avait lu ou écrit là où elle ne devait pas. Ajoutez une ligne à la session chaque fois que vous ajoutez une commande ou corrigez un bug : un test est un bug qui ne peut plus revenir sans qu'on le remarque. (Les lignes d'action d'une règle de Makefile doivent commencer par une tabulation, pas par des espaces.)

## Où vous en êtes

Vous savez compiler un programme, lire et écrire sa mémoire, construire des structures et des tables, parler au noyau, et trouver vos propres bugs. C'est le contenu du livre qui a formé des générations de programmeurs, et la base de tout ce qui vient dans les couches suivantes : systèmes d'exploitation, compilateurs, bases de données, serveurs réseau. La meilleure étape suivante est de lire du vrai code ouvert : un petit projet comme Redis ou les premières versions de Git, ou un pilote Linux, en sachant que chaque idée que vous y rencontrez est une idée que vous avez déjà utilisée.

## Pratique : lire des rapports

```exercise
Quelle option du compilateur active AddressSanitizer ? Répondez par l'option exacte.
--- answer
-fsanitize=address
--- explain
-fsanitize=address ajoute les vérifications mémoire à la compilation ; on la combine souvent avec undefined : -fsanitize=address,undefined.
--- hint
L'option commence par -fsanitize.
```

```exercise
Un programme est tué par SIGSEGV, le signal numéro 11. Quel code de sortie le shell indique-t-il ? Répondez par le nombre.
--- answer
139
--- explain
Un processus tué par un signal donne 128 plus le numéro du signal : 128 + 11 = 139.
--- hint
Ajoutez 128 au numéro du signal.
```

```exercise
Dans gdb, quelle commande affiche la chaîne d'appels de fonctions qui a mené au plantage ? Répondez par la commande.
--- answer
bt
backtrace
where
--- explain
bt (backtrace) affiche la pile d'appels, de la fonction qui a planté jusqu'à main.
--- hint
Deux lettres, abréviation de backtrace.
```

## À retenir : débogage

- Le C ne vérifie pas vos accès mémoire ; les outils le font. Compilez avec `-g -Wall -Wextra`, et lisez chaque avertissement.
- `-fsanitize=address,undefined` s'arrête à la première erreur mémoire ou de comportement indéfini et dit quoi, où et qui a alloué.
- `valgrind` trouve les lectures non initialisées et les fuites sans recompiler.
- `gdb` montre où le plantage a eu lieu (`bt`) et les valeurs en jeu (`print`) ; la cause est souvent chez l'appelant.
- `assert` dit ce qui doit être vrai ; utilisez-le pour les bugs, pas pour les erreurs d'exécution.
- Reproduire, réduire, supposer, vérifier, corriger une seule chose, ajouter un test.

```quiz
Un programme se termine avec le code de sortie 139. Que s'est-il très probablement passé ?
- [ ] Il s'est exécuté correctement
- [ ] Il a appelé exit(139)
- [x] Il a été tué par une erreur de segmentation (signal 11)
- [ ] Il n'y avait plus de place sur le disque
> 139 vaut 128 plus le numéro de signal 11, SIGSEGV.
```

```quiz
Un rapport d'AddressSanitizer indique « heap-buffer-overflow ... 0 bytes after 5-byte region ». Que cela signifie-t-il ?
- [ ] Une chaîne était trop courte
- [x] Le programme a écrit juste après la fin d'un bloc de 5 octets
- [ ] La mémoire a été libérée deux fois
- [ ] La pile est pleine
> L'accès a eu lieu juste après la fin du bloc alloué : une erreur d'un cran.
```

```quiz
Dans gdb, un plantage montre `u=0x0` dans une fonction. Où est très probablement le vrai bug ?
- [ ] Dans le compilateur
- [x] Chez l'appelant, qui a passé un pointeur nul sans le vérifier
- [ ] Dans la bibliothèque C
- [ ] Dans le système d'exploitation
> La fonction a reçu NULL ; le code qui l'a produit et transmis aurait dû le tester.
```

```quiz
Quand `assert` est-il le bon outil ?
- [ ] Pour vérifier qu'un fichier existe
- [ ] Pour valider ce que l'utilisateur a tapé
- [x] Pour énoncer une condition qui ne peut échouer qu'à cause d'un bug du programme
- [ ] Pour gérer un disque plein
> Les conditions d'exécution demandent une vraie gestion d'erreur ; les assert documentent et attrapent les erreurs de programmation.
```

```quiz
Quelle est la première étape pour déboguer un échec ?
- [ ] Réécrire la fonction
- [ ] Ajouter des affichages au hasard partout
- [x] Le reproduire de façon fiable, puis le réduire au plus petit cas qui échoue
- [ ] Changer de langage
> Un échec reproductible et petit peut être examiné avec des outils ; un échec vague, non.
```
