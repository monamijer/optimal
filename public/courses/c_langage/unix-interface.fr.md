# L'interface avec Unix

> Objectifs : parler directement au système d'exploitation avec des appels système, voir ce que fait la bibliothèque standard en dessous, et comprendre comment fonctionne `malloc`.

## Où s'arrête votre programme et où commence le noyau

Votre programme ne peut toucher ni un disque, ni un écran, ni le réseau par lui-même. Il *demande au noyau*, par une courte liste de fonctions appelées **appels système** : `open`, `read`, `write`, `close`, et quelques centaines d'autres. La bibliothèque standard que vous avez utilisée au chapitre précédent (`fopen`, `printf`, `fgets`) est une couche confortable construite par-dessus.

Pourquoi apprendre la couche en dessous ?

- On voit ce qui se passe vraiment. Quand vous appelez `printf`, un appel système `write` envoie finalement les octets. Le savoir explique les tampons, les écritures partielles et les programmes lents.
- C'est ainsi qu'est écrit tout outil Unix : `cat`, `cp`, `ls`, les shells, les serveurs web et les moteurs de bases de données.
- Cela rend le système Linux *lisible* : `strace` permet d'observer les appels système de n'importe quel programme.

Ces fonctions font partie de **POSIX**, la norme Unix : elles fonctionnent sous Linux et macOS, et sous Windows grâce à WSL. Avec `-std=c17`, certaines déclarations sont cachées si on ne les demande pas ; mettez `#define _POSIX_C_SOURCE 200809L` avant vos inclusions (ou compilez avec `-std=gnu17`).

## Descripteurs de fichiers

Unix a une idée simple : presque tout est un fichier, et un fichier ouvert est un petit entier appelé **descripteur de fichier**. Les trois premiers sont toujours prêts : **0** est stdin, **1** est stdout et **2** est stderr. Un fichier sur disque, un terminal, un tube entre programmes et une connexion réseau s'utilisent avec les mêmes quatre appels. C'est pourquoi `cat file | grep x > out` fonctionne : le shell ouvre le fichier et fait pointer les descripteurs 0 et 1 au bon endroit avant de lancer votre programme.

## Lire et écrire : read, write, open, close

```c
#include <fcntl.h>
#include <stdio.h>
#include <unistd.h>

/* mycat [FILE...]: copy files (or stdin) to stdout using system calls directly */
static int copy_fd(int in, int out)
{
    char buf[4096];
    ssize_t n;
    while ((n = read(in, buf, sizeof buf)) > 0)        /* read returns how many bytes it got; 0 means end of file */
        if (write(out, buf, (size_t)n) != n)           /* write may write less than asked: here we treat it as an error */
            return -1;
    return n < 0 ? -1 : 0;
}

int main(int argc, char *argv[])
{
    int status = 0;
    if (argc == 1)
        return copy_fd(0, 1) == 0 ? 0 : 1;             /* descriptor 0 is stdin, 1 is stdout */

    for (int i = 1; i < argc; i++) {
        int fd = open(argv[i], O_RDONLY);
        if (fd < 0) {
            perror(argv[i]);
            status = 1;
            continue;
        }
        if (copy_fd(fd, 1) != 0) {
            perror("copy");
            status = 1;
        }
        close(fd);
    }
    return status;
}
```

Des détails qui comptent :

- `read(fd, buf, size)` renvoie le nombre d'octets réellement lus : il peut être inférieur à ce que vous avez demandé, et **0 veut dire fin de fichier**. Une valeur négative est une erreur (regardez `errno`, ou appelez `perror`).
- `write` peut aussi écrire moins d'octets que demandé, par exemple sur un disque plein ou une connexion réseau lente. Un programme soigneux boucle jusqu'à ce que tout soit écrit ; ce petit programme traite une écriture courte comme une erreur.
- Lire par blocs de 4096 octets coûte beaucoup moins cher que lire un octet à la fois, parce que chaque appel système a un coût fixe. C'est exactement ce que fait pour vous le tampon d'un `FILE *` : `getchar` ne fait pas un appel système par caractère.

## Le voir se produire avec strace

`strace` lance un programme et affiche chaque appel système qu'il fait. Sur une machine Linux typique, lancer `strace ./mycat a.txt` montre, parmi les lignes du chargement du programme :

```text
openat(AT_FDCWD, "a.txt", O_RDONLY)     = 3
read(3, "hello\nworld\n", 4096)         = 12
write(1, "hello\nworld\n", 12)          = 12
read(3, "", 4096)                       = 0
close(3)                                = 0
```

Le fichier a reçu le descripteur 3 (0, 1 et 2 étaient pris), `read` a renvoyé 12 octets, `write` les a envoyés au descripteur 1, et le `read` suivant a renvoyé 0 : fin de fichier. Votre programme, vu par le noyau. Essayez sur `./minibase` pour voir quand il écrit vraiment sur le disque.

