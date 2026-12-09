# Le contrôle du flux

> Objectifs : faire décider et répéter un programme, choisir la bonne boucle, et comprendre pourquoi les accolades et `break` ne sont pas des détails.

## Pourquoi le contrôle du flux est tout le jeu

Tout ce que vous avez écrit jusqu'ici s'exécutait de haut en bas. Les vrais programmes *choisissent* et *répètent*, et presque tout ce que vous rencontrerez d'utile prend l'une de deux formes construites avec ces outils :

- Un **arbre de décision** : un compilateur qui choisit comment traduire une instruction, une base de données qui choisit un plan d'exécution, un jeu qui choisit ce que signifie un clic.
- Une **machine à états** : un programme qui se souvient d'où il en est et lit un événement à la fois. Les analyseurs lexicaux, les analyseurs de protocoles réseau, le `wc` que vous avez écrit et la boucle de commandes de Redis sont de ce type.

Pensez à un réseau routier. `if` est une bifurcation, une boucle est un rond-point, `break` est une sortie. Le contrôle du flux, c'est le code de la route, et vous apprenez à le lire avant de conduire.

## Instructions et blocs

Une instruction se termine par `;`. Un **bloc** regroupe des instructions entre `{` et `}` et compte comme une seule instruction. Un bloc ouvre aussi une nouvelle portée : les variables qui y sont déclarées disparaissent à l'accolade fermante.

## If et else

```c
if (balance < 0)
    printf("overdrawn\n");
else if (balance == 0)
    printf("empty\n");
else
    printf("ok\n");
```

Un `else` appartient au `if` le plus proche qui n'en a pas encore. Sans accolades, cette règle peut surprendre :

```c
if (a > 0)
    if (b > 0)
        puts("both positive");
else                    /* appartient au if interne, quoi que dise l'indentation */
    puts("a is not positive");
```

L'indentation ment ; le compilateur ne la lit pas.

### Le bug qui a affaibli les contrôles TLS sur des appareils Apple

En 2014, une célèbre faille dans le code TLS d'Apple (le code qui vérifie le certificat d'un serveur) tenait à une ligne dupliquée :

```c
if ((err = SSLHashSHA1.update(&hashCtx, &signedParams)) != 0)
    goto fail;
    goto fail;      /* toujours exécuté : l'indentation le cachait */
```

Sans accolades, le second `goto fail;` ne faisait pas partie du `if`. Il s'exécutait à chaque fois, sautait la vérification de la signature, et `err` contenait encore une valeur de succès. Le remède est une habitude : **mettez toujours des accolades**, même autour d'une seule instruction.

## Switch

`switch` choisit parmi des constantes entières. C'est la forme naturelle d'un répartiteur de commandes, et MiniBase l'utilisera :

```c
switch (cmd) {
case CMD_GET:
    do_get(key);
    break;
case CMD_SET:
    do_set(key, value);
    break;
case CMD_DELETE:
    do_delete(key);
    break;
default:
    puts("unknown command");
    break;
}
```

Sans `break`, l'exécution *tombe* dans le cas suivant. C'est parfois utile (deux cas qui partagent une action) et le plus souvent un accident. Écrivez toujours `break`, et quand la chute est voulue, écrivez un commentaire qui le dit.

## Boucles : while, for, do-while

```c
while (condition) { ... }          /* teste d'abord : peut ne jamais s'exécuter */
for (init; condition; pas) { ... } /* pareil, avec le comptage sur une seule ligne */
do { ... } while (condition);      /* teste à la fin : s'exécute au moins une fois */
```

Choisissez selon la question que vous posez :

- « Répéter jusqu'à ce qu'il se passe quelque chose » : `while`.
- « Répéter n fois, ou sur un intervalle » : `for`.
- « Le faire une fois, puis recommencer si besoin » : `do`-`while`. Un cas typique est de redemander une saisie jusqu'à ce qu'elle soit valide.

Une boucle dans une boucle multiplie le travail. Deux boucles imbriquées sur n éléments font environ n × n pas, c'est pourquoi vous rencontrez **O(n²)** dans [Algorithmes : notation grand O](/courses/algorithms#notation-grand-o).

