# The Unix interface

> Objectives: talk to the operating system directly with system calls, see what the standard library does underneath, and understand how `malloc` works.

## Where your program ends and the kernel begins

Your program cannot touch a disk, a screen or the network by itself. It *asks the kernel*, through a short list of functions called **system calls**: `open`, `read`, `write`, `close`, and a few hundred more. The standard library you used in the last chapter (`fopen`, `printf`, `fgets`) is a comfortable layer built on top of them.

Why learn the layer underneath?

- You see what really happens. When you call `printf`, a system call `write` eventually sends the bytes. Knowing this explains buffering, partial writes and slow programs.
- It is how every Unix tool is written: `cat`, `cp`, `ls`, shells, web servers and database engines.
- It makes the Linux system a *readable* object: `strace` lets you watch the system calls of any program.

These functions are part of **POSIX**, the Unix standard: they work on Linux and macOS, and on Windows through WSL. Under `-std=c17` some declarations are hidden unless you ask for them; put `#define _POSIX_C_SOURCE 200809L` before your includes (or compile with `-std=gnu17`).

## File descriptors

Unix has a simple idea: nearly everything is a file, and an open file is a small integer called a **file descriptor**. The first three are always ready: **0** is stdin, **1** is stdout and **2** is stderr. A file on disk, a terminal, a pipe between programs and a network connection are all used with the same four calls. That is why `cat file | grep x > out` works: the shell opens the file and arranges for descriptors 0 and 1 to point to the right places before it starts your program.

## Reading and writing: read, write, open, close

```c
#include <fcntl.h>
#include <stdio.h>
#include <unistd.h>

/* mycat [FILE...]: copy files (or stdin) to stdout using system calls directly */
static int copy_fd(int in, int out)
{
    char buf[4096];
    ssize_t n;
    while ((n = read(in, buf, sizeof buf)) > 0)        /* read returns how many bytes it got; 0 means end of file */
        if (write(out, buf, (size_t)n) != n)           /* write may write less than asked: here we treat it as an error */
            return -1;
    return n < 0 ? -1 : 0;
}

int main(int argc, char *argv[])
{
    int status = 0;
    if (argc == 1)
        return copy_fd(0, 1) == 0 ? 0 : 1;             /* descriptor 0 is stdin, 1 is stdout */

    for (int i = 1; i < argc; i++) {
        int fd = open(argv[i], O_RDONLY);
        if (fd < 0) {
            perror(argv[i]);
            status = 1;
            continue;
        }
        if (copy_fd(fd, 1) != 0) {
            perror("copy");
            status = 1;
        }
        close(fd);
    }
    return status;
}
```

Details that matter:

- `read(fd, buf, size)` returns the number of bytes actually read: it may be fewer than you asked for, and **0 means end of file**. A negative value is an error (look at `errno`, or call `perror`).
- `write` may also write fewer bytes than asked, for example on a full disk or a slow network connection. A careful program loops until everything is written; this small one treats a short write as an error.
- Reading in blocks of 4096 bytes is much cheaper than one byte at a time, because each system call has a fixed cost. This is exactly what the buffer of `FILE *` does for you: `getchar` does not make a system call per character.

## Watching it happen with strace

`strace` runs a program and prints every system call it makes. On a typical Linux machine, running `strace ./mycat a.txt` shows, among the lines for loading the program:

```text
openat(AT_FDCWD, "a.txt", O_RDONLY)     = 3
read(3, "hello\nworld\n", 4096)         = 12
write(1, "hello\nworld\n", 12)          = 12
read(3, "", 4096)                       = 0
close(3)                                = 0
```

The file got descriptor 3 (0, 1 and 2 were taken), `read` returned 12 bytes, `write` sent them to descriptor 1, and the next `read` returned 0: end of file. Your program, seen by the kernel. Try it on `./minibase` and see when it really writes to the disk.

## Creating and copying files: creat, open flags, unlink

