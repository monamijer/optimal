# Getting started: compile your first program

> Objectives: install a C compiler, turn a text file into a running program, and read the compiler's messages without fear.

## Why this course starts with the machine

You will write very little code in this chapter. The goal is to see, once, the whole trip from a text file to a program, because everything else in the course rests on it.

C is the language of the layers that everything else is built on:

- **Linux**, the kernel running most servers and every Android phone, is written mostly in C.
- **CPython**, the program that runs your Python code, is written in C.
- **SQLite**, **Redis** and **Git** are written in C.
- Compilers, databases, network stacks and the firmware of small devices are, to a large extent, C.

Learning C does not mean learning an old language. It means learning what the machine does when other languages say "just call this function".

## A short history

C was designed by Dennis Ritchie at Bell Labs in the early 1970s, so that the Unix operating system could be rewritten in something faster to port than assembly. That decision is why Unix spread to many different computers, and why C and Unix grew up together. In 1978 Brian Kernighan and Dennis Ritchie published *The C Programming Language*; for years that book *was* the definition of the language, which is why people say "K&R C".

The language was then standardized: ANSI C in 1989, ISO C in 1990, and later revisions known as C99, C11, C17 and C23. This course teaches the C you write today, and it tells you when something comes from the old days.

## From text to program

A compiler is a translator. When you run it, four things happen in order:

1. **Preprocessing.** Lines starting with `#` are handled: `#include <stdio.h>` pastes the content of that header into your file.
2. **Compilation.** Your C is translated into assembly, the instructions of your processor, in text form.
3. **Assembly.** The assembly becomes machine code in an *object file*.
4. **Linking.** Object files and library code (the part of `printf` that actually prints) are joined into one executable.

Think of building a house: the plan is your code, the compiler turns it into bricks, and the linker assembles the bricks and the standard parts (doors, pipes) into a finished building.

## Your first program

Save this as `hello.c`:

```c
#include <stdio.h>

int main(void)
{
    printf("Hello, world\n");
    return 0;
}
```

Compile and run it in a terminal (Linux, macOS, or Windows with WSL or MSYS2):

```text

gcc -std=c17 -Wall -Wextra hello.c -o hello
./hello
```

The options matter:

- `-std=c17` asks for a precise version of the language.
- `-Wall -Wextra` turn on warnings. A warning is the compiler telling you "this is legal, but it is probably a mistake". Treat each one as a bug report.
- `-o hello` names the program.

`main` is where the program starts. Its return value is the **exit status**: `0` means success, anything else means failure. This is not a ritual: shell scripts, `make` and every tool that runs your program read that number.

## See the four stages yourself

You can stop the compiler after each stage:

```text

gcc -E hello.c    # only preprocess: prints your file with stdio.h pasted in
gcc -S hello.c    # only compile: writes hello.s, the assembly
gcc -c hello.c    # compile and assemble: writes hello.o
gcc hello.o -o hello    # link
```

Open `hello.s` in an editor. It is not magic: a few dozen lines that move numbers between the processor's registers and call `printf`.

## Reading error messages

A message names a file, a line, and a complaint. For example, if you forget the semicolon after `printf(...)`, GCC reports something like:

```text

hello.c:5:5: error: expected ';' before 'return'
```

Three habits help more than any trick:

- Fix the **first** error only, then compile again. Later errors are often consequences of the first one.
- Look at the line *before* the one reported: a missing `;` is noticed on the next line.
- Read warnings. `-Wall` will tell you about an unused variable, a missing `return`, or a `printf` format that does not match its argument.

The exact words change from one compiler and version to another; the structure (file, line, complaint) does not.

## Which version of C?

Real projects pin a version with `-std=`. This course uses C17 as its baseline because it is supported everywhere, and mentions C23 features only when they simplify something. When a chapter shows an old habit from the book (like declaring every variable at the top of a function), it says what modern code does instead.

## Practice: the trip from text to program

```exercise
Which of the four stages replaces the line `#include <stdio.h>` with the content of that header? Answer with one word.
--- answer
preprocessing
preprocessor
--- explain
The preprocessor handles every line that starts with # before the compiler proper sees the code.
--- hint
It runs before the compilation itself.
```


```exercise
A program ends with `return 0;` in `main`. What exit status does the shell receive? Answer with the number.
--- answer
0
--- explain
By convention 0 means success; any other value signals an error to scripts and tools.
--- hint
Success has the smallest possible value.
```


## Key takeaways: getting started

- C sits under Linux, Python's interpreter, databases and compilers; that is why it is worth learning.
- Compiling is four steps: preprocessing, compilation, assembly, linking.
- Always compile with warnings (`-Wall -Wextra`) and a language version (`-std=c17`).
- `main` returns an exit status: 0 is success.
- Fix the first error first; read the line before the one reported.

```quiz
In which order does the compiler toolchain work on your file?
- [ ] Linking, compilation, preprocessing, assembly
- [x] Preprocessing, compilation, assembly, linking
- [ ] Compilation, preprocessing, linking, assembly
- [ ] Assembly, preprocessing, compilation, linking
> Text is preprocessed, translated to assembly, assembled into an object file, then linked with library code.
```

```quiz
What does the option `-Wall -Wextra` do?
- [ ] It makes the program faster
- [x] It turns on warnings about code that is legal but probably wrong
- [ ] It stops the compiler after the first stage
- [ ] It chooses the C version
> Warnings do not stop compilation, but each one points at a likely bug.
```

```quiz
A script runs your program and checks whether it worked. What does it read?
- [ ] The text printed by `printf`
- [ ] The name of the file
- [x] The exit status returned by `main`
- [ ] The size of the executable
> 0 means success; any other value means failure. Tools depend on it.
```

```quiz
The compiler reports ten errors. What should you do first?
- [ ] Fix the last one
- [x] Fix the first one and compile again
- [ ] Delete the file and start over
- [ ] Ignore them and run the program
> Later errors are often consequences of the first, so one fix can remove many messages.
```
