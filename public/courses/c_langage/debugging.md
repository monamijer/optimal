# Debugging like a professional

> Objectives: turn invisible memory errors into readable reports, read a crash instead of fearing it, and keep MiniBase honest with a build that checks itself.

## Why this chapter exists

The previous chapters gave you a lot of power: pointers, `malloc`, direct access to memory. The price is that C does not stop you when you misuse it. An out-of-bounds write may not crash at the line that causes it; it may corrupt something that fails ten seconds later, somewhere else. This is why beginners fear pointers.

The answer is not to be more careful. It is to have **tools that see what you cannot**. Every serious C programmer, in the Linux kernel or in a small company, uses the same few: the compiler's warnings, sanitizers, `valgrind`, `gdb`, and tests. This chapter turns the fear into a routine.

All the outputs below are real: I ran these programs on a Linux machine. Addresses and process numbers change from run to run, and paths are shortened.

## Step zero: the compiler already knows

Compile with `-g` (keep names and line numbers for the tools), `-Wall -Wextra`, and no optimization (`-O0`) while debugging. Several bugs in this chapter are announced before the program even runs:

```text
d1.c:7:5: warning: '__builtin_memcpy' writing 6 bytes into a region of size 5 overflows the destination
d2.c:9:8: warning: 'total' is used uninitialized [-Wuninitialized]
```

(The second warning appears with optimization on; at `-O0` the compiler does not look as hard. Another reason to try both.) A warning is the cheapest bug report you will ever get. Read every one.

## Sanitizers: the program checks itself

`-fsanitize=address,undefined` adds checks to your program at compile time. It runs slower, so you use it while developing and testing, not in the final build. Here is a bug from chapter 6, an off-by-one: `"Linus"` needs 6 bytes (five letters and the final zero), and only 5 were allocated.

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

Read it like a detective: *what* (a write of 6 bytes), *where* (`d1.c`, line 7), *which memory* (just after a 5-byte block), and *who allocated it* (line 6). The program stops at the first error instead of failing later.

The same tool catches the use of memory that was already freed:

```text
==246==ERROR: AddressSanitizer: heap-use-after-free on address 0x502000000010 ...
READ of size 4 at 0x502000000010 thread T0
    #0 0x... in main d5.c:9
0x502000000010 is located 0 bytes inside of 4-byte region [0x502000000010,0x502000000014)
freed by thread T0 here:
```

With `-fsanitize=undefined`, the tool also reports signed overflow, shifts that are too large and other undefined behavior from chapter 2.

## Valgrind: when you cannot recompile

`valgrind` runs an unmodified program in a simulated processor and watches every memory access. It is slower still, but needs no special build, and it finds leaks:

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

The program prints "big" or not depending on garbage, and nothing crashes: only a tool can notice. For leaks, run `valgrind --leak-check=full ./minibase`: it lists every block that was allocated and never freed, with the call stack of the allocation. A program with no leak and no error is what you aim for; the hash table of chapter 6 reaches it.

## gdb: stopping time

A debugger lets you stop a program and look inside. Here is a typical crash. The function `find` returns `NULL` when the name is not found, and `age_of` uses the result without checking:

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

Run it and the shell reports:

```text
Segmentation fault
```

and its exit status is 139, which is 128 plus 11, the number of the signal `SIGSEGV`: a process killed by a signal gives 128 plus the signal number. Now ask `gdb` what happened:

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

Three lines tell the whole story: the crash is in `age_of` at line 7, called from line 21 of `main`, and `u` is `0x0`, a null pointer. The cause is not in `age_of` but in the caller, which never tested the result of `find`. The `bt` (backtrace) command shows how the program got there; you find the culprit by looking up the chain of calls.

The commands to know:

| Command | What it does |
|---|---|
| `run` | start the program (`run < input.txt` to redirect) |
| `break file.c:20` or `break function` | stop when this line or function is reached |
| `next`, `step` | execute one line; `step` goes into a function call |
| `continue` | resume until the next breakpoint |
| `print x`, `print *p`, `print a[2]` | show a value |
| `bt`, `frame N` | the call stack; jump to a level of it |
| `watch x` | stop when `x` changes |
| `quit` | leave |