## Créer et copier des fichiers : creat, drapeaux d'open, unlink

```c
#include <fcntl.h>
#include <stdio.h>
#include <unistd.h>

/* mycp SRC DST */
int main(int argc, char *argv[])
{
    if (argc != 3) {
        fprintf(stderr, "usage: %s SRC DST\n", argv[0]);
        return 2;
    }
    int in = open(argv[1], O_RDONLY);
    if (in < 0) { perror(argv[1]); return 1; }

    int out = open(argv[2], O_WRONLY | O_CREAT | O_TRUNC, 0644);   /* 0644 = rw-r--r-- (octal, chapter 2) */
    if (out < 0) { perror(argv[2]); close(in); return 1; }

    char buf[4096];
    ssize_t n;
    while ((n = read(in, buf, sizeof buf)) > 0)
        if (write(out, buf, (size_t)n) != n) { perror("write"); n = -1; break; }

    close(in);
    if (close(out) < 0)
        n = -1;
    return n < 0 ? 1 : 0;
}
```

`open` prend des drapeaux combinés avec `|` (les opérateurs de bits du chapitre 2) : `O_RDONLY`, `O_WRONLY`, `O_CREAT` (créer s'il manque), `O_TRUNC` (le vider), `O_APPEND`. Le troisième argument, utilisé avec `O_CREAT`, est le mode de permissions du nouveau fichier : `0644` est `rw-r--r--`, l'octal que vous avez décodé au chapitre 2. `unlink(path)` supprime un nom, ce que fait la commande `rm`. Notez les vérifications : `close` peut signaler une erreur d'écriture qui n'apparaît qu'à la fin, un programme soigneux la teste donc aussi.

## Accès direct : lseek

Un fichier a une position courante, déplacée par chaque lecture et écriture. `lseek` la déplace directement : on peut ainsi atteindre la fin d'un très gros fichier sans lire ce qui précède :

```c
#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

/* mytail N FILE: print the last N bytes of a file, jumping straight to them with lseek */
int main(int argc, char *argv[])
{
    if (argc != 3) { fprintf(stderr, "usage: %s N FILE\n", argv[0]); return 2; }
    long n = strtol(argv[1], NULL, 10);
    int fd = open(argv[2], O_RDONLY);
    if (fd < 0) { perror(argv[2]); return 1; }

    off_t size = lseek(fd, 0, SEEK_END);              /* the position of the end is the size */
    off_t start = size > n ? size - n : 0;
    lseek(fd, start, SEEK_SET);                       /* no need to read what comes before */

    char buf[4096];
    ssize_t got;
    while ((got = read(fd, buf, sizeof buf)) > 0)
        if (write(1, buf, (size_t)got) != got) return 1;
    close(fd);
    return 0;
}
```

C'est ainsi qu'une base de données trouve l'enregistrement numéro 1 000 000 : elle multiplie la taille d'un enregistrement par le numéro, appelle `lseek`, et lit. C'est la même idée que l'[accès direct dans un tableau](/courses/algorithms#acces-direct-en-o1), appliquée à un fichier.

## Lister un répertoire

Un répertoire est un fichier dont le contenu est une liste de noms. Les fonctions `opendir`, `readdir` et `closedir` le parcourent, et `stat` donne la taille et d'autres propriétés d'une entrée :

```c
#include <dirent.h>
#include <stdio.h>
#include <sys/stat.h>

/* myls [DIR]: list the entries of a directory with their sizes */
int main(int argc, char *argv[])
{
    const char *dir = argc > 1 ? argv[1] : ".";
    DIR *d = opendir(dir);
    if (d == NULL) { perror(dir); return 1; }

    struct dirent *e;
    while ((e = readdir(d)) != NULL) {
        char path[1024];
        struct stat st;
        snprintf(path, sizeof path, "%s/%s", dir, e->d_name);   /* snprintf never writes past the buffer */
        if (stat(path, &st) == 0)
            printf("%10lld  %s\n", (long long)st.st_size, e->d_name);
    }
    closedir(d);
    return 0;
}
```

Pour lister tout un arbre, appelez à nouveau la fonction pour chaque sous-répertoire : les répertoires contiennent des répertoires, une forme que la [récursivité](/courses/algorithms#une-fonction-qui-sappelle-elle-meme) traite naturellement. Les commandes `find` et `du` font exactement cela.

## Un exemple avancé : comment fonctionne malloc

Vous utilisez `malloc` et `free` depuis le chapitre 6. Ce n'est pas de la magie : une bibliothèque gère une grande zone de mémoire obtenue du noyau (avec des appels comme `brk` ou `mmap`) et la découpe en blocs. Une *liste libre* retient quels blocs sont disponibles. Voici un petit allocateur qui travaille dans un tableau de taille fixe, avec les mêmes ingrédients qu'un vrai :

```c
#include <stddef.h>
#include <stdio.h>
#include <string.h>

/* A tiny allocator: a first-fit free list inside a fixed arena. */
#define ARENA_SIZE 4096

union header {                       /* the union forces the header to be aligned for any type */
    struct {
        size_t size;                 /* size of the usable block that follows */
        int    free;
    } s;
    max_align_t align;
};
typedef union header Header;

static unsigned char arena[ARENA_SIZE];
static int ready;

static Header *next_block(Header *h)
{
    unsigned char *p = (unsigned char *)(h + 1) + h->s.size;
    return p < arena + ARENA_SIZE ? (Header *)p : NULL;
}

void *my_alloc(size_t n)
{
    if (!ready) {                    /* the whole arena starts as one big free block */
        Header *first = (Header *)arena;
        first->s.size = ARENA_SIZE - sizeof(Header);
        first->s.free = 1;
        ready = 1;
    }
    n = (n + sizeof(Header) - 1) / sizeof(Header) * sizeof(Header);   /* round up to the alignment */

    for (Header *h = (Header *)arena; h != NULL; h = next_block(h)) {
        if (!h->s.free || h->s.size < n)
            continue;
        if (h->s.size >= n + 2 * sizeof(Header)) {                    /* big enough to split */
            Header *rest = (Header *)((unsigned char *)(h + 1) + n);
            rest->s.size = h->s.size - n - sizeof(Header);
            rest->s.free = 1;
            h->s.size = n;
        }
        h->s.free = 0;
        return h + 1;
    }
    return NULL;                     /* no block is large enough */
}

void my_free(void *p)
{
    if (p == NULL)
        return;
    Header *h = (Header *)p - 1;
    h->s.free = 1;
    for (Header *a = (Header *)arena; a != NULL; a = next_block(a)) {   /* merge neighbouring free blocks */
        Header *b = next_block(a);
        while (a->s.free && b != NULL && b->s.free) {
            a->s.size += sizeof(Header) + b->s.size;
            b = next_block(a);
        }
    }
}

int main(void)
{
    char *a = my_alloc(100), *b = my_alloc(200), *c = my_alloc(50);
    strcpy(a, "first");
    strcpy(b, "second");
    printf("%s %s %d\n", a, b, c != NULL);

    my_free(b);                      /* a hole in the middle... */
    char *d = my_alloc(150);         /* ...is reused */
    printf("%d\n", d == b);

    my_free(a); my_free(c); my_free(d);
    char *big = my_alloc(ARENA_SIZE - 2 * sizeof(Header));   /* after merging, a big block fits again */
    printf("%d\n", big != NULL);
    return 0;
}
```

Lisez-le lentement, car il contient une bonne part de ce que vous avez appris :

- Chaque bloc commence par un **en-tête** qui contient sa taille et s'il est libre : une structure (chapitre 6). L'union avec `max_align_t` garantit que la mémoire donnée à l'utilisateur est alignée pour n'importe quel type.
- `my_alloc` parcourt les blocs jusqu'à en trouver un libre assez grand (*premier ajustement*), et le **découpe** quand il est plus grand que nécessaire.
- `my_free` marque le bloc libre et **fusionne** les blocs libres voisins, pour que la mémoire ne se brise pas en miettes inutilisables.
- L'arithmétique de pointeurs (`h + 1`, `(Header *)p - 1`) passe d'un en-tête à ses données, comme au chapitre 5.

Le coût est en O(n) dans le nombre de blocs, comme un parcours de [liste chaînée](/courses/algorithms#le-principe). Les vrais allocateurs utilisent plusieurs listes par taille et d'autres astuces pour être bien plus rapides, mais le principe est celui-ci. Cela explique aussi les bugs du chapitre 6 : écrire au-delà de la fin d'un bloc détruit l'en-tête du suivant, et `free` sur un mauvais pointeur lit un en-tête qui n'existe pas.

## MiniBase, étape 8 : sauvegarder sans perdre de données

Si la machine s'arrête pendant que `store_save` écrit, le fichier sur le disque est à moitié écrit et les anciennes données sont perdues. Les vraies bases de données évitent cela : écrire dans un fichier temporaire, le forcer sur le disque, puis le **renommer** par-dessus l'ancien. `rename` est atomique : celui qui lit voit soit l'ancien fichier, soit le nouveau, jamais un mélange. Remplacez le `store_save` de l'étape 7 :

```c
/* Save without ever leaving a half-written file: write a temporary file, force it to disk, then rename it over the old one. */
int store_save(const char *path)
{
    char tmp[512];
    snprintf(tmp, sizeof tmp, "%s.tmp", path);

    FILE *f = fopen(tmp, "w");
    if (f == NULL)
        return -1;
    store_each(write_entry, f);
    if (fflush(f) != 0 || fsync(fileno(f)) != 0) {     /* push the data from the buffer, then from the OS cache, to the disk */
        fclose(f);
        remove(tmp);
        return -1;
    }
    if (fclose(f) != 0 || rename(tmp, path) != 0) {    /* rename is atomic: readers see the old file or the new one */
        remove(tmp);
        return -1;
    }
    return 0;
}
```

`fflush` pousse les données de votre tampon vers le noyau ; `fsync` demande au noyau de les pousser de son cache vers le disque. Mettez `#define _POSIX_C_SOURCE 200809L` avant les inclusions du fichier pour que `fileno` et `fsync` soient déclarées, et incluez `<unistd.h>`. Ce petit schéma est utilisé par les éditeurs, les gestionnaires de paquets et les bases de données.

## Pratique : appels système

```exercise
Quel numéro de descripteur de fichier est stdout ? Répondez par le nombre.
--- answer
1
--- explain
0 est stdin, 1 est stdout et 2 est stderr ; ils sont ouverts au démarrage du programme.
--- hint
Stdin est 0.
```

```exercise
read renvoie 0. Que cela signifie-t-il ? Répondez en trois mots.
--- answer
fin de fichier
fin du fichier
--- explain
Une valeur de retour 0 veut dire qu'il n'y a plus rien à lire : la fin du fichier est atteinte. Une valeur négative serait une erreur.
--- hint
Ce n'est pas une erreur.
```

```exercise
Un processus ouvre son premier fichier et l'appel réussit. Quel numéro de descripteur reçoit-il très probablement ? Répondez par le nombre.
--- answer
3
--- explain
0, 1 et 2 sont déjà pris par stdin, stdout et stderr : le plus petit numéro libre est donc 3.
--- hint
Le noyau donne le plus petit numéro libre.
```

## À retenir : l'interface avec Unix

- Les appels système sont le seul moyen pour un programme d'atteindre fichiers, périphériques et réseau ; la bibliothèque standard est une couche par-dessus.
- Un fichier ouvert est un petit entier, et presque tout (fichiers, tubes, terminaux, sockets) s'utilise avec `read` et `write`.
- `read` renvoie le nombre d'octets, 0 voulant dire fin de fichier ; `write` peut être court ; vérifiez toujours les résultats.
- Les lectures par blocs sont bon marché, celles d'un octet non ; c'est pourquoi la bibliothèque standard utilise des tampons.
- `lseek` donne un accès direct à n'importe quelle position d'un fichier.
- `strace` montre les appels système de n'importe quel programme ; `malloc` est une liste libre sur de la mémoire obtenue du noyau ; écrire puis renommer sauvegarde les données en sécurité.

```quiz
Que renvoie `read` à la fin d'un fichier ?
- [ ] -1
- [x] 0
- [ ] La taille du fichier
- [ ] EOF
> Zéro octet lu veut dire qu'il n'y a plus rien ; une valeur négative est une erreur.
```

```quiz
Pourquoi lire un fichier un octet à la fois avec `read` est-il lent ?
- [ ] read ne sait pas lire un octet
- [x] Chaque appel système a un coût fixe : beaucoup de petits appels font perdre du temps
- [ ] Le noyau refuse les petites lectures
- [ ] Un octet n'est pas rangé en mémoire
> Lire par blocs, ou à travers un FILE tamponné, fait beaucoup moins d'appels système.
```

```quiz
Que renvoie `lseek(fd, 0, SEEK_END)` ?
- [ ] 0
- [x] La position de la fin du fichier, c'est-à-dire sa taille en octets
- [ ] Le nombre de lignes
- [ ] Un nouveau descripteur de fichier
> Elle se place à la fin et renvoie la position obtenue.
```

```quiz
Pourquoi sauvegarder en écrivant un fichier temporaire puis en appelant `rename` ?
- [ ] rename est plus rapide que write
- [x] rename est atomique : un plantage laisse soit l'ancien fichier complet, soit le nouveau complet
- [ ] Le fichier temporaire est chiffré
- [ ] Cela évite d'utiliser fsync
> Un fichier à moitié écrit n'est jamais visible sous le vrai nom.
```

```quiz
Dans un allocateur à premier ajustement, que fait l'allocateur d'un bloc libre beaucoup plus grand que la demande ?
- [ ] Il refuse la demande
- [x] Il le découpe : une partie est utilisée, le reste reste libre
- [ ] Il en donne la totalité à l'appelant
- [ ] Il le supprime
> Le découpage garde le reste inutilisé disponible pour les demandes suivantes.
```
