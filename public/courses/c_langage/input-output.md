# Input and output

> Objectives: read and write text and files safely, report errors the way other programs expect, and make MiniBase remember its data between runs.

## Why input and output decide whether a program is useful

A program that cannot receive data or deliver results is a calculator that nobody can press. And input is where the world hands your program *untrusted bytes*: a mistake in how you read them is the most common source of security flaws in C.

Every Unix program starts with three streams already open:

- **stdin**, the input (the keyboard, or a file, or the output of another program);
- **stdout**, the normal output;
- **stderr**, the error output, kept separate on purpose.

The shell connects these streams for you, without your program knowing:

```text
./count < book.txt              # stdin comes from a file
./count > result.txt            # stdout goes to a file
./count 2> errors.txt           # only stderr goes to a file
cat book.txt | ./count          # stdout of cat becomes stdin of count
```

This is why the little `wc` of the guided tour is already a real tool: it works on a file, on a pipe or on a keyboard, with no change. The cost is linear in the size of the input, see [Algorithms: why measure complexity](/courses/algorithms#why-measure-complexity).

## Formatted output with printf

`printf` builds text from a **format string**: ordinary characters are copied, and each `%` conversion consumes one argument.

```c
#include <stdio.h>

int main(void)
{
    int n = 42;
    double pi = 3.14159265;
    const char *name = "Ada";
    size_t size = sizeof n;

    printf("[%d] [%5d] [%-5d] [%05d]\n", n, n, n, n);      /* width, left-justify, zero padding */
    printf("[%x] [%o] [%c]\n", 255, 8, 'A');                /* hexadecimal, octal, character */
    printf("[%f] [%.2f] [%8.3f]\n", pi, pi, pi);            /* floating point and precision */
    printf("[%s] [%10s] [%-10s]\n", name, name, name);      /* strings */
    printf("[%zu] [%%]\n", size);                           /* size_t, and a literal percent sign */
    return 0;
}
```

The most useful conversions are `%d` (int), `%u` (unsigned), `%ld` (long), `%zu` (`size_t`, the type of `sizeof`), `%f` (double), `%c` (character), `%s` (string), `%x` (hexadecimal) and `%%`. The compiler cannot always check that a conversion matches its argument, but `-Wall` does check `printf` formats: a `%d` given a `double` is a bug it will report.

### Functions with a variable number of arguments

`printf` is itself a normal function, which takes a format and then any number of arguments. You can write your own with `<stdarg.h>`; `vfprintf` passes the arguments on:

```c
#include <stdarg.h>
#include <stdio.h>

/* Like printf, but writes to stderr with a prefix: a function with a variable number of arguments. */
static void log_msg(const char *fmt, ...)
{
    va_list ap;
    va_start(ap, fmt);
    fputs("[minibase] ", stderr);
    vfprintf(stderr, fmt, ap);
    fputc('\n', stderr);
    va_end(ap);
}

int main(void)
{
    log_msg("loaded %d keys from %s", 3, "data.mb");
    log_msg("done");
    return 0;
}
```

A real program uses this to write log lines with a common prefix, on `stderr`.

## Formatted input, and why scanf is dangerous

`scanf` reads and converts input directly, which looks convenient and is a minefield: it stops at the first character that does not fit, leaves it in the input, and a `%s` without a width writes as many characters as it receives, past the end of your array. The safe pattern is to read a **whole line** with a size limit, then convert it:

```c
#include <stdio.h>

int main(void)
{
    char line[64];
    int age;

    printf("age? ");
    if (fgets(line, sizeof line, stdin) == NULL)         /* read a whole line: never overflows */
        return 1;
    if (sscanf(line, "%d", &age) != 1) {                 /* sscanf returns how many values it converted */
        fprintf(stderr, "not a number: %s", line);
        return 1;
    }
    printf("next year: %d\n", age + 1);
    return 0;
}
```

`fgets` never writes more than `sizeof line` bytes, and `sscanf` returns the number of values converted, so a wrong input is detected instead of ignored.

### The function that was removed from the language

The standard once had `gets(line)`, which reads a line *with no limit at all*. In 1988 the Morris worm, one of the first programs to spread across the internet, used a call to `gets` in the `fingerd` service to overflow a buffer and take control of machines. The function was deprecated and finally removed from the language in C11, and compilers still warn when you use it. The lesson is general: **every read must know the size of the place it writes into**.

## Files

`fopen` opens a file and returns a `FILE *`, or `NULL` if it fails. The mode is `"r"` (read), `"w"` (write, erasing the file) or `"a"` (append). Always test the result, and close with `fclose`. Writing may fail late, so a careful program also checks the result of `fclose`.

Reading a file line by line is the same loop as reading the keyboard, with `f` in place of `stdin`. `perror` prints your message followed by the reason the system gives, on `stderr`.

## Errors, stderr and the exit status

A well-behaved program tells the truth in two ways: a message on `stderr` for a human, and an **exit status** for the program that launched it. By convention `0` means success and a non-zero value means failure. `grep`, for example, returns 0 if it found a match, 1 if it found none, and 2 if an error occurred. A script can then write `if grep -q error log; then ...`.

Here is a small `grep` that follows the same convention:

```c
#include <stdio.h>
#include <string.h>

/* usage: mygrep WORD FILE...   exit status: 0 = match found, 1 = no match, 2 = error */
int main(int argc, char *argv[])
{
    if (argc < 3) {
        fprintf(stderr, "usage: %s WORD FILE...\n", argv[0]);
        return 2;
    }

    int found = 0, failed = 0;
    for (int i = 2; i < argc; i++) {
        FILE *f = fopen(argv[i], "r");
        if (f == NULL) {
            perror(argv[i]);                 /* "name: No such file or directory" on stderr */
            failed = 1;
            continue;
        }
        char line[1024];
        while (fgets(line, sizeof line, f) != NULL)
            if (strstr(line, argv[1]) != NULL) {
                printf("%s: %s", argv[i], line);
                found = 1;
            }
        fclose(f);
    }
    return failed ? 2 : found ? 0 : 1;
}
```

Try it. Notice that a missing file is reported on `stderr` and does not prevent the others from being read, and that the final status tells a script the difference between "no match" and "something broke":

```text
./mygrep kernel notes.txt ; echo "status $?"
```

### Buffering: why output sometimes appears late

`stdout` is buffered: text is collected and written in blocks. On a terminal it is flushed at each newline; when redirected to a file or a pipe it is flushed only when the buffer is full or when the program ends or calls `fflush(stdout)`. `stderr` is not buffered, so error messages appear at once. If a program crashes, anything left in the `stdout` buffer is lost, which is a classic reason for "the last line is missing".

## The standard library at a glance

You have already met most of it. As a map:

| Header | What it offers |
|---|---|
| `<stdio.h>` | input and output, files, `printf` and `scanf` families |
| `<string.h>` | copying and comparing strings and memory: `strlen`, `strcmp`, `strcpy`, `memcpy` |
| `<ctype.h>` | classifying characters: `isdigit`, `isalpha`, `toupper` |
| `<stdlib.h>` | `malloc` and `free`, `exit`, `qsort`, conversions such as `strtol` |
| `<math.h>` | `sqrt`, `pow`, `sin`; link with `-lm` on Linux |

Prefer `strtol` to `atoi` when converting text to a number: it tells you whether the text was valid.

## MiniBase, step 7: a memory that survives

MiniBase can now save its entries to a text file and read them back at startup. The idea is a format simple enough to read with your own eyes: one entry per line, the key, a tab, the value. The store gets a function that visits every entry (it takes a pointer to a function, as in chapter 5), and `store_save` and `store_load` use it:

```c
/* Calls fn(key, value, ctx) for every entry: a function pointer, as in chapter 5. */
void store_each(void (*fn)(const char *key, const char *value, void *ctx), void *ctx)
{
    for (int i = 0; i < BUCKETS; i++)
        for (const struct entry *e = table[i]; e != NULL; e = e->next)
            fn(e->key, e->value, ctx);
}

static void write_entry(const char *key, const char *value, void *ctx)
{
    fprintf((FILE *)ctx, "%s\t%s\n", key, value);      /* one entry per line, key and value separated by a tab */
}

int store_save(const char *path)
{
    FILE *f = fopen(path, "w");
    if (f == NULL)
        return -1;
    store_each(write_entry, f);
    return fclose(f) == 0 ? 0 : -1;                    /* fclose reports write errors too */
}

int store_load(const char *path)
{
    FILE *f = fopen(path, "r");
    if (f == NULL)
        return -1;                                     /* no file yet: not an error for the caller */
    char line[256];
    while (fgets(line, sizeof line, f) != NULL) {
        line[strcspn(line, "\n")] = '\0';
        char *tab = strchr(line, '\t');
        if (tab == NULL)
            continue;                                  /* skip a damaged line */
        *tab = '\0';
        store_set(line, tab + 1);
    }
    fclose(f);
    return 0;
}
```

Add a `save` command to the table, call `store_load(path)` at startup (a missing file simply means a new database), and print `loaded <path>` on `stderr` when it succeeds. Check it:

```text
printf 'set name Ada Lovelace\nsave\nquit\n' | ./minibase
cat minibase.dat
printf 'get name\nquit\n' | ./minibase
```

The second run prints `Ada Lovelace`: the data survived. This is the principle of every database, with a much more careful file format.

## Practice: input and output

```exercise
A program exits with return 2. What does a script conventionally conclude: success or failure? Answer with one word.
--- answer
failure
--- explain
Only 0 means success. Any other status signals an error, and the value may say what kind.
--- hint
Which exit status means success?
```

```exercise
What does printf("[%5d]", 42) print, if the brackets are included? Answer with the exact text, with the spaces.
--- answer
[   42]
--- explain
The width 5 pads the number on the left with spaces: three spaces then 42.
--- hint
The number is shown in a field of 5 characters.
```

```exercise
Which stream should an error message go to: stdout or stderr? Answer with one word.
--- answer
stderr
--- explain
Errors go to stderr, so they are not mixed into the output that another program may be reading, and so they still appear when stdout is redirected.
--- hint
It is the stream kept separate on purpose.
```

## Key takeaways: input and output

- A program starts with stdin, stdout and stderr; the shell can connect them to files and to other programs.
- `printf` formats text; its conversions must match its arguments (`-Wall` checks).
- Read a line with `fgets` and convert it with `sscanf`; never read into a buffer without a size limit. `gets` was removed from the language for that reason.
- Test every `fopen`, close what you open, and report failures with `perror` on stderr.
- Return 0 on success and non-zero on failure, so that scripts can rely on you.
- `stdout` is buffered, `stderr` is not.

```quiz
Why should you prefer `fgets` to `gets`?
- [ ] fgets is faster
- [x] fgets takes the size of the buffer, so it cannot write past its end
- [ ] gets does not exist in C
- [ ] fgets removes the newline
> gets has no size limit; it was removed from the language because it cannot be used safely.
```

```quiz
What does `sscanf(line, "%d", &n)` return when the text is "abc"?
- [ ] 1
- [x] 0
- [ ] -1
- [ ] The value of n
> It returns the number of values converted: none here, which lets the program detect bad input.
```

```quiz
A script runs your program and checks `$?`. What does 0 mean?
- [ ] The program printed nothing
- [x] The program succeeded
- [ ] The program crashed
- [ ] The program read no input
> The exit status 0 means success by convention.
```

```quiz
Why is an error message better written to stderr than to stdout?
- [ ] stderr is faster
- [x] It stays separate from the normal output, which may be redirected or piped to another program
- [ ] stdout cannot print text
- [ ] stderr is always colored
> Redirecting stdout to a file does not hide errors from the user.
```

```quiz
A program prints a line with printf, then crashes, and the line never appears when its output goes to a file. What is the most likely reason?
- [ ] printf failed silently
- [x] The line was still in the stdout buffer and was lost in the crash
- [ ] The file was read-only
- [ ] stderr swallowed it
> Output to a file is flushed only when the buffer is full, at exit, or with fflush.
```

```flashcard
What is the safe way to read a line of input?
---
Read it with `fgets`, which takes a size limit, then convert it with `sscanf`. `gets` was removed from the language because it cannot limit the size.
```

```flashcard
What is the difference between `stdout` and `stderr` buffering?
---
`stdout` is buffered, `stderr` is not: error messages appear immediately, while normal output may appear later.
```
