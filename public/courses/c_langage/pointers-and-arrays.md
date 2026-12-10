# Pointers, addresses and arrays

> Objectives: read and write pointer code with confidence, see why arrays and pointers are two faces of one idea, and use pointers to functions the way real systems do.

## The chapter that makes C what it is

Every other language you may learn hides memory from you. C shows it. A **pointer** is a variable that holds an **address**: the number of a place in memory. That one idea explains why C is fast, why it can write an operating system, and why it can also crash.

Where pointers appear in real systems:

- `argv`, the list of words typed after a command, is an array of pointers to strings.
- The Linux kernel describes a device driver with a `struct file_operations`: a table of **pointers to functions** (`open`, `read`, `write`, ...) that each driver fills in with its own code. The kernel calls the table without knowing which driver is behind it.
- `qsort` in the standard library sorts anything, because you hand it a pointer to *your* comparison function.
- Linked lists, trees and the hash tables of databases are made of structures that point to one another.

Analogy: a house and its **postal address** are different things. A pointer is the address written on a piece of paper. You can copy the paper, hand it to a friend, or write a wrong one. Following the address (`*p`) is going to ring the doorbell. If the address is wrong, you ring the wrong door, and C will not stop you.

## Addresses and pointers

`&x` is the address of `x`. A variable declared with a `*` holds an address, and `*p` follows it:

```c
#include <stdio.h>

static void swap(int *a, int *b)
{
    int tmp = *a;
    *a = *b;
    *b = tmp;
}

int main(void)
{
    int x = 3, y = 8;
    int *p = &x;                 /* p holds the address of x */

    printf("x = %d, *p = %d\n", x, *p);
    *p = 10;                     /* writes into x through the address */
    printf("x = %d\n", x);

    swap(&x, &y);
    printf("x = %d, y = %d\n", x, y);
    return 0;
}
```

The type matters: an `int *` is "the address of an int", so `*p` reads 4 bytes (typically) as an integer. A pointer to nothing is written `NULL`; following it crashes immediately, which is a good thing: it is better to fail loudly than to read garbage.

### Pointers as arguments: the answer to "by value"

In the guided tour you saw that arguments are copies, so a function cannot change the caller's variable. Give it the **address** and it can. That is what `swap` does above, and it is how `scanf("%d", &n)` stores a number into `n`.

## Arrays and address arithmetic

An array name, in most expressions, becomes the address of its first element. So `a[i]` and `*(a + i)` mean the same thing. **Adding 1 to a pointer moves it by one element, not one byte**: for an `int *`, `p + 1` is 4 bytes further. The compiler does the multiplication for you, and this is why the pointer's type matters.

```c
#include <stdio.h>

static size_t length(const char *s)
{
    const char *start = s;
    while (*s != '\0')
        s++;
    return (size_t)(s - start);      /* the difference of two pointers counts elements */
}

static void copy(char *dst, const char *src)
{
    while ((*dst++ = *src++) != '\0')
        ;
}

int main(void)
{
    int a[] = {10, 20, 30, 40};
    int *p = a;                       /* the name of an array is the address of its first element */

    printf("%d %d %d\n", *p, *(p + 2), p[3]);   /* 10 30 40 */
    printf("%zu\n", length("pointer"));         /* 7 */

    char buf[16];
    copy(buf, "C");
    printf("%s\n", buf);
    return 0;
}
```

