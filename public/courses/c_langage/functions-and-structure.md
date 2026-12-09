# Functions and program structure

> Objectives: split a program into functions and files, control what each part can see, and understand recursion and the preprocessor.

## Why structure is a superpower

A 20-line program fits in your head. A program of 20,000 lines, like a database or an operating system, does not, and nobody reads it from top to bottom. It works because it is cut into pieces that can be understood, tested and replaced one by one, each hiding its details behind a small surface.

C gives you three tools for that: **functions** (cut by task), **files** (cut by subject) and **visibility rules** (decide who can touch what). The Linux kernel has tens of thousands of files; it stays manageable because every file keeps most of its names private.

## Functions and prototypes

A function has a return type, a name, parameters and a body:

```c
double average(const int values[], int n)
{
    long sum = 0;
    for (int i = 0; i < n; i++)
        sum += values[i];
    return n > 0 ? (double) sum / n : 0.0;
}
```

The compiler reads a file from top to bottom. To call a function defined further down, or in another file, it needs a **prototype**: a declaration of the name and types, without the body.

```c
double average(const int values[], int n);   /* prototype, usually in a header */
```

A function that returns nothing has the type `void`; one that takes nothing is written `(void)`. Without a prototype, old C assumed the function returned `int`, a guess that silently broke programs; modern compilers warn, and `-Wall` will tell you. A function that returns something other than `int`, such as a `double`, must be declared before it is used, or its result is read with the wrong type.

## Order of evaluation: a trap

A function call is a place where C does **not** promise an order. Look at this:

```c
static int next_id(void)
{
    static int last = 0;
    return ++last;
}

printf("%d %d %d\n", next_id(), next_id(), next_id());
```

On one compiler it prints `1 2 3`, on another `3 2 1`: the order in which the arguments are evaluated is unspecified. The rule from the previous chapter applies: do not depend on the order within one expression. Use three statements, one call each.

## Scope, external variables and static

Where a name is declared decides who can see it:

- **Inside a block**: visible only there, until the closing brace.
- **Outside every function**: an *external* (global) variable, visible in the rest of the file and, if declared with `extern`, in other files.
- **`static` outside a function**: the name is private to its file. This is the most important keyword of the chapter.
- **`static` inside a function**: the variable keeps its value between calls, as `last` does above.

Why does privacy matter? Imagine two files that both define a helper called `find_index`. Without `static`, the linker sees two functions with the same name and refuses (or worse, picks one). With `static`, each file has its own and nobody collides. This is how projects with thousands of files avoid name clashes.

Prefer parameters and return values to external variables: a function that uses only what it is given can be understood alone.

## Header files and include guards

A **header** (`.h`) holds what other files need to know: prototypes, types and constants. The matching `.c` holds the implementation. A header must protect itself from being included twice, which would define everything twice:

```c
#ifndef STORE_H
#define STORE_H
/* ... declarations ... */
#endif
```

`#include "store.h"` uses quotes for your own headers; `#include <stdio.h>` uses angle brackets for system ones.

## Initialization

A variable with *static storage* (external, or declared `static`) starts at zero if you give it no value. A normal local variable starts with garbage. This difference explains many "it works on my machine" bugs: always initialize locals yourself.

## Block structure and register variables

You can declare variables at the start of any block, even inside a loop, and they vanish at its end. The keyword `register` in the book asked the compiler to keep a variable in a processor register. Modern compilers decide that far better than a human, so you will almost never write it; you may still read it in old code.

## Recursion