This is also how you follow a recursive function: a breakpoint inside it and `bt` show the call stack that you drew by hand in [Algorithms: tracing calls](/courses/algorithms#practice-tracing-calls).

## assert: say what must be true

`assert(condition)` stops the program with a message when the condition is false. Use it for things that can only be false because of a **bug in the program** (a function called with `n` equal to zero), never for something that can happen at run time (a file that does not exist):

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

The message tells you the file, the line and the function, and you get a stop at the point where the assumption broke, not much later. Compiling with `-DNDEBUG` removes every `assert`, which is why they must never contain code that has a side effect.

## A method that works

A tool is useful only inside a routine:

1. **Reproduce** the problem reliably. A bug you can trigger on demand is half solved.
2. **Reduce** it: remove input and code until the smallest program that still fails remains. The bug often becomes obvious on the way.
3. **Guess** one hypothesis, and **check** it with a tool or a print on `stderr`, instead of changing code at random.
4. **Fix one thing**, run again, and write a test so that it never comes back.

Tracing by hand is a debugging skill too: [tracing a binary search](/courses/algorithms#practice-tracing-a-binary-search) trains the same habit of following the values one step at a time.

## MiniBase, step 9: a build that checks itself

MiniBase now has everything to be a real project. A `Makefile` gives you two builds: the fast one, and a debug one with sanitizers. A `test` rule runs the debug build through a fixed session and compares the output with what you expect:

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

The test script (a shell program: the exit status of the comparison is the exit status of the test):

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

Run `make test`. It prints `PASS`, and the sanitizers would have stopped it if a command had read or written where it should not. Add a line to the session each time you add a command or fix a bug: a test is a bug that cannot come back unnoticed. (Makefile lines that start the action of a rule must begin with a tab, not spaces.)

## Where you are now

You can compile a program, read and write its memory, build structures and tables, talk to the kernel, and find your own bugs. That is the content of the book that taught generations of programmers, and the base of everything in the next layers: operating systems, compilers, databases, network servers. The best next step is to read real code in the open: a small project such as Redis or the first versions of Git, or a Linux driver, with the knowledge that every idea you meet there is one you have already used.

## Practice: reading reports

```exercise
Which compiler option enables AddressSanitizer? Answer with the exact option.
--- answer
-fsanitize=address
--- explain
-fsanitize=address adds the memory checks at compile time; it is often combined with undefined: -fsanitize=address,undefined.
--- hint
The option starts with -fsanitize.
```

```exercise
A program is killed by SIGSEGV, signal number 11. What exit status does the shell report? Answer with the number.
--- answer
139
--- explain
A process killed by a signal gives 128 plus the signal number: 128 + 11 = 139.
--- hint
Add 128 to the signal number.
```

```exercise
In gdb, which command shows the chain of function calls that led to the crash? Answer with the command.
--- answer
bt
backtrace
where
--- explain
bt (backtrace) prints the call stack, from the function that crashed up to main.
--- hint
Two letters, short for backtrace.
```

## Key takeaways: debugging

- C does not check your memory accesses; tools do. Compile with `-g -Wall -Wextra`, and read every warning.
- `-fsanitize=address,undefined` stops at the first memory or undefined-behavior error and says what, where and who allocated.
- `valgrind` finds uninitialized reads and leaks without recompiling.
- `gdb` shows where a crash happened (`bt`) and the values involved (`print`); the cause is often in the caller.
- `assert` states what must be true; use it for bugs, not for run-time errors.
- Reproduce, reduce, guess, check, fix one thing, add a test.

```quiz
A program ends with exit status 139. What most likely happened?
- [ ] It ran correctly
- [ ] It called exit(139)
- [x] It was killed by a segmentation fault (signal 11)
- [ ] It ran out of disk space
> 139 is 128 plus the signal number 11, SIGSEGV.
```

```quiz
An AddressSanitizer report says "heap-buffer-overflow ... 0 bytes after 5-byte region". What does it mean?
- [ ] A string was too short
- [x] The program wrote right past the end of a 5-byte block
- [ ] The memory was freed twice
- [ ] The stack is full
> The access happened just after the end of the allocated block: an off-by-one.
```

```quiz
In gdb, a crash shows `u=0x0` in a function. Where is the real bug most likely?
- [ ] In the compiler
- [x] In the caller, which passed a null pointer without checking
- [ ] In the C library
- [ ] In the operating system
> The function received NULL; the code that produced and passed it should have tested it.
```

```quiz
When is `assert` the right tool?
- [ ] To check that a file exists
- [ ] To validate what the user typed
- [x] To state a condition that can only fail because of a bug in the program
- [ ] To handle a full disk
> Run-time conditions need real error handling; asserts document and catch programmer mistakes.
```

```quiz
What is the first step of debugging a failure?
- [ ] Rewrite the function
- [ ] Add random prints everywhere
- [x] Reproduce it reliably, then reduce it to the smallest failing case
- [ ] Switch to another language
> A reproducible, small failure can be examined with tools; a vague one cannot.
```
