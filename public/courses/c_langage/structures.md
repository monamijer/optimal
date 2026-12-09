# Structures: giving data a shape

> Objectives: group related values in a structure, build linked data with pointers and `malloc`, and see how real systems are organized around structures.

## Why structures change everything

So far a value was a number or a character. Real things have *parts*: a user has a name, an identifier and a balance; a process has a state, an address space and open files. A **structure** groups parts of different types under one name. It is how a program says "this is a record".

Look at what real systems are made of:

- Every process on a Linux machine is described by a structure called `task_struct`, with hundreds of fields: its identifier, its state, its memory, its open files.
- Kernel lists, queues and trees are chains of structures, linked together with pointers.
- Redis and many other databases keep their data in structures reached through a **hash table**: an array of lists, where a key's hash tells you which list to look in.
- Interpreters of dynamic languages represent every value as a structure with a *type tag* and a *union* of possible contents. You will build that in a few minutes.

If a pointer is an address, a structure is a *shape*: it tells the compiler how to lay out several fields in memory, and where each one starts.

## Declaring and using a structure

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

- `.` reaches a field of a structure; `->` reaches a field through a pointer. `p->hp` is shorthand for `(*p).hp`.
- A structure is copied when passed by value. For large ones, pass a pointer (and `const` if the function only reads).
- `typedef` gives a type a shorter name. `Player` above is the same type as `struct player` would be.
- A structure can contain another one (`pos` inside `Player`), and you can build arrays of structures, which is how a table of records is stored.

### Padding: the bytes you did not ask for

The fields of a structure are placed in order, but the compiler may leave unused gaps so that each field starts at an address that suits the processor. A structure of a 4-byte, a 2-byte and a 1-byte field is not 7 bytes but usually 8. The `sizeof` operator tells the truth, and `offsetof` (from `<stddef.h>`) gives the position of a field. Never compute the size of a structure by adding fields. This also explains why a structure written to a file is not a portable file format: another compiler may place the fields differently.

## Self-referential structures: building a linked list

A structure cannot contain itself, but it can contain a **pointer** to a structure of its own kind. That is all you need for a linked list, a tree or a graph:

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

Three ideas to retain:

- `malloc` asks the system for memory that stays valid until you call `free`. It can fail and return `NULL`: always check. Every `malloc` needs exactly one `free`.
- Inserting at the head costs the same whatever the length of the list: see [Algorithms: inserting at the head in O(1)](/courses/algorithms#inserting-at-the-head-in-o1), and [what a linked list is](/courses/algorithms#the-principle).
- `remove_value` uses a pointer to a pointer (`struct node **link`), the address of the field that points to the current node. This avoids a special case for the head and is the idiom used throughout real C code. [Deleting a node](/courses/algorithms#deleting-a-node) explains the idea without pointers to pointers; compare the two.

Walking the list is O(n), where an array gives direct access: [Linear search](/courses/algorithms#linear-search) shows what that costs.

## An advanced example: the kernel's lists live inside the objects

The Linux kernel does not have "a list of tasks" where each cell holds a task. It does the opposite: the *link fields live inside the task itself*. A single structure can then belong to several lists at once without any extra allocation, and the list code works for every type of object. The trick is a macro that finds the object from the address of its link, using the offset of the field:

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

`container_of` subtracts the offset of the `siblings` field from its address and gets back the address of the whole `task`. The kernel's `list_head` and `container_of` are essentially this, with more care. You now know every ingredient: structures, pointers, `offsetof`, macros and casts.

## Tables of records: a hash table

A list is slow to search. A **hash table** spreads the entries over many short lists: a function turns the key into a number, and the number picks the list. Looking up a key means computing the number and walking one short list.

This is the core of MiniBase's storage. It also uses `strcmp`, `strlen` and `strcpy` from `<string.h>` to compare and copy strings, and allocates its own copy of every key and value:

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

Notes on the choices:

- The hash function (a multiplication by 33 and an addition, started from 5381) is a classic simple one, and its result is reduced modulo the number of buckets.
- Each bucket is a linked list of entries that share the same hash: this is called *chaining*.
- With 64 buckets and few entries, a lookup costs about one hash and one or two comparisons, rather than reading everything. The average cost is O(1) when the table is not too full, but a bad hash function or an overfull table brings back O(n). The next step, for a very large table, is to grow it when it fills up.
- The free functions release every `malloc`. Run the program under `valgrind --leak-check=full` or with `-fsanitize=address`: a correct program reports nothing. Chapter 9 shows how to use these tools.

## Unions and bit-fields

A **union** is like a structure whose members share the same memory: only one is valid at a time, and a *tag* kept next to it says which. This is how an interpreter stores "an integer or a string" in one slot:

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

A **bit-field** (`unsigned deleted : 1;`) names a few bits inside an integer, as in the flags of a hardware register or a protocol header. Use it with care: the order of the bits and the size of the structure are decided by the compiler, so for a file format or a network packet, shifts and masks (chapter 2) are the portable choice.

## MiniBase, step 6: a real store

MiniBase's commands can now do their job. Put the store above in its own file (it is the `store.c` of step 4, with the hash table instead of the array), and replace the placeholder commands of step 5:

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

Register `del` in the table next to `get` and `set`, and call `store_free()` after the main loop. Try `set name Ada Lovelace`, `get name`, `del name`, `get name`. The data lives in memory only; the next chapter writes it to a file.

## Practice: reading structures

```exercise
A structure has an int field (4 bytes) followed by a char field (1 byte), and the compiler pads it so that the size is a multiple of 4. What does sizeof give on such a machine? Answer with the number.
--- answer
8
--- explain
The char takes 1 byte, then 3 bytes of padding are added so that the whole structure is a multiple of 4: 4 + 1 + 3 = 8.
--- hint
The size is rounded up to a multiple of the largest alignment, here 4.
```

```exercise
Which operator reaches the field next through a pointer p to a structure: the dot or the arrow? Answer with one word.
--- answer
arrow
--- explain
p->next is shorthand for (*p).next; the dot is used on the structure itself, not on a pointer.
--- hint
p->next is shorter than (*p).next.
```

```exercise
A program calls malloc ten times and free eight times, with no other changes. How many blocks are leaked? Answer with the number.
--- answer
2
--- explain
Every block that is allocated and never freed is a leak: 10 - 8 = 2.
--- hint
Each malloc needs exactly one free.
```

## Key takeaways: structures

- A structure groups fields of different types; `.` reaches a field, `->` reaches it through a pointer.
- Sizes include padding: use `sizeof` and `offsetof`, never a sum of fields.
- A structure with a pointer to its own kind builds lists, trees and graphs; each `malloc` needs one `free`, and must be checked.
- The kernel stores the list links inside the objects and recovers the object with `container_of`.
- A hash table turns a key into a bucket: average O(1) lookups, with a list per bucket.
- A union with a tag stores one of several types; bit-fields are convenient but not portable for file formats.

```quiz
What does `p->x` mean when `p` is a pointer to a structure?
- [ ] The address of x
- [x] The same as (*p).x: the field x of the structure p points to
- [ ] A copy of the whole structure
- [ ] The next element of an array
> The arrow follows the pointer and then selects the field.
```

```quiz
Why is `malloc` followed by a test against NULL?
- [ ] Because malloc returns the size of the block
- [x] Because it can fail and return NULL when memory is not available
- [ ] Because NULL is the address of the first byte
- [ ] To initialize the memory to zero
> Using a NULL pointer is a crash; failing cleanly is better.
```

```quiz
Why is inserting at the head of a linked list O(1)?
- [ ] Because the list is sorted
- [x] Because only the new node and the head pointer change, whatever the length
- [ ] Because malloc is instant
- [ ] Because no pointers are involved
> No element has to be moved, unlike an insertion at the start of an array.
```

```quiz
In a hash table with chaining, what does the hash function do?
- [ ] It sorts the keys
- [x] It turns the key into a number that picks the bucket to search
- [ ] It encrypts the value
- [ ] It removes duplicate keys
> The hash locates a short list instead of scanning all the entries.
```

```quiz
What is the purpose of the tag in a "tagged union"?
- [ ] It makes the union larger
- [x] It records which member of the union is currently valid
- [ ] It frees the memory
- [ ] It aligns the fields
> The members share memory, so the program must remember which one it stored.
```

```flashcard
How does the kernel build lists out of structures, and how does it get the object back from a link?
---
It stores the list links inside the objects and recovers the object with `container_of`.
```

```flashcard
Why use `sizeof` rather than adding up the sizes of the fields?
---
The compiler adds padding to align fields, so a structure can be larger than the sum of its fields.
```
