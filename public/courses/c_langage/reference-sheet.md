# Annex A: the C quick reference

> Objectives: find any rule of the course in seconds, and know which chapter explains it.

This page is a map, not a lesson. Each line gives the rule and the section that explains it.

## Compiling and running

| I want to | Command |
|---|---|
| compile with checks | `gcc -std=c17 -Wall -Wextra -g prog.c -o prog` |
| debug memory errors | add `-fsanitize=address,undefined` |
| link the math library | add `-lm` at the end |
| see the exit status | `echo $?` right after the run |

Details: [see the four stages yourself](/courses/c_langage#see-the-four-stages-yourself) and [step zero: the compiler already knows](/courses/c_langage#step-zero-the-compiler-already-knows).

## Types and operators

| Rule | Where |
|---|---|
| `char` is 1 byte; `int`, `long`, `size_t` sizes depend on the machine: use `<stdint.h>` for exact sizes | [basic types and their sizes](/courses/c_langage#basic-types-and-their-sizes) |
| signed overflow is undefined; unsigned wraps around | [signed, unsigned and overflow](/courses/c_langage#signed-unsigned-and-overflow) |
| `&` `\|` `^` `~` `<<` `>>` work on bits | [bitwise operators](/courses/c_langage#bitwise-operators) |
| `a = b == c` is `a = (b == c)`; when unsure, add parentheses | [the conditional expression and precedence](/courses/c_langage#the-conditional-expression-and-precedence) |
| an expression with mixed types is converted to the larger type | [type conversions](/courses/c_langage#type-conversions) |

## Flow of control

- `if`, `else`, `while`, `for`, `do ... while`, `switch`, `break`, `continue`, `goto`: [chapter 3](/courses/c_langage#why-control-flow-is-the-whole-game).
- A `switch` case falls through to the next one unless you write `break`: [switch](/courses/c_langage#switch).
- `goto` is for one thing, a single cleanup exit: [goto and labels](/courses/c_langage#goto-and-labels).

## Functions and the preprocessor

- A function is declared by a **prototype** before it is used: [functions and prototypes](/courses/c_langage#functions-and-prototypes).
- The order in which arguments are evaluated is not defined: [order of evaluation: a trap](/courses/c_langage#order-of-evaluation-a-trap).
- `static` on a global hides it from other files; in a function it keeps its value: [scope, external variables and static](/courses/c_langage#scope-external-variables-and-static).
- Every header needs an include guard: [header files and include guards](/courses/c_langage#header-files-and-include-guards).
- Macros replace text, not values; put parentheses around every parameter: [the preprocessor](/courses/c_langage#the-preprocessor).

## Pointers and memory

| Expression | Meaning |
|---|---|
| `&x` | the address of `x` |
| `*p` | the object `p` points to |
| `a[i]` | the same as `*(a + i)` |
| `p + 1` | the next object, not the next byte |
| `char *s` / `char s[]` | a pointer to text / an array that owns the text |
| `int (*f)(int)` | a pointer to a function |

Read declarations from the name outward: [reading complicated declarations](/courses/c_langage#reading-complicated-declarations). Function pointers: [pointers to functions](/courses/c_langage#pointers-to-functions).

Every `malloc` needs one `free`, a string needs one more byte for its final zero, and a pointer is tested against `NULL` before it is used.

## Records with struct

- `struct`, `.` and `->`: [declaring and using a structure](/courses/c_langage#declaring-and-using-a-structure).
- A pointer to the same structure makes lists and trees: [self-referential structures](/courses/c_langage#self-referential-structures-building-a-linked-list).
- `union` shares one memory area; bit-fields pack small values: [unions and bit-fields](/courses/c_langage#unions-and-bit-fields).

## Reading and writing

- Read a line with `fgets`, convert with `sscanf` or `strtol`; never `gets`: [formatted input](/courses/c_langage#formatted-input-and-why-scanf-is-dangerous).
- Errors go to `stderr`, success is exit status 0: [errors, stderr and the exit status](/courses/c_langage#errors-stderr-and-the-exit-status).
- Underneath: file descriptors 0, 1, 2 and `read`/`write`: [file descriptors](/courses/c_langage#file-descriptors).

## The ten mistakes that cost the most

1. Forgetting the final zero of a string.
2. Reading or writing one element past the end of an array.
3. Using a pointer after `free`, or freeing twice.
4. Using a variable before giving it a value.
5. Writing `=` where `==` was meant.
6. Comparing strings with `==` instead of `strcmp`.
7. Ignoring the result of `fopen`, `malloc`, `read` or `scanf`.
8. Relying on the size of `int`, or on signed overflow.
9. A macro without parentheses around its parameters.
10. Not compiling with `-Wall -Wextra` and not reading what it says.

The tools of [the debugging chapter](/courses/c_langage#a-method-that-works) find nearly all of them.

## Practice: using the reference

```exercise
Which compiler option links the math library? Answer with the exact option.
--- answer
-lm
--- explain
-lm asks the linker for the math library, and it goes after the source files on the command line.
--- hint
It starts with -l.
```

```exercise
a is an array and i an integer. Write the expression equal to a[i] using a pointer and no brackets. Write it without spaces, for example *(a+i).
--- answer
*(a+i)
*(i+a)
--- explain
a[i] is defined as *(a + i): the address arithmetic of chapter 5 scales i by the size of an element.
--- hint
Add the index to the address, then dereference.
```

## Key takeaways: the quick reference

- Compile with `-std=c17 -Wall -Wextra -g`, and add the sanitizers while developing.
- `a[i]` is `*(a + i)`; `p + 1` moves by one object.
- Prototypes, include guards, parenthesized macros and `static` keep a program of several files orderly.
- Check every result that can fail, and send errors to `stderr`.

```quiz
Which expression is exactly equivalent to `a[3]`?
- [ ] `&a + 3`
- [x] `*(a + 3)`
- [ ] `a + 3`
- [ ] `(*a) + 3`
> The index is added to the address, scaled by the element size, and the result is dereferenced.
```

```quiz
Why must a macro parameter be written in parentheses in the replacement text?
- [ ] To make the macro faster
- [x] Because the argument is pasted as text, and operator precedence can change its meaning
- [ ] Because the preprocessor requires it
- [ ] To make it a function
> SQUARE(a+1) with x*x gives a+1*a+1; with (x)*(x) it gives the intended product.
```

```quiz
A function returns 0 for success. Where does a script read that value?
- [ ] In stdout
- [x] In the exit status, `$?` in the shell
- [ ] In errno
- [ ] In argv
> The exit status is the value returned by main, which the shell stores in `$?`.
```