A function may call itself. Each call gets its own copy of the parameters and local variables, stacked on top of the previous ones (see [Algorithms: the call stack](/courses/algorithms#the-call-stack) and [what recursion is](/courses/algorithms#a-function-that-calls-itself)). A recursive function needs a **base case** that stops it, and each call must move toward it.

Recursion is the natural tool when the data is a tree: a directory contains directories, an expression contains expressions. Divide-and-conquer sorting works the same way: [merge sort](/courses/algorithms#merge-sort) sorts two halves and merges them.

### An advanced example: a calculator in 60 lines

A parenthesis contains a whole expression, so a function that reads an expression must be able to call itself. Three functions, one per level of priority, are enough to read `2 * (3 + (4 - 1))`:

```c
#include <ctype.h>
#include <stdio.h>

static const char *p;                 /* the text still to read */

static double expression(void);

static void skip_spaces(void)
{
    while (isspace((unsigned char)*p))
        p++;
}

static double factor(void)            /* a number, or ( expression ) */
{
    skip_spaces();
    if (*p == '(') {
        p++;
        double v = expression();      /* recursion: a parenthesis contains a whole expression */
        skip_spaces();
        if (*p == ')')
            p++;
        return v;
    }
    double v = 0;
    int n = 0;
    sscanf(p, "%lf%n", &v, &n);
    p += n;
    return v;
}

static double term(void)              /* factor { (*|/) factor } */
{
    double v = factor();
    for (;;) {
        skip_spaces();
        if (*p == '*')      { p++; v *= factor(); }
        else if (*p == '/') { p++; v /= factor(); }
        else return v;
    }
}

static double expression(void)        /* term { (+|-) term } */
{
    double v = term();
    for (;;) {
        skip_spaces();
        if (*p == '+')      { p++; v += term(); }
        else if (*p == '-') { p++; v -= term(); }
        else return v;
    }
}

int main(void)
{
    char line[256];
    while (fgets(line, sizeof line, stdin) != NULL) {
        p = line;
        printf("%g\n", expression());
    }
    return 0;
}
```

The grammar of the language is *encoded in the structure of the functions*: `expression` calls `term`, `term` calls `factor`, and `factor` calls `expression` again for a parenthesis. The order of the calls is what makes `*` bind tighter than `+`. This technique, called **recursive descent**, is how many real parsers are written, including parts of compilers; the variables of a program are exactly what a compiler stores while doing this kind of reading.

## The preprocessor

Before compilation, the preprocessor replaces text. `#define` creates constants and macros:

```c
#define MAX_ITEMS 100
#define SQUARE_BAD(x) x * x
#define SQUARE(x) ((x) * (x))

SQUARE_BAD(1 + 2)   /* becomes 1 + 2 * 1 + 2, which is 5 */
SQUARE(1 + 2)       /* becomes ((1 + 2) * (1 + 2)), which is 9 */
```

A macro is **text substitution**, not a function: parenthesize every parameter and the whole body, and remember that an argument with a side effect (`SQUARE(i++)`) is evaluated twice.

Conditional inclusion lets one source build several programs:

```c
#ifdef DEBUG
    fprintf(stderr, "reached step %d\n", step);
#endif
```

The Linux kernel is configured with this mechanism: options such as `CONFIG_NET` decide which pieces of code are compiled in. Compiling with `gcc -DDEBUG` switches the debugging output on without touching the source.

## MiniBase, step 4: three files

MiniBase now becomes a small project: a header with the public face, a source file whose internals stay private, and a `main.c` that uses them. The header `store.h`:

```c
#ifndef STORE_H
#define STORE_H

#define MAX_ITEMS 100

/* The public face of the module: only these two functions are visible. */
int  store_set(const char *key, const char *value);   /* 0 on success, -1 if full */
const char *store_get(const char *key);               /* NULL if the key is unknown */

#endif
```

The implementation `store.c` keeps its array and helper `static`:

```c
#include <string.h>
#include "store.h"

struct item { char key[32]; char value[64]; };

static struct item items[MAX_ITEMS];    /* private: invisible outside this file */
static int count;

static int find_index(const char *key)  /* private helper */
{
    for (int i = 0; i < count; i++)
        if (strcmp(items[i].key, key) == 0)
            return i;
    return -1;
}

int store_set(const char *key, const char *value)
{
    int i = find_index(key);
    if (i < 0) {
        if (count == MAX_ITEMS)
            return -1;
        i = count++;
        strncpy(items[i].key, key, sizeof items[i].key - 1);
    }
    strncpy(items[i].value, value, sizeof items[i].value - 1);
    return 0;
}

const char *store_get(const char *key)
{
    int i = find_index(key);
    return i < 0 ? NULL : items[i].value;
}
```

And `main.c` sees only the two public functions:

```c
#include <stdio.h>
#include "store.h"

int main(void)
{
    store_set("language", "C");
    const char *v = store_get("language");
    printf("%s\n", v ? v : "(none)");
    return 0;
}
```

Compile the three files together with `gcc -std=c17 -Wall -Wextra main.c store.c -o minibase`. If `main.c` tried to call `find_index`, the compiler would warn that it is unknown: privacy is enforced for you.

## Practice: read the code

```exercise
What does the macro call SQUARE_BAD(1 + 2) evaluate to, with the definition #define SQUARE_BAD(x) x * x ? Answer with the number.
--- answer
5
--- explain
The text becomes 1 + 2 * 1 + 2, and the multiplication happens first: 1 + 2 + 2 = 5.
--- hint
Write the replaced text out in full and apply the usual priorities.
```

```exercise
A function declares static int count = 0; and executes count++; then returns count. What does the third call return? Answer with the number.
--- answer
3
--- explain
A static local variable keeps its value between calls, so the calls return 1, 2 and 3.
--- hint
Is count reset to 0 at each call?
```

```exercise
A recursive function has no base case. What eventually happens to the program? Answer with two words: the name of the memory region that runs out, then the word overflow.
--- answer
stack overflow
--- explain
Every call adds a frame to the call stack, and without a base case the stack grows until it overflows.
--- hint
Each call stacks its variables on top of the previous ones.
```

## Key takeaways: functions and structure

- Cut a program by task (functions) and by subject (files); keep each file's internals private with `static`.
- A prototype in a header lets other files call a function; an include guard keeps the header safe.
- Static storage starts at zero; ordinary locals start with garbage.
- Do not depend on the order in which arguments are evaluated.
- Recursion needs a base case; it fits tree-shaped data, and a recursive-descent parser is how many compilers read expressions.
- A macro is text substitution: parenthesize everything.

```quiz
What does `static` do on a function defined at file level?
- [ ] Makes it run faster
- [x] Makes its name private to that file
- [ ] Keeps its result between calls
- [ ] Makes it recursive
> It limits the visibility of the name to the file, which prevents name collisions between files.
```

```quiz
Why does a header file start with `#ifndef STORE_H`?
- [ ] To make the compiler faster
- [x] To avoid defining everything twice if the header is included twice
- [ ] To choose the C version
- [ ] To declare a macro
> The guard makes the second inclusion empty.
```

```quiz
A local `int x;` is declared and read before any assignment. What does it contain?
- [ ] Always zero
- [ ] Always one
- [x] Whatever was in memory before: it is undefined
- [ ] The compiler refuses to compile
> Only variables with static storage start at zero.
```

```quiz
Which is the base case of a recursive factorial?
- [ ] n * factorial(n - 1)
- [x] n <= 1 returns 1
- [ ] factorial(n + 1)
- [ ] n is negative
> The base case ends the recursion without another call.
```

```quiz
Why is `#define SQUARE(x) x * x` dangerous?
- [ ] Macros cannot take parameters
- [x] The text is substituted without parentheses, so SQUARE(1 + 2) becomes 1 + 2 * 1 + 2
- [ ] It is evaluated at run time
- [ ] It cannot be used with integers
> Parenthesize each parameter and the whole expression.
```

```flashcard
What do a prototype in a header and an include guard do?
---
The prototype lets other files call the function. The include guard keeps the header from being included twice in the same file.
```

```flashcard
What is the initial value of a variable with static storage, and of an ordinary local variable?
---
Static storage starts at zero. An ordinary local variable starts with garbage until you assign it.
```
