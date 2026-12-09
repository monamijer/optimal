# Types, operators and expressions

> Objectives: choose the right type for a value, predict what an expression computes, and use bit operations the way real systems do.

## Why types decide so much

In C, a type is a promise about **how many bytes** a value takes and **how those bytes are read**. The same eight bits can be the number 65 or the letter `A`; only the type tells which one.

That promise has consequences everywhere:

- A compiler keeps each variable's type in its symbol table, and uses it to pick the right machine instruction.
- A file format or a network packet is a list of fields with exact sizes. A 16-bit port number that you store in 8 bits is simply wrong.
- Linux kernel code uses types of an exact size, named `u8`, `u16`, `u32` and `u64`, because hardware registers have exact sizes. User programs get the same tools from `<stdint.h>`.

## Basic types and their sizes

| Type | What it holds | Size you can rely on |
|---|---|---|
| `char` | a character or a small integer | exactly 1 byte |
| `int` | the natural integer of the machine | at least 16 bits, usually 32 |
| `long` | a larger integer | at least 32 bits |
| `float`, `double` | numbers with a fractional part | single and double precision |

The language only guarantees minimum sizes. When the size matters, say it:

```c
#include <stdint.h>

uint8_t  flags;     /* exactly 8 bits, unsigned  */
uint32_t id;        /* exactly 32 bits, unsigned */
int64_t  balance;   /* exactly 64 bits, signed   */
```

`sizeof` tells you the size in bytes of a type or a variable, at compile time. Use it instead of writing numbers by hand.

### A bug that waited until 2038

Many systems count time as the number of seconds since 1 January 1970, stored in a signed 32-bit integer. Such a counter runs out on 19 January 2038, and then wraps to a date in 1901. This is not a hypothetical: choosing a type is choosing a deadline. Modern systems use 64-bit time for that reason.

## Signed, unsigned and overflow

`unsigned` types cannot be negative and wrap around when they overflow: `unsigned char` holds 0 to 255, and 255 + 1 gives 0. For *signed* types, overflow is not defined by the language: the compiler may assume it never happens, and your program may behave strangely. Treat overflow as a bug in both cases.

## Constants

```c
int n = 42;          /* decimal */
int mask = 0x1F;     /* hexadecimal: 31 */
int mode = 0755;     /* octal: the leading 0 matters! */
char letter = 'A';   /* a character constant has the value of the character */
```

Octal looks like a relic, but it is alive: Unix file permissions are written in octal, as in `chmod 755`. A string constant such as `"hello"` is an array of characters ending with `'\0'`.

`enum` gives names to a set of integer constants:

```c
enum command { CMD_GET, CMD_SET, CMD_DELETE };
```

## Declarations

A declaration says what a name is. `const` promises you will not change the value, and the compiler holds you to it:

```c
const int max_keys = 1000;
```

Declare a variable where you first use it, and give it a value at once. An uninitialized local variable contains whatever was in memory before: reading it is a bug that may look fine for a month.

## Arithmetic, relational and logical operators

The arithmetic operators are `+ - * / %`. Integer division drops the fraction: `7 / 2` is 3 and `-7 / 2` is -3. `%` gives the remainder and only works on integers.

Relational operators (`< <= > >= == !=`) and logical operators (`&&`, `||`, `!`) produce 1 for true and 0 for false. In C, **any non-zero value counts as true**. `&&` and `||` stop as soon as the answer is known:

```c
if (p != NULL && p->count > 0)   /* safe: the second test only runs when p is valid */
    use(p);
```

This short-circuit rule is a tool, not a detail: it lets you write the safe test and the dangerous one in a single line.

One classic trap: `=` assigns and `==` compares. `if (x = 5)` assigns 5 to `x` and is always true; `-Wall` warns about it.

## Type conversions

When two operands have different types, C converts the smaller one to the larger one. When you assign a wide value to a narrow variable, high bits are lost:

```c
int big = 300;
unsigned char small = big;    /* 300 does not fit in 8 bits: small is 44 */

double average = 7 / 2;       /* 3.0: the division happened on integers first */
double better  = 7 / 2.0;     /* 3.5 */
```

In 1996 the first launch of the Ariane 5 rocket was lost after a 64-bit floating-point value was converted to a 16-bit integer that was too small for it. That software was written in Ada, not C, but the lesson is exactly this section: a conversion that loses information is a decision, so make it on purpose and check the range.

A *cast* asks for a conversion explicitly: `(double) total / count`.

## Increment, decrement and assignment operators

`i++` adds 1 after the value is used, `++i` adds 1 before. `x += 5` means `x = x + 5`. Used on their own, they are shorthand; do not combine two of them with the same variable in one expression, because the language does not say in which order they happen.

## Bitwise operators

| Operator | Meaning | Example |
|---|---|---|
| `&` | AND: keep bits set in both | `5 & 3` is 1 |
| `\|` | OR: bits set in either | `5 \| 3` is 7 |
| `^` | XOR: bits that differ | `5 ^ 3` is 6 |
| `~` | NOT: flip every bit | `~0` is all ones |
| `<<` `>>` | shift left or right | `1 << 4` is 16 |

Bits are how systems pack many yes/no facts into one number. A Unix permission is three groups of three bits (read, write, execute for the owner, the group and everyone else). The octal `0755` means `rwxr-xr-x`: 7 is `111`, 5 is `101`.

