# Deciding and repeating: control flow

> Objectives: make a program decide and repeat, choose the right loop, and see why braces and `break` are not details.

## Why control flow is the whole game

Everything you have written so far ran straight from top to bottom. Real programs *choose* and *repeat*, and nearly everything useful you will meet is one of two shapes built from these tools:

- A **decision tree**: a compiler choosing how to translate a statement, a database choosing a plan, a game choosing what a click means.
- A **state machine**: a program that remembers where it is and reads one event at a time. Tokenizers, network protocol parsers, the `wc` you wrote, and the Redis command loop are all of this kind.

Think of a road network. `if` is a fork, a loop is a roundabout, `break` is an exit. Control flow is the traffic code, and you are learning to read it before you drive.

## Statements and blocks

A statement ends with `;`. A **block** groups statements between `{` and `}` and counts as one statement. A block also opens a new scope: variables declared inside disappear at the closing brace.

## If and else

```c
if (balance < 0)
    printf("overdrawn\n");
else if (balance == 0)
    printf("empty\n");
else
    printf("ok\n");
```

An `else` belongs to the nearest `if` that does not have one yet. With the braces left out, that rule can surprise you:

```c
if (a > 0)
    if (b > 0)
        puts("both positive");
else                    /* belongs to the inner if, whatever the indentation says */
    puts("a is not positive");
```

The indentation lies; the compiler does not read it.

### The bug that weakened TLS checks on Apple devices

In 2014 a famous flaw in Apple's TLS code (the code that checks a server's certificate) came down to one duplicated line:

```c
if ((err = SSLHashSHA1.update(&hashCtx, &signedParams)) != 0)
    goto fail;
    goto fail;      /* always executed: the indentation hid it */
```

Without braces, the second `goto fail;` was not part of the `if`. It ran every time, jumped over the signature check, and `err` still held a success value. The fix is a habit: **always use braces**, even around a single statement.

## Switch

`switch` chooses among integer constants. It is the natural shape of a command dispatcher, and MiniBase will use it:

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

Without `break`, execution *falls through* into the next case. That is sometimes useful (two cases sharing one action) and mostly an accident. Always write `break`, and when falling through is deliberate, write a comment saying so.

## Loops: while, for, do-while

```c
while (condition) { ... }          /* tests first: may run zero times */
for (init; condition; step) { ... } /* the same, with the counting in one line */
do { ... } while (condition);      /* tests last: runs at least once */
```

Choose by the question you are asking:

- "Repeat until something happens": `while`.
- "Repeat n times, or over a range": `for`.
- "Do it once, then repeat if needed": `do`-`while`. A typical case is asking a user for input until it is valid.