## Break, continue et la boucle qui s'arrête tôt

`break` quitte la boucle ou le switch le plus interne. `continue` passe au tour suivant de la boucle :

```c
for (int i = 0; i < n; i++) {
    if (values[i] < 0)
        continue;              /* ignorer les négatifs */
    if (values[i] == target)
        break;                 /* trouvé : arrêter de chercher */
    total += values[i];
}
```

## La recherche dichotomique en boucle

Vous pouvez maintenant écrire l'un des algorithmes les plus utiles de l'informatique. Sur un tableau trié, on regarde le milieu et on écarte la moitié à chaque fois (voir [Algorithmes : recherche dichotomique](/courses/algorithms#recherche-dichotomique) pour comprendre pourquoi il faut environ log₂ n pas) :

```c
int find(const int a[], int n, int target)
{
    int low = 0, high = n - 1;

    while (low <= high) {
        int mid = low + (high - low) / 2;   /* pas (low + high) / 2 : voir plus bas */
        if (a[mid] == target)
            return mid;
        if (a[mid] < target)
            low = mid + 1;
        else
            high = mid - 1;
    }
    return -1;                              /* non trouvé */
}
```

Le commentaire cache une histoire vraie : pendant des années, une version de bibliothèque de cet algorithme calculait `(low + high) / 2`, ce qui déborde quand le tableau dépasse environ un milliard d'éléments. Écrire `low + (high - low) / 2` ne coûte rien et ne peut pas déborder. Ce détail vient directement du chapitre précédent.

## Goto et étiquettes

`goto` saute vers une étiquette dans la même fonction. Il a mauvaise réputation : en 1968, Edsger Dijkstra a publié une lettre soutenant que les sauts sans restriction rendent les programmes impossibles à raisonner, et pour la plupart du code il avait raison. Il reste un schéma où les programmeurs C l'utilisent encore, y compris dans le noyau Linux : **une seule sortie qui nettoie après une erreur**.

```c
int load(const char *path)
{
    FILE *f = fopen(path, "rb");
    if (f == NULL)
        return -1;

    char *buffer = malloc(4096);
    if (buffer == NULL)
        goto close_file;

    if (fread(buffer, 1, 4096, f) == 0)
        goto free_buffer;

    /* ... utiliser les données ... */

    free(buffer);
    fclose(f);
    return 0;

free_buffer:
    free(buffer);
close_file:
    fclose(f);
    return -1;
}
```

Le C n'a ni exceptions ni nettoyage automatique : une erreur en cours de route doit libérer exactement ce qui a été acquis avant. Sauter en avant vers la bonne étiquette de nettoyage est plus clair que répéter le nettoyage dans chaque branche. En dehors de ce schéma, préférez les boucles et les fonctions.

## MiniBase, étape 3 : répartir les commandes

MiniBase comprend maintenant trois commandes. La boucle lit une ligne, extrait le premier mot, et un `switch` choisit l'action :

```c
#include <stdio.h>
#include <string.h>

enum command { CMD_UNKNOWN, CMD_GET, CMD_SET, CMD_QUIT };

static enum command parse(const char *word)
{
    if (strcmp(word, "get") == 0)  return CMD_GET;
    if (strcmp(word, "set") == 0)  return CMD_SET;
    if (strcmp(word, "quit") == 0) return CMD_QUIT;
    return CMD_UNKNOWN;
}

int main(void)
{
    char line[256], word[32];

    for (;;) {                                   /* boucler jusqu'à quit */
        printf("minibase> ");
        if (fgets(line, sizeof line, stdin) == NULL)
            break;                               /* fin de l'entrée */
        if (sscanf(line, "%31s", word) != 1)
            continue;                            /* ligne vide */

        switch (parse(word)) {
        case CMD_GET:  puts("(get: not implemented yet)"); break;
        case CMD_SET:  puts("(set: not implemented yet)"); break;
        case CMD_QUIT: puts("bye"); return 0;
        default:       puts("unknown command"); break;
        }
    }
    return 0;
}
```

Remarquez que la boucle utilise les trois outils de ce chapitre : `continue` pour une ligne vide, `break` pour la fin de l'entrée, `switch` pour la décision. Les prochains chapitres remplissent les branches vides.

## Pratique : suivre le flux

```exercise
Qu'affiche ce fragment ? Répondez par les chiffres seulement : for (int i = 0; i < 6; i++) { if (i % 2 == 0) continue; printf("%d", i); }
--- answer
135
--- explain
continue saute les valeurs paires de i : seuls 1, 3 et 5 sont affichés.
--- hint
Quelles valeurs de i rendent la condition i % 2 == 0 vraie ?
```

```exercise
Une boucle do-while a pour condition (0). Combien de fois son corps s'exécute-t-il ? Répondez par le nombre.
--- answer
1
--- explain
Un do-while teste sa condition après le corps : le corps s'exécute donc toujours au moins une fois.
--- hint
La condition est-elle testée avant ou après le premier passage ?
```

```exercise
Un switch a un case 1 sans break, suivi d'un case 2 qui affiche "B" et qui a un break. La valeur est 1. Combien de fois "B" est-il affiché ? Répondez par le nombre.
--- answer
1
--- explain
L'exécution tombe du case 1 dans le case 2 : le code du case 2 s'exécute donc une fois.
--- hint
Sans break, l'exécution continue dans le cas suivant.
```

## À retenir : le contrôle du flux

- Les décisions et les boucles sont les briques des arbres de décision et des machines à états.
- Mettez toujours des accolades ; le compilateur ne lit pas l'indentation.
- Terminez chaque `case` par `break`, sauf si la chute est voulue et commentée.
- `while` peut ne jamais s'exécuter, `do`-`while` au moins une fois ; des boucles imbriquées multiplient le coût.
- `goto` est acceptable pour une seule chose : un unique chemin de nettoyage après une erreur.

```quiz
Qu'affiche ce code ? int x = 0; if (x = 5) puts("yes"); else puts("no");
- [x] yes
- [ ] no
- [ ] Rien : il ne compile pas
- [ ] Cela dépend du compilateur
> x = 5 est une affectation dont la valeur est 5, ce qui compte comme vrai. C'est pourquoi -Wall le signale.
```

```quiz
Pourquoi le bug Apple « goto fail » se produit-il ?
- [ ] goto n'est pas permis après un if
- [x] Sans accolades, le second goto ne faisait pas partie du if, il s'exécutait donc toujours
- [ ] Le compilateur a supprimé une vérification
- [ ] L'étiquette fail n'existait pas
> L'indentation a trompé le lecteur ; les accolades rendent la structure explicite.
```

```quiz
Dans un switch, que se passe-t-il si un case n'a pas de break ?
- [ ] Le compilateur signale une erreur
- [x] L'exécution continue dans le cas suivant
- [ ] Le switch se termine
- [ ] Le cas default s'exécute
> Cette chute est légale, ce qui explique pourquoi un break oublié est un bug classique.
```

```quiz
Quelle boucle choisir quand le corps doit s'exécuter au moins une fois ?
- [ ] while
- [ ] for
- [x] do-while
- [ ] goto
> do-while teste sa condition après chaque passage, y compris le premier.
```

```quiz
Pourquoi la recherche dichotomique utilise-t-elle `low + (high - low) / 2` plutôt que `(low + high) / 2` ?
- [ ] C'est plus rapide
- [x] Additionner low et high peut déborder pour de très grands tableaux
- [ ] Cela donne un autre milieu
- [ ] Le compilateur l'exige
> La somme de deux grands indices peut dépasser l'intervalle d'un int ; la forme avec soustraction ne le peut pas.
```

```flashcard
Que se passe-t-il si l'on oublie le `break` à la fin d'un `case` ?
---
L'exécution continue dans le `case` suivant. À ne faire qu'exprès, et en le commentant.
```

```flashcard
Quelle est la différence entre `while` et `do`-`while` ?
---
`while` teste avant chaque tour : il peut s'exécuter zéro fois. `do`-`while` teste après : il s'exécute au moins une fois.
```
