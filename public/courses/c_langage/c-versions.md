# Annex C: from K&R C to C23

> Objectives: know what changed in each version of C, what the book you may have in your hands does not contain, and which standard to compile with.

## Why there are versions

C was designed by Dennis Ritchie in the early 1970s at Bell Labs. A language that lives for fifty years in operating systems, databases and microcontrollers has to change slowly, with great care not to break old code. Each version is a **standard**: a document that says what every compiler must accept and do.

## K&R C (1978)

*The C Programming Language* by Brian Kernighan and Dennis Ritchie, first edition, was the definition of C for ten years. Functions had no prototypes: the old form declared parameters after the name, and the compiler did not check the arguments of a call.

## ANSI C, C89 / C90 (1989, 1990)

The first official standard (ANSI in 1989, adopted by ISO in 1990). It brought **prototypes**, `void`, `const`, the standard library as it is described in this course, and `<stdarg.h>`. The second edition of K&R (1988) describes this language. This course follows its structure.

## C99 (1999)

The version that made C comfortable. All of it compiles with `-std=c99`:

```c
int squares[4] = { [2] = 9, [3] = 16 };     /* designated initializers */
for (int i = 0; i < 4; i++) { ... }          /* a variable declared in the loop */
// a line comment
long long big = 1LL << 40;                   /* at least 64 bits */
```

Also new: `<stdbool.h>` (`bool`), `<stdint.h>` (exact sizes), `inline`, and variable-length arrays (`int a[n];`, made optional later because they can overflow the stack without warning: avoid them).

## C11 (2011)

Standard support for threads and atomics, plus two small tools worth knowing:

```c
static_assert(sizeof(int) >= 4, "this program needs 32-bit ints");   /* checked at compile time */
#define TYPE_NAME(x) _Generic((x), int: "int", double: "double", char *: "string", default: "other")
```

`TYPE_NAME(2.5)` gives `"double"`: `_Generic` chooses an expression by the type of its argument. This is also the version that **removed `gets`**, as chapter 7 explains.

## C17 (2018)

A bug-fix edition of C11: no new feature, only corrections. This is the version this course uses (`-std=c17`).

## C23 (2024)

The latest standard. It makes the language more modern and safer. With a recent compiler (GCC 13 accepts it as `-std=c2x`):

```c
constexpr int LIMIT = 8;
int *p = nullptr;                /* a real null pointer constant */
bool ready = true;               /* bool, true and false are keywords: no header needed */
int mask = 0b1010'0101;          /* binary literals and digit separators */
auto total = LIMIT * 2;          /* the type is deduced from the initializer */
typeof(total) copy = total;      /* typeof is standard */
int zeroed[4] = {};              /* the empty initializer */
```

Support depends on the compiler and its version: check before relying on it in a project that other people build.

## Which one to use

| Situation | Choice |
|---|---|
| learning, and new code | `-std=c17` with `-Wall -Wextra` |
| Linux kernel | its own dialect (GNU C), not selectable by you |
| old code that must compile as is | the version it was written for, often `-std=gnu89` or `-std=c99` |
| you want the newest features | `-std=c2x` after checking your compiler |

The options starting with `gnu` (`-std=gnu17`) add the system extensions to the standard. Code that must work everywhere should compile with the plain `c` form.

## Practice: dating the feature

```exercise
Which version of C removed the function gets? Answer with the version, for example C99.
--- answer
C11
--- explain
The 2011 standard removed gets because it cannot be used safely: it has no limit on the size it writes.
--- hint
It came after C99.
```

```exercise
What is the standard null pointer constant added in C23? Answer with the keyword.
--- answer
nullptr
--- explain
C23 adds nullptr, a null pointer constant of its own type, instead of the integer 0 or the macro NULL.
--- hint
It resembles the keyword of C++.
```

## Key takeaways: the versions of C

- K&R C (1978) had no prototypes; C89/C90 added them and defined the library of this course.
- C99 added declarations anywhere, designated initializers, `bool`, `long long`, `<stdint.h>` and `//` comments.
- C11 added `_Generic`, `static_assert`, threads, and removed `gets`; C17 only fixed C11.
- C23 adds `nullptr`, `constexpr`, `auto`, `typeof`, binary literals and keyword `bool`.
- For learning and new code, compile with `-std=c17 -Wall -Wextra`.

```quiz
Which version first made the standard library and prototypes official?
- [ ] K&R C (1978)
- [x] C89 / C90
- [ ] C99
- [ ] C23
> The first ANSI standard (1989), adopted by ISO as C90, introduced prototypes and defined the library.
```

```quiz
What does `int a[4] = { [2] = 9 };` do?
- [ ] It does not compile
- [x] It sets element 2 to 9 and the others to 0 (a C99 designated initializer)
- [ ] It sets all elements to 9
- [ ] It creates an array of 2 elements
> Designated initializers name the element; the unnamed ones are zero.
```

```quiz
Which compile option selects the standard this course uses?
- [ ] `-std=c89`
- [ ] `-std=c2x`
- [x] `-std=c17`
- [ ] `-std=k&r`
> C17 is the fixed-up C11, supported by every recent compiler.
```