A loop inside a loop multiplies the work. Two nested loops over n elements do about n × n steps, which is why you meet **O(n²)** in [Algorithms: Big O notation](/courses/algorithms#big-o-notation).

## Break, continue and the loop that stops early

`break` leaves the innermost loop or switch. `continue` skips to the next turn of the loop:

```c
for (int i = 0; i < n; i++) {
    if (values[i] < 0)
        continue;              /* ignore negatives */
    if (values[i] == target)
        break;                 /* found it: stop looking */
    total += values[i];
}
```

## Binary search as a loop

You can now write one of the most useful algorithms in computing. On a sorted array, look at the middle and discard half each time (see [Algorithms: binary search](/courses/algorithms#binary-search) for why it takes about log₂ n steps):

```c
int find(const int a[], int n, int target)
{
    int low = 0, high = n - 1;

    while (low <= high) {
        int mid = low + (high - low) / 2;   /* not (low + high) / 2: see below */
        if (a[mid] == target)
            return mid;
        if (a[mid] < target)
            low = mid + 1;
        else
            high = mid - 1;
    }
    return -1;                              /* not found */
}
```

The comment hides a true story: for years a library version of this algorithm computed `(low + high) / 2`, which overflows when the array has more than about a billion elements. Writing `low + (high - low) / 2` costs nothing and cannot overflow. The detail comes straight from the previous chapter.

## Goto and labels

`goto` jumps to a label in the same function. It has a bad reputation: in 1968 Edsger Dijkstra published a letter arguing that unrestricted jumps make programs impossible to reason about, and for most code he was right. There is one pattern where C programmers still use it, including in the Linux kernel: **one exit point that cleans up after an error**.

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

    /* ... use the data ... */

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

C has no exceptions and no automatic cleanup, so an error halfway through must release exactly what was acquired before it. Jumping forward to the right cleanup label is clearer than repeating the cleanup in every branch. Outside this pattern, prefer loops and functions.

## MiniBase, step 3: dispatching commands

MiniBase now understands three commands. The loop reads a line, extracts the first word, and a `switch` picks the action:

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

    for (;;) {                                   /* loop until quit */
        printf("minibase> ");
        if (fgets(line, sizeof line, stdin) == NULL)
            break;                               /* end of input */
        if (sscanf(line, "%31s", word) != 1)
            continue;                            /* blank line */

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

Notice how the loop uses all three tools of this chapter: `continue` for a blank line, `break` for end of input, `switch` for the decision. The next chapters fill the empty branches.

## Practice: trace the flow

```exercise
What does this fragment print? Answer with the digits only: for (int i = 0; i < 6; i++) { if (i % 2 == 0) continue; printf("%d", i); }
--- answer
135
--- explain
continue skips the even values of i, so only 1, 3 and 5 are printed.
--- hint
Which values of i make the condition i % 2 == 0 true?
```

```exercise
A do-while loop has the condition (0). How many times does its body run? Answer with the number.
--- answer
1
--- explain
A do-while tests its condition after the body, so the body always runs at least once.
--- hint
Is the condition tested before or after the first pass?
```

```exercise
A switch has case 1 with no break, followed by case 2 that prints "B" and has a break. The value is 1. How many times is "B" printed? Answer with the number.
--- answer
1
--- explain
Execution falls through from case 1 into case 2, so the code of case 2 runs once.
--- hint
Without a break, execution continues into the next case.
```

## Key takeaways: control flow

- Decisions and loops are the building blocks of decision trees and state machines.
- Always use braces; indentation is not read by the compiler.
- End every `case` with `break` unless falling through is intended and commented.
- `while` may run zero times, `do`-`while` at least once; nested loops multiply the cost.
- `goto` is acceptable for one thing: a single cleanup path after an error.

```quiz
What is printed? int x = 0; if (x = 5) puts("yes"); else puts("no");
- [x] yes
- [ ] no
- [ ] Nothing: it does not compile
- [ ] It depends on the compiler
> x = 5 is an assignment whose value is 5, which counts as true. This is why -Wall warns about it.
```

```quiz
Why does the Apple "goto fail" bug happen?
- [ ] goto is not allowed after an if
- [x] Without braces, the second goto was not part of the if, so it always ran
- [ ] The compiler removed a check
- [ ] The label fail did not exist
> Indentation misled the reader; braces make the structure explicit.
```

```quiz
In a switch, what happens if a case has no break?
- [ ] The compiler reports an error
- [x] Execution continues into the next case
- [ ] The switch ends
- [ ] The default case runs
> This fall-through is legal, which is why a missing break is a classic bug.
```

```quiz
Which loop is the right choice when the body must run at least once?
- [ ] while
- [ ] for
- [x] do-while
- [ ] goto
> do-while tests its condition after each pass, including the first.
```

```quiz
Why does binary search use `low + (high - low) / 2` instead of `(low + high) / 2`?
- [ ] It is faster
- [x] Adding low and high can overflow for very large arrays
- [ ] It gives a different middle
- [ ] The compiler requires it
> The sum of two large indexes may exceed the range of int; the subtraction form cannot.
```

```flashcard
What happens if you forget the `break` at the end of a `case`?
---
Execution falls through into the next `case`. Do it only on purpose, and comment it.
```

```flashcard
What is the difference between `while` and `do`-`while`?
---
`while` tests before each pass, so it may run zero times. `do`-`while` tests after, so it runs at least once.
```
