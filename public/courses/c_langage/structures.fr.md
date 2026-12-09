# Structures : donner une forme aux données

> Objectifs : regrouper des valeurs liées dans une structure, construire des données chaînées avec les pointeurs et `malloc`, et voir comment les vrais systèmes s'organisent autour des structures.

## Pourquoi les structures changent tout

Jusqu'ici, une valeur était un nombre ou un caractère. Les choses réelles ont des *parties* : un utilisateur a un nom, un identifiant et un solde ; un processus a un état, un espace mémoire et des fichiers ouverts. Une **structure** regroupe des parties de types différents sous un seul nom. C'est la façon dont un programme dit « ceci est un enregistrement ».

Regardez de quoi sont faits les vrais systèmes :

- Chaque processus d'une machine Linux est décrit par une structure appelée `task_struct`, avec des centaines de champs : son identifiant, son état, sa mémoire, ses fichiers ouverts.
- Les listes, files et arbres du noyau sont des chaînes de structures reliées par des pointeurs.
- Redis et beaucoup d'autres bases de données gardent leurs données dans des structures atteintes par une **table de hachage** : un tableau de listes, où le hachage d'une clé indique dans quelle liste chercher.
- Les interpréteurs de langages dynamiques représentent chaque valeur par une structure avec une *étiquette de type* et une *union* de contenus possibles. Vous allez en construire une dans quelques minutes.

Si un pointeur est une adresse, une structure est une *forme* : elle dit au compilateur comment disposer plusieurs champs en mémoire, et où commence chacun.

## Déclarer et utiliser une structure

```c
#include <stdio.h>

struct point { double x, y; };

typedef struct {
    char name[16];
    struct point pos;
    int hp;
} Player;

static void heal(Player *p, int amount)      /* a pointer: the function changes the caller's struct */
{
    p->hp += amount;                          /* p->hp is (*p).hp */
}

static void show(const Player *p)
{
    printf("%s at (%.1f, %.1f) with %d hp\n", p->name, p->pos.x, p->pos.y, p->hp);
}

int main(void)
{
    Player team[2] = {
        { "Ada",   { 1.0, 2.5 }, 40 },
        { "Linus", { 0.0, 0.0 }, 55 },
    };

    heal(&team[0], 10);
    for (int i = 0; i < 2; i++)
        show(&team[i]);
    return 0;
}
```

- `.` atteint un champ d'une structure ; `->` l'atteint à travers un pointeur. `p->hp` est un raccourci pour `(*p).hp`.
- Une structure est copiée quand elle est passée par valeur. Pour les grandes, passez un pointeur (avec `const` si la fonction ne fait que lire).
- `typedef` donne un nom plus court à un type. `Player` ci-dessus est le même type que `struct player` le serait.
- Une structure peut en contenir une autre (`pos` dans `Player`), et vous pouvez faire des tableaux de structures, ce qui est la façon de stocker une table d'enregistrements.

### Le remplissage : les octets que vous n'avez pas demandés

Les champs d'une structure sont placés dans l'ordre, mais le compilateur peut laisser des trous inutilisés pour que chaque champ commence à une adresse qui convient au processeur. Une structure d'un champ de 4 octets, d'un de 2 et d'un de 1 ne fait pas 7 octets mais en général 8. L'opérateur `sizeof` dit la vérité, et `offsetof` (de `<stddef.h>`) donne la position d'un champ. Ne calculez jamais la taille d'une structure en additionnant les champs. Cela explique aussi pourquoi une structure écrite dans un fichier n'est pas un format de fichier portable : un autre compilateur peut placer les champs autrement.

## Structures auto-référentes : construire une liste chaînée

Une structure ne peut pas se contenir elle-même, mais elle peut contenir un **pointeur** vers une structure de son espèce. C'est tout ce qu'il faut pour une liste chaînée, un arbre ou un graphe :

```c
#include <stdio.h>
#include <stdlib.h>

struct node {
    int value;
    struct node *next;            /* a structure that points to another of its kind */
};

static struct node *push(struct node *head, int value)
{
    struct node *n = malloc(sizeof *n);
    if (n == NULL)
        return head;              /* out of memory: leave the list unchanged */
    n->value = value;
    n->next = head;               /* the new node points to the old head... */
    return n;                     /* ...and becomes the new head */
}

static struct node *remove_value(struct node *head, int value)
{
    struct node **link = &head;   /* the address of the pointer that points to the current node */
    while (*link != NULL) {
        if ((*link)->value == value) {
            struct node *dead = *link;
            *link = dead->next;   /* unlink it */
            free(dead);
            break;
        }
        link = &(*link)->next;
    }
    return head;
}

int main(void)
{
    struct node *list = NULL;
    for (int i = 1; i <= 4; i++)
        list = push(list, i * 10);
    list = remove_value(list, 20);

    for (const struct node *n = list; n != NULL; n = n->next)
        printf("%d ", n->value);
    putchar('\n');

    while (list != NULL) {
        struct node *next = list->next;
        free(list);
        list = next;
    }
    return 0;
}
```

