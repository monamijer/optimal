# Annex B: the standard library, header by header

> Objectives: know what each standard header offers, and the three or four traps that go with each.

The standard library is small enough to know by heart. Every function below is declared in the header that names its group. The examples were compiled and run with `gcc -std=c17 -Wall -Wextra`.

## stdio.h: input and output

`printf`, `fprintf`, `snprintf`, `fgets`, `sscanf`, `fopen`, `fclose`, `fread`, `fwrite`, `perror`. See [formatted output](/courses/c_langage#formatted-output-with-printf).

Trap: `snprintf` returns the length the text **would have had**, not the number of bytes written. A result larger than the buffer means the text was cut:

```c
char small[8];
int would = snprintf(small, sizeof small, "%s", "kernel panic");
printf("%d [%s]\n", would, small);   /* 12 [kernel ] */
```

It always writes the final zero, so the buffer holds at most 7 characters. Compare the result with `sizeof small` to detect truncation.

## string.h: text and raw memory

| Function | Use |
|---|---|
| `strlen(s)` | length, without the final zero |
| `strcmp(a, b)` | negative, zero or positive: compare, never use `==` |
| `strncpy`, `strncat` | bounded copies; read their rules before use, `strncpy` may not write a final zero |
| `strchr`, `strstr` | find a character or a text |
| `memcpy(d, s, n)` | copy bytes; the areas must **not** overlap |
| `memmove(d, s, n)` | copy bytes; overlap allowed |
| `memcmp`, `memset` | compare or fill bytes |

Overlap is the trap. Shifting text inside the same buffer needs `memmove`:

```c
char buf[16];
memcpy(buf, "abc", 4);
memmove(buf + 1, buf, 4);   /* buf is now "aabc" */
```

## stdlib.h: memory, conversion, exit

- `malloc`, `calloc`, `realloc`, `free`: [the allocator of chapter 8](/courses/c_langage#an-advanced-example-how-malloc-works) shows what they do.
- `exit`, `abort`, `atexit`; `qsort`, `bsearch`: [pointers to functions](/courses/c_langage#pointers-to-functions).
- `strtol`, `strtod` convert text to numbers. Unlike `atoi`, they tell you where they stopped and whether the number was too large:

```c
char *end;
errno = 0;
long v = strtol("42abc", &end, 10);    /* v is 42, end points to "abc" */
v = strtol("99999999999999999999", &end, 10);
/* v is LONG_MAX and errno == ERANGE */
```

Set `errno` to 0 before the call: a function never resets it for you, it only sets it on failure.

## ctype.h: classifying characters

`isdigit`, `isalpha`, `isalnum`, `isspace`, `isupper`, `islower`, `toupper`, `tolower`. They work on one character, passed as an `int` whose value is that of an `unsigned char`. With a plain `char` that can be negative, cast first: `isalpha((unsigned char)c)`. The results are non-zero for true, not necessarily 1.

## math.h: mathematics

`sqrt`, `pow`, `fabs`, `floor`, `ceil`, `sin`, `cos`, `log`, `exp`. On Linux add `-lm` when linking. They work on `double`; `sqrt(16.0)` is `4.0`. Never compare two `double` with `==` after computing: compare the difference with a small tolerance.

## stdint.h and limits.h: exact sizes and limits

`int32_t`, `uint8_t`, `uint64_t` have the width in their name. `INT_MAX`, `LONG_MAX`, `CHAR_BIT`, `SIZE_MAX` give the limits of the machine. Use them instead of writing 2147483647. See [basic types and their sizes](/courses/c_langage#basic-types-and-their-sizes).

## stdarg.h: functions with a variable number of arguments

`va_list`, `va_start`, `va_arg`, `va_end` let you write a function like `printf`. The function must have some way to know how many arguments there are and of which type; the compiler cannot check it, which is why `printf` formats are checked specially by `-Wall`.

## assert.h and errno.h: bugs and failures

- `assert(cond)` stops a program when a **bug** is detected; `-DNDEBUG` removes it: [assert](/courses/c_langage#assert-say-what-must-be-true).
- `errno` holds the reason for the last failed call, `strerror(errno)` turns it into text, `perror("open")` prints both: `No such file or directory` for `ENOENT`.

## How to choose

1. Need to read or write text? `stdio.h`.
2. Need to compare, copy or search text or bytes? `string.h`.
3. Need memory, a conversion or a sort? `stdlib.h`.
4. Need to look at a character? `ctype.h`.
5. Anything else (files at the lowest level, directories, processes)? That is not the C library but the system, see [the Unix interface](/courses/c_langage#where-your-program-ends-and-the-kernel-begins).

## Practice: choosing the function

```exercise
Which function copies bytes between two areas that may overlap? Answer with the name.
--- answer
memmove
--- explain
memcpy requires separate areas; memmove handles overlap correctly.
--- hint
The name says it moves memory.
```

```exercise
snprintf(small, 8, "%s", "kernel panic") is called. What does it return? Answer with the number.
--- answer
12
--- explain
It returns the length the full text would have had: "kernel panic" has 12 characters, even though only 7 plus the final zero were stored.
--- hint
Count the characters of the text, not of the buffer.
```

```exercise
Which header declares strtol? Answer with the file name.
--- answer
stdlib.h
<stdlib.h>
--- explain
Conversions such as strtol, along with malloc, qsort and exit, are in stdlib.h.
--- hint
The general-purpose header.
```

## Key takeaways: the standard library

- One header per theme: `stdio`, `string`, `stdlib`, `ctype`, `math`, `stdint`, `limits`, `stdarg`, `assert`, `errno`.
- `snprintf` reports the would-be length; `strtol` reports where it stopped and sets `errno`; `memmove` handles overlap, `memcpy` does not.
- Cast to `unsigned char` before `ctype` functions, and link `-lm` for the math library.
- Anything about files at the lowest level or processes is the system, not the C library.

```quiz
`snprintf` returns 15 and the buffer holds 8 bytes. What happened?
- [ ] The call failed
- [x] The text was cut: it needed 15 characters, and only 7 plus a final zero were stored
- [ ] The buffer grew
- [ ] 15 bytes were written past the end
> snprintf never writes past the size you give it; the return value tells you the size that would have been needed.
```

```quiz
Why is `strtol` preferred over `atoi`?
- [ ] It is faster
- [x] It reports where the conversion stopped and detects out-of-range values
- [ ] It accepts any language
- [ ] It does not need a header
> atoi returns 0 for both "0" and invalid text; strtol lets you tell them apart.
```

```quiz
Which call is a bug when the areas overlap?
- [ ] `memmove(buf + 1, buf, 4)`
- [x] `memcpy(buf + 1, buf, 4)`
- [ ] `strlen(buf)`
- [ ] `memset(buf, 0, 4)`
> memcpy has undefined behavior on overlapping areas; memmove is made for them.
```

```quiz
You compile a program that calls `sqrt` and the linker reports an undefined reference. What is the usual fix on Linux?
- [ ] Include stdio.h
- [x] Add `-lm` at the end of the compile command
- [ ] Use `float` instead of `double`
- [ ] Add `-Wall`
> The math functions live in a separate library that must be linked.
```