The subtraction `s - start` counts the elements between two pointers into the same array. This is the model behind [Algorithms: what an array is](/courses/algorithms#what-is-an-array) and why [direct access is O(1)](/courses/algorithms#direct-access-in-o1): the address of element `i` is the start plus `i` times the size of an element, one multiplication and one addition whatever `i` is.

The important difference: an array is a block of memory, a pointer is a variable that holds an address. `sizeof a` gives the size of the whole array, `sizeof p` gives the size of an address.

### The flaw that read other people's memory

In 2014 the OpenSSL library had a bug, called **Heartbleed**. A "heartbeat" request said "send me back this text, which is N bytes long". The server trusted N without checking it against the real size of the text, and replied with N bytes starting at the text's address, including whatever memory lay after it: passwords, keys, private data. It was a pointer and a length with no check. C will happily read past the end of an array; **you** are the bounds checker. This is also why [the fixed size of an array](/courses/algorithms#fixed-size-and-overflow) matters.

## Character pointers and strings

A string constant is an array of characters, so `const char *s = "hello";` points at it. Do not modify a string constant; declare an array when you need to change the text: `char s[] = "hello";`. The function `copy` above is the classic one-line idiom: copy a character, advance both pointers, stop after copying the zero.

## Arrays of pointers and pointers to pointers

An array of pointers is how a program stores a list of strings of different lengths, and it is exactly the type of `argv`:

```c
int main(int argc, char *argv[]);   /* argv is an array of pointers to char */
```

`argc` counts the words and `argv[0]` is the program's name. An array of pointers is not a two-dimensional array: in `char *words[5]` each element points to a string of any length, while `int grid[2][3]` is one block of six integers laid out row after row.

Arguments such as `char **argv` mean "a pointer to a pointer": the address of an address. You meet them whenever a function must change a pointer that belongs to its caller.

## Pointers to functions

A function also has an address. You can store it, pass it and call it later, which is how a program chooses its behavior at run time. A pointer to a function taking a `const char *` and returning an `int` is written `int (*handler)(const char *)`. A `typedef` makes it readable.

### An advanced example: a command table

Instead of a `switch`, a table associates the name of a command with the function that runs it. This is the heart of every shell, every REPL and every kernel dispatch table:

```c
#include <stdio.h>
#include <string.h>

typedef int (*handler)(const char *arg);

static int do_hello(const char *arg) { printf("hello, %s\n", arg); return 0; }
static int do_count(const char *arg) { printf("%zu letters\n", strlen(arg)); return 0; }

struct command { const char *name; handler run; };

static const struct command table[] = {
    { "hello", do_hello },
    { "count", do_count },
};

int main(int argc, char *argv[])
{
    if (argc < 3) {
        fprintf(stderr, "usage: %s command word\n", argv[0]);
        return 2;
    }
    for (size_t i = 0; i < sizeof table / sizeof table[0]; i++)
        if (strcmp(argv[1], table[i].name) == 0)
            return table[i].run(argv[2]);

    fprintf(stderr, "unknown command: %s\n", argv[1]);
    return 1;
}
```

Adding a command means adding one line to the table; the code that looks up and calls does not change. The kernel's `file_operations` is this same pattern at scale.

### Passing your own comparison to qsort

`qsort` knows nothing about your data: you give it the address of the array, the number of elements, the size of one element, and a function that compares two of them. Sorting words by length:

```c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int by_length(const void *a, const void *b)
{
    const char *const *x = a;
    const char *const *y = b;
    size_t lx = strlen(*x), ly = strlen(*y);
    return (lx > ly) - (lx < ly);
}

int main(void)
{
    const char *words[] = { "kernel", "c", "pointer", "bit", "stack" };
    size_t n = sizeof words / sizeof words[0];

    qsort(words, n, sizeof words[0], by_length);
    for (size_t i = 0; i < n; i++)
        printf("%s ", words[i]);
    putchar('\n');
    return 0;
}
```

The function receives `const void *` because `qsort` works with any type, and casts back to what it knows is there. See [Algorithms: why sort](/courses/algorithms#why-sort) for what a sort costs, and [merge sort](/courses/algorithms#merge-sort) for how one works.

## Reading complicated declarations

Read a declaration from the name outward, remembering that `[]` and `()` bind tighter than `*`:

| Declaration | Reading |
|---|---|
| `int *p` | p is a pointer to int |
| `int a[10]` | a is an array of 10 ints |
| `int *a[10]` | a is an array of 10 pointers to int |
| `int (*a)[10]` | a is a pointer to an array of 10 ints |
| `int (*f)(int)` | f is a pointer to a function taking an int and returning an int |
| `char **argv` | argv is a pointer to a pointer to char |

When a declaration gets hard to read, name the pieces with a `typedef`.

## MiniBase, step 5: the command table and argv

MiniBase now uses a command table instead of the `switch` of step 3, accepts the name of a data file on its command line (`./minibase data.mb`), and passes the rest of the line to each command as `args`. A command returns non-zero to stop the loop:

```c
#include <stdio.h>
#include <string.h>

typedef int (*handler)(const char *args);

static int cmd_get(const char *args)  { printf("get %s\n", args); return 0; }
static int cmd_set(const char *args)  { printf("set %s\n", args); return 0; }
static int cmd_quit(const char *args) { (void)args; return 1; }   /* non-zero: stop the loop */

static const struct { const char *name; handler run; } commands[] = {
    { "get", cmd_get }, { "set", cmd_set }, { "quit", cmd_quit },
};

int main(int argc, char *argv[])
{
    const char *path = argc > 1 ? argv[1] : "minibase.dat";
    char line[256], word[32];

    printf("data file: %s\n", path);
    while (printf("minibase> "), fgets(line, sizeof line, stdin) != NULL) {
        char *args = line + strspn(line, " \t");           /* skip leading blanks */
        if (sscanf(args, "%31s", word) != 1)
            continue;
        args += strlen(word);
        args += strspn(args, " \t");
        args[strcspn(args, "\n")] = '\0';                  /* drop the newline */

        int known = 0, stop = 0;
        for (size_t i = 0; i < sizeof commands / sizeof commands[0]; i++)
            if (strcmp(word, commands[i].name) == 0) {
                known = 1;
                stop = commands[i].run(args);
                break;
            }
        if (!known)
            puts("unknown command");
        if (stop)
            break;
    }
    return 0;
}
```

The commands still only print what they would do. In the next chapters the data they handle gains a real structure, and `cmd_set` and `cmd_get` start to store and find values.

## Practice: follow the pointers

```exercise
After int a[] = {10, 20, 30}; int *p = a; what does *(p + 2) give? Answer with the number.
--- answer
30
--- explain
p + 2 points two elements further, to the third element, which is 30.
--- hint
Pointer arithmetic counts elements, not bytes.
```

```exercise
A pointer p to int holds the address 1000 and an int takes 4 bytes. What address does p + 3 hold? Answer with the number.
--- answer
1012
--- explain
The compiler multiplies by the element size: 1000 + 3 × 4 = 1012.
--- hint
Adding 1 to a pointer moves it by the size of the element.
```

```exercise
A function receives only the value of an int variable, not its address. Can it change the caller's variable? Answer yes or no.
--- answer
no
--- explain
Arguments are passed by value, so the function works on a copy. It needs the address to change the original.
--- hint
Think of the postal address on a piece of paper.
```

## Key takeaways: pointers and arrays

- A pointer holds an address; `&` takes an address, `*` follows it.
- To let a function change a variable, pass its address.
- `a[i]` is `*(a + i)`; adding to a pointer moves by whole elements.
- C does not check bounds: Heartbleed was a missing check on a length.
- `argv` is an array of pointers to strings.
- A pointer to a function lets a program, and the kernel, choose behavior at run time; tables of such pointers replace long `switch` statements.

```quiz
`int a[] = {10, 20, 30}; int *p = a;` What is `p[1]`?
- [ ] 10
- [x] 20
- [ ] 30
- [ ] The address of the second element
> p[1] is *(p + 1), the second element.
```

```quiz
A pointer to int holds the address 1000. What does `p + 1` hold, if an int has 4 bytes?
- [ ] 1001
- [x] 1004
- [ ] 1008
- [ ] 1000
> Adding one to a pointer moves it by the size of the type it points to.
```

```quiz
What did the Heartbleed bug consist of?
- [ ] A password stored in clear text
- [x] A reply that trusted a length sent by the client and read memory past the real data
- [ ] A missing semicolon
- [ ] A broken encryption algorithm
> A missing bounds check let the server send back memory that did not belong to the request.
```

```quiz
What is `int (*f)(int)`?
- [ ] An array of pointers to int
- [ ] A function returning a pointer
- [x] A pointer to a function that takes an int and returns an int
- [ ] A pointer to a pointer
> The parentheses around *f make f a pointer, and the (int) after it makes it a function pointer.
```

```quiz
Why does `qsort` take a function pointer?
- [ ] To make sorting faster
- [x] So that it can sort any type of data, using the comparison you provide
- [ ] To avoid using memory
- [ ] Because C has no loops
> qsort knows nothing about your data; your function says which element comes first.
```

```flashcard
What do `&` and `*` do with pointers?
---
`&` takes the address of a variable. `*` follows a pointer to the value it points to.
```

```flashcard
How do you let a function change a variable of its caller?
---
Pass its address. The function writes through the pointer with `*`.
```

```explain
In your own words: why can a C function not change a caller's variable when you pass it directly, and what do you pass instead?
---
C passes arguments by value, so the function works on a copy and the caller's variable stays unchanged. To let it change the original, pass the variable's address (`&x`); the function receives a pointer and follows it with `*p` to write to the original.
```