```c
#include <fcntl.h>
#include <stdio.h>
#include <unistd.h>

/* mycp SRC DST */
int main(int argc, char *argv[])
{
    if (argc != 3) {
        fprintf(stderr, "usage: %s SRC DST\n", argv[0]);
        return 2;
    }
    int in = open(argv[1], O_RDONLY);
    if (in < 0) { perror(argv[1]); return 1; }

    int out = open(argv[2], O_WRONLY | O_CREAT | O_TRUNC, 0644);   /* 0644 = rw-r--r-- (octal, chapter 2) */
    if (out < 0) { perror(argv[2]); close(in); return 1; }

    char buf[4096];
    ssize_t n;
    while ((n = read(in, buf, sizeof buf)) > 0)
        if (write(out, buf, (size_t)n) != n) { perror("write"); n = -1; break; }

    close(in);
    if (close(out) < 0)
        n = -1;
    return n < 0 ? 1 : 0;
}
```

`open` takes flags combined with `|` (the bit operators of chapter 2): `O_RDONLY`, `O_WRONLY`, `O_CREAT` (create if missing), `O_TRUNC` (empty it), `O_APPEND`. The third argument, used with `O_CREAT`, is the permission mode of the new file: `0644` is `rw-r--r--`, the octal that you decoded in chapter 2. `unlink(path)` deletes a name, which is what the `rm` command does. Note the checks: `close` can report a write error that only appears at the end, so a careful program tests it too.

## Random access: lseek

A file has a current position, moved by each read and write. `lseek` moves it directly, so you can reach the end of a very large file without reading what comes before:

```c
#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

/* mytail N FILE: print the last N bytes of a file, jumping straight to them with lseek */
int main(int argc, char *argv[])
{
    if (argc != 3) { fprintf(stderr, "usage: %s N FILE\n", argv[0]); return 2; }
    long n = strtol(argv[1], NULL, 10);
    int fd = open(argv[2], O_RDONLY);
    if (fd < 0) { perror(argv[2]); return 1; }

    off_t size = lseek(fd, 0, SEEK_END);              /* the position of the end is the size */
    off_t start = size > n ? size - n : 0;
    lseek(fd, start, SEEK_SET);                       /* no need to read what comes before */

    char buf[4096];
    ssize_t got;
    while ((got = read(fd, buf, sizeof buf)) > 0)
        if (write(1, buf, (size_t)got) != got) return 1;
    close(fd);
    return 0;
}
```