A decoder for a permission mode, using masks:

```c
#include <stdio.h>

#define READ  4
#define WRITE 2
#define EXEC  1

static void show(int bits)
{
    putchar(bits & READ  ? 'r' : '-');
    putchar(bits & WRITE ? 'w' : '-');
    putchar(bits & EXEC  ? 'x' : '-');
}

int main(void)
{
    int mode = 0755;
    show((mode >> 6) & 7);   /* owner */
    show((mode >> 3) & 7);   /* group */
    show(mode & 7);          /* others */
    putchar('\n');           /* prints rwxr-xr-x */
    return 0;
}
```

The pattern *shift to bring the field to the right, then mask* is how code reads fields out of network headers, file formats and hardware registers.

## The conditional expression and precedence

`condition ? a : b` is an expression that gives `a` when the condition is true and `b` otherwise, as used above. Operators have priorities (`*` before `+`, `&&` before `||`), and the table is long. Do not memorize it: add parentheses wherever a reader could hesitate. `(mode & READ) != 0` is better than relying on the rules.

## MiniBase, step 2: a record with exact sizes

MiniBase will store records. Decide their layout now, with exact types:

```c
#include <stdint.h>

#define FLAG_DELETED 0x01
#define FLAG_PINNED  0x02

struct record_header {
    uint32_t id;       /* 4 bytes */
    uint16_t key_len;  /* 2 bytes */
    uint8_t  flags;    /* 1 byte: bit 0 = deleted, bit 1 = pinned */
};
```

Marking a record deleted is `flags |= FLAG_DELETED;`, testing it is `flags & FLAG_DELETED`, and clearing it is `flags &= ~FLAG_DELETED;`. You will give the structure a real home in the chapter on structures; the point here is that the *types* already decide how many bytes a record costs on disk. The three fields add up to 7 bytes, yet `sizeof(struct record_header)` is 8 on a typical machine: the compiler adds *padding* to align fields. Why, and how to control it, is part of the structures chapter.

## Practice: evaluate by hand

```exercise
In C, what is the value of the expression `7 / 2`? Answer with the number.
--- answer
3
--- explain
Both operands are integers, so the division is an integer division and the fraction is dropped.
--- hint
There is no decimal point in either operand.
```


```exercise
What is the value of `5 & 3`? Answer with the number.
--- answer
1
--- explain
5 is 101 and 3 is 011 in binary; only the last bit is set in both, so the result is 001.
--- hint
Write both numbers in binary and keep the bits set in both.
```


```exercise
What is the value of `1 << 4`? Answer with the number.
--- answer
16
--- explain
Shifting left by 4 multiplies by 2 four times: 1 × 16.
--- hint
Each left shift doubles the value.
```


```exercise
An `unsigned char` holds 255 and you add 1. What does it hold now? Answer with the number.
--- answer
0
--- explain
Unsigned types wrap around: 256 does not fit in 8 bits, so the value restarts at 0.
--- hint
The maximum of an 8-bit unsigned value is 255.
```


## Key takeaways: types and expressions

- A type fixes the size of a value and how its bytes are read. Choose it as you would choose a format.
- Use `<stdint.h>` types (`uint8_t`, `uint32_t`, ...) when the exact size matters.
- Integer division drops the fraction; mixed conversions can silently lose bits.
- `&&` and `||` stop early; `=` is not `==`.
- Bit operators pack and read many flags in one number: shift, mask, test.
- When in doubt about precedence, add parentheses.

```quiz
Which type should you choose for a field that must be exactly 16 bits wide in a file format?
- [ ] `int`
- [ ] `long`
- [x] `uint16_t`
- [ ] `char`
> `int` and `long` only guarantee minimum sizes; `uint16_t` is exactly 16 bits.
```

```quiz
What does `double average = 7 / 2;` store in `average`?
- [ ] 3.5
- [x] 3.0
- [ ] 4.0
- [ ] It does not compile
> The division is done on integers first (giving 3), and only then converted to double.
```

```quiz
Why is `if (p != NULL && p->count > 0)` safe?
- [ ] The compiler adds a hidden check
- [x] `&&` stops at the first false operand, so `p->count` is only read when `p` is not NULL
- [ ] NULL has the value 1
- [ ] Both sides always run, but errors are ignored
> Short-circuit evaluation lets the second test rely on the first.
```

```quiz
How do you clear the bit `FLAG_DELETED` in `flags` without touching the other bits?
- [ ] `flags = FLAG_DELETED;`
- [ ] `flags |= FLAG_DELETED;`
- [x] `flags &= ~FLAG_DELETED;`
- [ ] `flags ^= flags;`
> `~FLAG_DELETED` has every bit set except that one; AND-ing keeps all the others.
```

```quiz
In `chmod 755 file`, what does the digit 5 (second one) mean?
- [ ] Read and write
- [ ] Write and execute
- [x] Read and execute, for the group
- [ ] Read only, for everyone
> 5 is binary 101: read (4) plus execute (1). The three digits are owner, group and others.
```

```flashcard
Why use the `<stdint.h>` types such as `uint8_t` or `uint32_t`?
---
When the exact size matters: they have a fixed width, while the size of `int` or `long` depends on the platform.
```

```flashcard
What does `if (x = 3)` do?
---
It assigns 3 to `x`, then tests the result: 3 is non-zero, so the condition is always true. You probably meant `==`.
```
