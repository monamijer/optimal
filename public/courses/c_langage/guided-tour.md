# A guided tour of C

> Objectives: read and write small complete C programs, and see why `cat`, `wc` and `grep` are built from the same few ideas.

## Why a tour first

This chapter shows the whole language in miniature: variables, loops, functions, arrays and character input. Every idea comes back later with its details. For now the goal is a feeling: with about thirty lines you can already build tools that real systems use.

## Variables and arithmetic

A variable is a named box in memory that holds a value of one type. A compiler does the same thing with *your* program: it keeps a table that maps each name to a type and a place in memory. When you declare `int seconds`, you are filling that table.

```c
#include <stdio.h>

int main(void)
{
    int seconds = 7384;
    int hours = seconds / 3600;
    int minutes = (seconds % 3600) / 60;
    int rest = seconds % 60;

    printf("%d s = %d h %d min %d s\n", seconds, hours, minutes, rest);
    return 0;
}
```

`/` on two integers divides and drops the fraction; `%` gives the remainder. This pair is how clocks, calendars and the layout of data on disk are computed.

## Loops and symbolic constants

```c
#include <stdio.h>

#define LIMIT 5

int main(void)
{
    for (int i = 1; i <= LIMIT; i++)
        printf("%d squared is %d\n", i, i * i);
    return 0;
}
```

`for (start; condition; step)` repeats while the condition holds. `#define LIMIT 5` gives a number a name, so that changing the table size means changing one line, and a reader sees *why* the 5 is there.

## Characters in, characters out

The simplest program that reads input copies it to output, one character at a time:

```c
#include <stdio.h>

int main(void)
{
    int c;                       /* int, not char: see below */
    while ((c = getchar()) != EOF)
        putchar(c);
    return 0;
}
```

`getchar` returns the next character of the input, or the special value `EOF` when the input ends. It returns an `int` because `EOF` must be different from every real character, and a `char` has no room for one more value.

This tiny loop is the heart of a famous idea. A Unix program that reads characters from its input and writes characters to its output can be plugged into another one with the pipe `|`. Pipes arrived in Unix in the early 1970s and are the reason small tools combine so well: `cat` copies, `wc` counts, `grep` filters, and none of them knows about the others.

## Counting: a tiny `wc`

Add a few counters and the copy loop becomes a counting tool:

```c
#include <stdio.h>

int main(void)
{
    int c;
    long chars = 0, lines = 0;

    while ((c = getchar()) != EOF) {
        chars++;
        if (c == '\n')
            lines++;
    }
    printf("%ld characters, %ld lines\n", chars, lines);
    return 0;
}
```

Words are harder: you must remember whether the previous character was inside a word. A variable that remembers a situation is a *state*, and a program that moves between states is a state machine. Lexers, network protocol parsers and the `wc` on your computer all work this way.

The cost is easy to state: the program reads each character once, so doubling the input doubles the work. That is linear time, O(n); see [Algorithms: why measure complexity](/courses/algorithms#why-measure-complexity).

## Arrays

An array is a row of boxes of the same type, stored side by side. Counting how many times each digit appears in the input:

```c
#include <stdio.h>

int main(void)
{
    int c, counts[10] = {0};

    while ((c = getchar()) != EOF)
        if (c >= '0' && c <= '9')
            counts[c - '0']++;

    for (int d = 0; d < 10; d++)
        printf("%d: %d\n", d, counts[d]);
    return 0;
}
```

`c - '0'` turns the character `'7'` into the number 7, because digits are stored in consecutive codes. Notice that this program never checks that `d` stays within `0..9` by itself: C will not stop you from writing outside an array. How arrays work in memory, and what that costs, is the subject of [Algorithms: working with arrays](/courses/algorithms#what-is-an-array).

## Functions

A function gives a name to a piece of work and lets you reuse it:

```c
int power(int base, int n)
{
    int result = 1;
    for (int i = 0; i < n; i++)
        result *= base;
    return result;
}
```

C passes arguments **by value**: the function receives *copies*. If `power` changed `n`, the caller's variable would stay the same. This is a safety feature, and in a later chapter you will see how to give a function the *address* of a variable when you do want it to change it.

## Strings are arrays of characters

A string in C is an array of `char` that ends with the character `'\0'` (the value zero). There is no separate string type: a function that wants to know where a string ends walks the array until it finds the zero.

```c
int length(const char s[])
{
    int i = 0;
    while (s[i] != '\0')
        i++;
    return i;
}
```

Forget the terminating zero and a function will keep reading memory that is not yours. Many real security flaws begin exactly like that.

## External variables and scope

A variable declared inside a function exists only there. A variable declared outside every function is visible to the whole file (and, with care, to others). Global variables are convenient and dangerous: any function can change them, so you cannot understand one function without reading the others. Prefer passing values in and out.

## MiniBase, step 1: a prompt that listens

From now on the course builds **MiniBase**, a small key-value database. Its first version only reads commands, one per line, and echoes what it understood:

```c
#include <stdio.h>

#define MAXLINE 256

int main(void)
{
    char line[MAXLINE];
    int count = 0;

    printf("minibase> ");
    while (fgets(line, sizeof line, stdin) != NULL) {
        count++;
        printf("command %d: %s", count, line);
        printf("minibase> ");
    }
    printf("\nbye after %d commands\n", count);
    return 0;
}
```

You will recognize the shape: read a line, act, repeat. It is the shape of a shell, of a SQL client and of the Redis command line. Each later chapter adds one capability to this loop.

## Practice: trace the program

```exercise
What does this fragment print? Answer with the digits only: `for (int i = 0; i < 4; i++) printf("%d", i * 2);`
--- answer
0246
--- explain
i takes 0, 1, 2, 3, so the program prints 0, 2, 4 and 6 with nothing between them.
--- hint
The loop stops before i reaches 4.
```


```exercise
A function receives an `int` parameter `n`, adds 1 to it, and returns. The caller's variable was 7 before the call. What is its value after the call? Answer with the number.
--- answer
7
--- explain
Arguments are passed by value: the function changed its own copy.
--- hint
Does the function have the caller's variable, or a copy?
```


```exercise
How many `char` elements does the array need to store the string "C" (the letter and everything the string requires)? Answer with the number.
--- answer
2
--- explain
One element for the letter and one for the terminating '\0'.
--- hint
Strings end with a special character.
```


## Key takeaways: guided tour

- A program is variables, loops, functions and arrays; with them you can already write `cat`, `wc` and a small database loop.
- `getchar` returns an `int` so that `EOF` can differ from any character.
- Programs that read and write characters can be chained with pipes.
- Arguments are passed by value; a string is a `char` array ending in `'\0'`.
- C does not check array bounds. That freedom is why you must.

```quiz
Why does `getchar` return an `int` and not a `char`?
- [ ] Because characters are bigger than integers
- [x] Because EOF must be a value that no real character can have
- [ ] Because `char` cannot hold letters
- [ ] Because it is faster
> A char has no spare value; an int has room for EOF in addition to every character.
```

```quiz
What does `7384 % 3600` give?
- [ ] 2
- [x] 184
- [ ] 7384
- [ ] 3784
> 7384 = 2 × 3600 + 184, and % returns the remainder.
```

```quiz
A function receives an `int` parameter and changes it. What happens to the caller's variable?
- [x] Nothing: the function works on a copy
- [ ] It changes too
- [ ] The compiler refuses
- [ ] It becomes zero
> C passes arguments by value.
```

```quiz
What is the terminating character of a C string?
- [ ] A newline
- [ ] A space
- [x] The character with value zero, written '\0'
- [ ] EOF
> Functions find the end of a string by looking for that zero.
```