This is how a database finds record number 1,000,000: it multiplies the record size by the number, calls `lseek`, and reads. It is the same idea as [direct access in an array](/courses/algorithms#direct-access-in-o1), applied to a file.

## Listing a directory

A directory is a file whose content is a list of names. The functions `opendir`, `readdir` and `closedir` walk through it, and `stat` gives the size and other properties of an entry:

```c
#include <dirent.h>
#include <stdio.h>
#include <sys/stat.h>

/* myls [DIR]: list the entries of a directory with their sizes */
int main(int argc, char *argv[])
{
    const char *dir = argc > 1 ? argv[1] : ".";
    DIR *d = opendir(dir);
    if (d == NULL) { perror(dir); return 1; }

    struct dirent *e;
    while ((e = readdir(d)) != NULL) {
        char path[1024];
        struct stat st;
        snprintf(path, sizeof path, "%s/%s", dir, e->d_name);   /* snprintf never writes past the buffer */
        if (stat(path, &st) == 0)
            printf("%10lld  %s\n", (long long)st.st_size, e->d_name);
    }
    closedir(d);
    return 0;
}
```

To list a whole tree, call the function again for each sub-directory: directories contain directories, a shape that [recursion](/courses/algorithms#a-function-that-calls-itself) fits naturally. The `find` and `du` commands do exactly that.

## An advanced example: how malloc works

You have used `malloc` and `free` since chapter 6. They are not magic: a library manages a large region of memory that it obtained from the kernel (with calls such as `brk` or `mmap`) and cuts it into blocks. A *free list* remembers which blocks are available. Here is a small allocator that works inside a fixed array, with the same ingredients as a real one:

```c
#include <stddef.h>
#include <stdio.h>
#include <string.h>

/* A tiny allocator: a first-fit free list inside a fixed arena. */
#define ARENA_SIZE 4096

union header {                       /* the union forces the header to be aligned for any type */
    struct {
        size_t size;                 /* size of the usable block that follows */
        int    free;
    } s;
    max_align_t align;
};
typedef union header Header;

static unsigned char arena[ARENA_SIZE];
static int ready;

static Header *next_block(Header *h)
{
    unsigned char *p = (unsigned char *)(h + 1) + h->s.size;
    return p < arena + ARENA_SIZE ? (Header *)p : NULL;
}

void *my_alloc(size_t n)
{
    if (!ready) {                    /* the whole arena starts as one big free block */
        Header *first = (Header *)arena;
        first->s.size = ARENA_SIZE - sizeof(Header);
        first->s.free = 1;
        ready = 1;
    }
    n = (n + sizeof(Header) - 1) / sizeof(Header) * sizeof(Header);   /* round up to the alignment */

    for (Header *h = (Header *)arena; h != NULL; h = next_block(h)) {
        if (!h->s.free || h->s.size < n)
            continue;
        if (h->s.size >= n + 2 * sizeof(Header)) {                    /* big enough to split */
            Header *rest = (Header *)((unsigned char *)(h + 1) + n);
            rest->s.size = h->s.size - n - sizeof(Header);
            rest->s.free = 1;
            h->s.size = n;
        }
        h->s.free = 0;
        return h + 1;
    }
    return NULL;                     /* no block is large enough */
}

void my_free(void *p)
{
    if (p == NULL)
        return;
    Header *h = (Header *)p - 1;
    h->s.free = 1;
    for (Header *a = (Header *)arena; a != NULL; a = next_block(a)) {   /* merge neighbouring free blocks */
        Header *b = next_block(a);
        while (a->s.free && b != NULL && b->s.free) {
            a->s.size += sizeof(Header) + b->s.size;
            b = next_block(a);
        }
    }
}

int main(void)
{
    char *a = my_alloc(100), *b = my_alloc(200), *c = my_alloc(50);
    strcpy(a, "first");
    strcpy(b, "second");
    printf("%s %s %d\n", a, b, c != NULL);

    my_free(b);                      /* a hole in the middle... */
    char *d = my_alloc(150);         /* ...is reused */
    printf("%d\n", d == b);

    my_free(a); my_free(c); my_free(d);
    char *big = my_alloc(ARENA_SIZE - 2 * sizeof(Header));   /* after merging, a big block fits again */
    printf("%d\n", big != NULL);
    return 0;
}
```

Read it slowly, because it contains much of what you learned:

- Each block starts with a **header** holding its size and whether it is free: a structure (chapter 6). The union with `max_align_t` guarantees that the memory handed to the user is aligned for any type.
- `my_alloc` walks the blocks until it finds a free one that is large enough (*first fit*), and **splits** it when it is bigger than needed.
- `my_free` marks the block free and **merges** neighbouring free blocks, so memory does not shatter into unusable crumbs.
- Pointer arithmetic (`h + 1`, `(Header *)p - 1`) moves between a header and its data, as in chapter 5.

The cost is O(n) in the number of blocks, like a walk down a [linked list](/courses/algorithms#the-principle). Real allocators use several lists by size and other tricks to be much faster, but the principle is this. It also explains the bugs of chapter 6: writing past the end of a block destroys the header of the next one, and `free` on a wrong pointer reads a header that does not exist.

## MiniBase, step 8: saving without losing data

If the machine stops while `store_save` is writing, the file on disk is half-written and the old data is gone. Real databases avoid this: write to a temporary file, force it to the disk, then **rename** it over the old one. `rename` is atomic: anyone reading sees either the old file or the new one, never a mixture. Replace `store_save` of step 7:

```c
/* Save without ever leaving a half-written file: write a temporary file, force it to disk, then rename it over the old one. */
int store_save(const char *path)
{
    char tmp[512];
    snprintf(tmp, sizeof tmp, "%s.tmp", path);

    FILE *f = fopen(tmp, "w");
    if (f == NULL)
        return -1;
    store_each(write_entry, f);
    if (fflush(f) != 0 || fsync(fileno(f)) != 0) {     /* push the data from the buffer, then from the OS cache, to the disk */
        fclose(f);
        remove(tmp);
        return -1;
    }
    if (fclose(f) != 0 || rename(tmp, path) != 0) {    /* rename is atomic: readers see the old file or the new one */
        remove(tmp);
        return -1;
    }
    return 0;
}
```

`fflush` pushes the data from your buffer to the kernel; `fsync` asks the kernel to push it from its cache to the disk. Put `#define _POSIX_C_SOURCE 200809L` before the includes of the file so that `fileno` and `fsync` are declared, and include `<unistd.h>`. This small pattern is used by editors, package managers and databases.

## Practice: system calls

```exercise
Which file descriptor number is stdout? Answer with the number.
--- answer
1
--- explain
0 is stdin, 1 is stdout and 2 is stderr; they are open when the program starts.
--- hint
Stdin is 0.
```

```exercise
read returns 0. What does it mean? Answer with three words.
--- answer
end of file
--- explain
A return value of 0 means there is nothing more to read: the end of the file was reached. A negative value would be an error.
--- hint
It is not an error.
```

```exercise
A process opens its first file and the call succeeds. What file descriptor number does it most likely get? Answer with the number.
--- answer
3
--- explain
0, 1 and 2 are already used by stdin, stdout and stderr, so the lowest free number is 3.
--- hint
The kernel hands out the lowest free number.
```

## Key takeaways: the Unix interface

- System calls are the only way a program reaches files, devices and the network; the standard library is a layer on top.
- An open file is a small integer, and almost everything (files, pipes, terminals, sockets) is used through `read` and `write`.
- `read` returns the count, with 0 meaning end of file; `write` can be short; always check the results.
- Block reads are cheap, one-byte reads are not; this is why the standard library buffers.
- `lseek` gives direct access to any position in a file.
- `strace` shows the system calls of any program; `malloc` is a free list over memory obtained from the kernel; write-then-rename saves data safely.

```quiz
What does `read` return at the end of a file?
- [ ] -1
- [x] 0
- [ ] The size of the file
- [ ] EOF
> Zero bytes read means there is nothing more; a negative value is an error.
```

```quiz
Why is reading a file one byte at a time with `read` slow?
- [ ] read cannot read one byte
- [x] Each system call has a fixed cost, so many small calls waste time
- [ ] The kernel refuses small reads
- [ ] One byte is not stored in memory
> Reading in blocks, or through a buffered FILE, makes far fewer system calls.
```

```quiz
What does `lseek(fd, 0, SEEK_END)` return?
- [ ] 0
- [x] The position of the end of the file, which is its size in bytes
- [ ] The number of lines
- [ ] A new file descriptor
> It moves to the end and returns the resulting position.
```

```quiz
Why save by writing a temporary file and then calling `rename`?
- [ ] rename is faster than write
- [x] rename is atomic, so a crash leaves either the complete old file or the complete new one
- [ ] The temporary file is encrypted
- [ ] It avoids using fsync
> A half-written file is never visible under the real name.
```

```quiz
In a first-fit allocator, what does the allocator do with a free block much larger than the request?
- [ ] It refuses the request
- [x] It splits it: one part is used, the rest stays free
- [ ] It gives all of it to the caller
- [ ] It deletes it
> Splitting keeps the unused rest available for later requests.
```