Trois idées à retenir :

- `malloc` demande au système de la mémoire qui reste valide jusqu'à l'appel de `free`. Elle peut échouer et renvoyer `NULL` : vérifiez toujours. Chaque `malloc` a besoin d'exactement un `free`.
- Insérer en tête coûte pareil quelle que soit la longueur de la liste : voir [Algorithmes : insérer en tête en O(1)](/courses/algorithms#inserer-en-tete-en-o1), et [ce qu'est une liste chaînée](/courses/algorithms#le-principe).
- `remove_value` utilise un pointeur vers un pointeur (`struct node **link`), l'adresse du champ qui pointe vers le nœud courant. Cela évite un cas particulier pour la tête et c'est l'idiome utilisé partout dans le vrai code C. [Supprimer un nœud](/courses/algorithms#supprimer-un-nud) explique l'idée sans pointeurs de pointeurs ; comparez les deux.

Parcourir la liste est en O(n), alors qu'un tableau donne un accès direct : la [recherche linéaire](/courses/algorithms#recherche-lineaire) montre ce que cela coûte.

## Un exemple avancé : les listes du noyau vivent à l'intérieur des objets

Le noyau Linux n'a pas « une liste de tâches » dont chaque cellule contient une tâche. Il fait l'inverse : les *champs de liaison vivent à l'intérieur de la tâche elle-même*. Une même structure peut alors appartenir à plusieurs listes à la fois sans allocation supplémentaire, et le code des listes fonctionne pour tous les types d'objets. L'astuce est une macro qui retrouve l'objet à partir de l'adresse de son lien, grâce au décalage du champ :

```c
#include <stddef.h>
#include <stdio.h>

struct list_head { struct list_head *next, *prev; };

#define container_of(ptr, type, member) \
    ((type *)((char *)(ptr) - offsetof(type, member)))

struct task {
    int pid;
    struct list_head siblings;     /* the links live INSIDE the object */
};

static void list_init(struct list_head *h) { h->next = h->prev = h; }

static void list_add_tail(struct list_head *item, struct list_head *head)
{
    item->prev = head->prev;
    item->next = head;
    head->prev->next = item;
    head->prev = item;
}

int main(void)
{
    struct list_head tasks;
    struct task a = { .pid = 100 }, b = { .pid = 200 }, c = { .pid = 300 };

    list_init(&tasks);
    list_add_tail(&a.siblings, &tasks);
    list_add_tail(&b.siblings, &tasks);
    list_add_tail(&c.siblings, &tasks);

    for (struct list_head *p = tasks.next; p != &tasks; p = p->next)
        printf("pid %d\n", container_of(p, struct task, siblings)->pid);
    return 0;
}
```

`container_of` soustrait le décalage du champ `siblings` à son adresse et retrouve l'adresse de la `task` entière. Le `list_head` et le `container_of` du noyau sont en gros cela, avec plus de soin. Vous connaissez maintenant tous les ingrédients : structures, pointeurs, `offsetof`, macros et conversions.

## Tables d'enregistrements : une table de hachage

Une liste est lente à parcourir. Une **table de hachage** répartit les entrées sur de nombreuses listes courtes : une fonction transforme la clé en nombre, et le nombre choisit la liste. Chercher une clé, c'est calculer le nombre et parcourir une seule liste courte.

C'est le cœur du stockage de MiniBase. Le code utilise aussi `strcmp`, `strlen` et `strcpy` de `<string.h>` pour comparer et copier des chaînes, et alloue sa propre copie de chaque clé et de chaque valeur :

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define BUCKETS 64

struct entry {
    char *key;
    char *value;
    struct entry *next;           /* entries that share a bucket form a list */
};

static struct entry *table[BUCKETS];

static unsigned hash(const char *s)
{
    unsigned h = 5381;
    while (*s)
        h = h * 33 + (unsigned char)*s++;
    return h % BUCKETS;
}

static char *copy(const char *s)
{
    char *p = malloc(strlen(s) + 1);
    if (p != NULL)
        strcpy(p, s);
    return p;
}

static struct entry *lookup(const char *key)
{
    for (struct entry *e = table[hash(key)]; e != NULL; e = e->next)
        if (strcmp(e->key, key) == 0)
            return e;
    return NULL;
}

int store_set(const char *key, const char *value)
{
    struct entry *e = lookup(key);
    char *v = copy(value);
    if (v == NULL)
        return -1;
    if (e != NULL) {              /* the key exists: replace the value */
        free(e->value);
        e->value = v;
        return 0;
    }
    e = malloc(sizeof *e);
    if (e == NULL || (e->key = copy(key)) == NULL) {
        free(e);
        free(v);
        return -1;
    }
    e->value = v;
    unsigned h = hash(key);
    e->next = table[h];           /* insert at the head of the bucket: O(1) */
    table[h] = e;
    return 0;
}

const char *store_get(const char *key)
{
    struct entry *e = lookup(key);
    return e ? e->value : NULL;
}

int store_delete(const char *key)
{
    struct entry **link = &table[hash(key)];
    for (; *link != NULL; link = &(*link)->next)
        if (strcmp((*link)->key, key) == 0) {
            struct entry *dead = *link;
            *link = dead->next;
            free(dead->key);
            free(dead->value);
            free(dead);
            return 0;
        }
    return -1;
}

void store_free(void)
{
    for (int i = 0; i < BUCKETS; i++)
        while (table[i] != NULL)
            store_delete(table[i]->key);
}

int main(void)
{
    store_set("language", "C");
    store_set("kernel", "Linux");
    store_set("language", "C17");          /* replaces the value */
    store_delete("kernel");

    const char *v = store_get("language");
    printf("%s %s\n", v ? v : "(none)", store_get("kernel") ? "?" : "(deleted)");
    store_free();
    return 0;
}
```

Remarques sur les choix :

- La fonction de hachage (une multiplication par 33 et une addition, à partir de 5381) est un classique simple, et son résultat est ramené modulo le nombre de seaux.
- Chaque seau est une liste chaînée des entrées qui ont le même hachage : c'est le *chaînage*.
- Avec 64 seaux et peu d'entrées, une recherche coûte à peu près un hachage et une ou deux comparaisons, au lieu de tout lire. Le coût moyen est O(1) quand la table n'est pas trop pleine, mais une mauvaise fonction de hachage ou une table surchargée ramène O(n). L'étape suivante, pour une très grande table, est de l'agrandir quand elle se remplit.
- Les fonctions de libération rendent chaque `malloc`. Lancez le programme sous `valgrind --leak-check=full` ou avec `-fsanitize=address` : un programme correct ne signale rien. Le chapitre 9 montre comment utiliser ces outils.

## Unions et champs de bits

Une **union** ressemble à une structure dont les membres partagent la même mémoire : un seul est valide à la fois, et une *étiquette* rangée à côté dit lequel. C'est ainsi qu'un interpréteur stocke « un entier ou une chaîne » dans une seule case :

```c
#include <stdio.h>

enum kind { INT, TEXT };

struct value {
    enum kind kind;                /* the tag says which member is valid */
    union {
        long number;
        const char *text;
    } as;                          /* the members share the same memory */
};

static void print(const struct value *v)
{
    if (v->kind == INT)
        printf("%ld\n", v->as.number);
    else
        printf("\"%s\"\n", v->as.text);
}

struct flags { unsigned deleted : 1; unsigned pinned : 1; unsigned level : 4; };

int main(void)
{
    struct value a = { INT,  { .number = 42 } };
    struct value b = { TEXT, { .text = "hello" } };
    print(&a);
    print(&b);

    struct flags f = { .pinned = 1, .level = 9 };
    printf("%u %u %u\n", f.deleted, f.pinned, f.level);
    return 0;
}
```

Un **champ de bits** (`unsigned deleted : 1;`) nomme quelques bits dans un entier, comme dans les indicateurs d'un registre matériel ou d'un en-tête de protocole. Utilisez-le avec précaution : l'ordre des bits et la taille de la structure sont décidés par le compilateur ; pour un format de fichier ou un paquet réseau, les décalages et les masques (chapitre 2) sont le choix portable.

## MiniBase, étape 6 : un vrai stockage

Les commandes de MiniBase peuvent maintenant faire leur travail. Mettez le stockage ci-dessus dans son propre fichier (c'est le `store.c` de l'étape 4, avec la table de hachage à la place du tableau), et remplacez les commandes provisoires de l'étape 5 :

```c
static int cmd_set(const char *args)
{
    char key[32], value[64];
    if (sscanf(args, "%31s %63[^\n]", key, value) != 2)
        puts("usage: set KEY VALUE");
    else
        puts(store_set(key, value) == 0 ? "OK" : "error: out of memory");
    return 0;
}

static int cmd_get(const char *args)
{
    char key[32];
    if (sscanf(args, "%31s", key) != 1)
        puts("usage: get KEY");
    else {
        const char *v = store_get(key);
        puts(v ? v : "(nil)");
    }
    return 0;
}

static int cmd_del(const char *args)
{
    char key[32];
    if (sscanf(args, "%31s", key) != 1)
        puts("usage: del KEY");
    else
        puts(store_delete(key) == 0 ? "OK" : "(nil)");
    return 0;
}
```

Enregistrez `del` dans la table à côté de `get` et `set`, et appelez `store_free()` après la boucle principale. Essayez `set name Ada Lovelace`, `get name`, `del name`, `get name`. Les données vivent seulement en mémoire ; le prochain chapitre les écrit dans un fichier.

## Pratique : lire des structures

```exercise
Une structure a un champ int (4 octets) suivi d'un champ char (1 octet), et le compilateur la complète pour que la taille soit un multiple de 4. Que donne sizeof sur une telle machine ? Répondez par le nombre.
--- answer
8
--- explain
Le char prend 1 octet, puis 3 octets de remplissage sont ajoutés pour que la structure entière soit un multiple de 4 : 4 + 1 + 3 = 8.
--- hint
La taille est arrondie au multiple du plus grand alignement, ici 4.
```

```exercise
Quel opérateur atteint le champ next à travers un pointeur p vers une structure : le point ou la flèche ? Répondez par un mot.
--- answer
flèche
fleche
--- explain
p->next est un raccourci pour (*p).next ; le point s'utilise sur la structure elle-même, pas sur un pointeur.
--- hint
p->next est plus court que (*p).next.
```

```exercise
Un programme appelle malloc dix fois et free huit fois, sans autre changement. Combien de blocs sont perdus ? Répondez par le nombre.
--- answer
2
--- explain
Tout bloc alloué et jamais libéré est une fuite : 10 - 8 = 2.
--- hint
Chaque malloc a besoin d'exactement un free.
```

## À retenir : structures

- Une structure regroupe des champs de types différents ; `.` atteint un champ, `->` l'atteint à travers un pointeur.
- Les tailles incluent le remplissage : utilisez `sizeof` et `offsetof`, jamais une somme de champs.
- Une structure avec un pointeur vers son espèce construit des listes, des arbres et des graphes ; chaque `malloc` demande un `free`, et doit être vérifié.
- Le noyau range les liens des listes à l'intérieur des objets et retrouve l'objet avec `container_of`.
- Une table de hachage transforme une clé en seau : des recherches en O(1) en moyenne, avec une liste par seau.
- Une union avec étiquette stocke l'un de plusieurs types ; les champs de bits sont pratiques mais non portables pour les formats de fichiers.

```quiz
Que signifie `p->x` quand `p` est un pointeur vers une structure ?
- [ ] L'adresse de x
- [x] La même chose que (*p).x : le champ x de la structure pointée par p
- [ ] Une copie de la structure entière
- [ ] L'élément suivant d'un tableau
> La flèche suit le pointeur puis sélectionne le champ.
```

```quiz
Pourquoi `malloc` est-il suivi d'un test contre NULL ?
- [ ] Parce que malloc renvoie la taille du bloc
- [x] Parce qu'elle peut échouer et renvoyer NULL quand la mémoire manque
- [ ] Parce que NULL est l'adresse du premier octet
- [ ] Pour mettre la mémoire à zéro
> Utiliser un pointeur NULL est un plantage ; échouer proprement vaut mieux.
```

```quiz
Pourquoi l'insertion en tête d'une liste chaînée est-elle en O(1) ?
- [ ] Parce que la liste est triée
- [x] Parce que seuls le nouveau nœud et le pointeur de tête changent, quelle que soit la longueur
- [ ] Parce que malloc est instantané
- [ ] Parce qu'aucun pointeur n'est en jeu
> Aucun élément n'est déplacé, contrairement à une insertion au début d'un tableau.
```

```quiz
Dans une table de hachage avec chaînage, que fait la fonction de hachage ?
- [ ] Elle trie les clés
- [x] Elle transforme la clé en un nombre qui choisit le seau à parcourir
- [ ] Elle chiffre la valeur
- [ ] Elle supprime les clés en double
> Le hachage localise une liste courte au lieu de parcourir toutes les entrées.
```

```quiz
À quoi sert l'étiquette d'une « union étiquetée » ?
- [ ] À agrandir l'union
- [x] À indiquer quel membre de l'union est actuellement valide
- [ ] À libérer la mémoire
- [ ] À aligner les champs
> Les membres partagent la mémoire : le programme doit donc retenir lequel il a rangé.
```

```flashcard
Comment le noyau construit-il des listes avec des structures, et comment retrouve-t-il l'objet à partir d'un maillon ?
---
Il stocke les liens de liste dans les objets eux-mêmes et retrouve l'objet avec `container_of`.
```

```flashcard
Pourquoi utiliser `sizeof` plutôt que d'additionner la taille des champs ?
---
Le compilateur ajoute du remplissage pour aligner les champs : une structure peut être plus grande que la somme de ses champs.
```
