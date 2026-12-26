# Working with files and text

> Objectives: create, copy, move and remove files safely, read text files in several ways, and chain small programs with redirection and pipes.

## Making and changing files

A few commands cover most daily work:

| Command | What it does |
|---|---|
| `mkdir -p a/b` | create a directory, and its parents if they are missing |
| `touch f` | create an empty file, or update the modification time of an existing one |
| `cp src dst` | copy a file (`cp -r` copies a directory and what is inside it) |
| `mv src dst` | move or rename a file or directory |
| `rm f` | remove a file (`rm -r` removes a directory and everything under it) |

**There is no trash can behind `rm`.** A removed file is gone. Before a destructive command, run `ls` with the same pattern to see what would be affected, and practise in a scratch directory. The lab at the end of this chapter stays inside `~/lab`.

## Wildcards belong to the shell

Before a command runs, the shell expands patterns called **globs**: `*` matches any run of characters, `?` matches exactly one, and `[abc]` matches one of the listed characters. So `ls a?.txt` lists `a1.txt` and `a2.txt`, but not `b1.txt`. The program never sees the star: it receives the already expanded list of names. Quote a pattern (`'*.txt'`) when you want the program, not the shell, to interpret it.

## Reading text

- `cat file` prints a whole file; with several names it joins them.
- `less file` shows a file one screen at a time: Space moves forward, `b` back, `/word` searches, `q` quits.
- `head -n 2 file` and `tail -n 2 file` show the first or last lines.
- `wc -l file` counts lines (`-w` words, `-c` bytes).
- `grep word file` prints the lines that contain a pattern (`-c` counts them, `-i` ignores case, `-n` shows line numbers).
- `sort file` orders lines, and `uniq` collapses *adjacent* repeated lines, which is why it is usually used after `sort`.

## Streams, redirection and pipes

Every program starts with three open streams: **standard input** (number 0), **standard output** (1) and **standard error** (2). By default input comes from the keyboard and both outputs go to the terminal. The shell can rewire them:

```text
command > file      write standard output to a file (replacing its content)
command >> file     append standard output to a file
command < file      read standard input from a file
command 2> file     write standard error to a file
a | b               feed a's standard output to b's standard input
```

The `>` operator **truncates** an existing file before writing. A common mistake is to write `sort data.txt > data.txt`: the shell empties the file before `sort` reads it, and the data is lost.

The pipe is what makes small tools powerful. Programs that read text from standard input, transform it and write the result are called **filters**; `sort`, `grep`, `head` and `wc` are examples. Pipes were proposed by Douglas McIlroy and installed in Unix in 1972. They are the practical form of a design idea: write programs that do one thing well and that work together through plain text.

## Practice: a small lab

Do this in a scratch directory.

```text
$ mkdir -p ~/lab && cd ~/lab
$ printf 'banana\napple\ncherry\napple\n' > fruits.txt
$ sort fruits.txt | uniq -c
      2 apple
      1 banana
      1 cherry
$ grep -c apple fruits.txt
2
$ wc -l fruits.txt
4 fruits.txt
$ ls /nonexistent 2> errors.txt
$ cat errors.txt
ls: cannot access '/nonexistent': No such file or directory
$ echo cherry >> fruits.txt
$ wc -l < fruits.txt
5
```

The exact wording of an error message can differ between versions and languages. Notice the last two lines: `wc -l fruits.txt` prints the file name, while `wc -l < fruits.txt` does not, because `wc` reads standard input and has no name to print.

Then try on your own: how would you list the three most frequent lines of a file? (Hint: `sort | uniq -c | sort -n | tail -n 3`.)

## In the field: logs are text, pipes are your microscope

Most evidence on a system is text: logs, configuration, command output. The filters you just learned are the everyday tools for reading it. Here is a small exercise on a **made-up** log; the addresses come from the ranges reserved for documentation, so they belong to nobody.

```text
$ printf '%s\n' \
'Dec 14 10:01 sshd: Failed password for admin from 203.0.113.7' \
'Dec 14 10:02 sshd: Failed password for root from 203.0.113.7' \
'Dec 14 10:02 sshd: Failed password for root from 198.51.100.4' \
'Dec 14 10:03 sshd: Accepted password for ana from 192.0.2.10' \
'Dec 14 10:04 sshd: Failed password for admin from 203.0.113.7' > auth.log
$ grep -c "Failed password" auth.log
4
$ grep "Failed password" auth.log | cut -d' ' -f10 | sort | uniq -c | sort -rn
      3 203.0.113.7
      1 198.51.100.4
```

Read the pipeline from left to right: keep the failures, cut out the tenth space-separated field (the address), sort, count the repeats, then put the biggest count first. You have just ranked the sources of failed logins, which is a real analysis step, done with five small programs. A real log has other formats, so always look at a few lines before choosing the field.

## Key takeaways: files and text

- `cp`, `mv` and `rm` have no undo; check with `ls` first and practise in a scratch directory.
- The shell expands globs (`*`, `?`, `[...]`) before the program starts.
- Every program has standard input, output and error (0, 1, 2); `>`, `>>`, `<`, `2>` and `|` rewire them.
- `>` empties an existing file first, so never redirect a command's output into its own input file.
- Filters such as `sort`, `uniq`, `grep`, `head` and `wc` combine through pipes into larger jobs.
- Analysing a log is the same skill: filter the lines, cut a field, sort, count.

```quiz
What does `ls a?.txt` list when the directory contains a1.txt, a2.txt, ab12.txt and b1.txt?
- [ ] All four files
- [x] a1.txt and a2.txt
- [ ] Only ab12.txt
> `?` matches exactly one character, so `a?.txt` matches a1.txt and a2.txt, but not ab12.txt (two characters) or b1.txt (starts with b).
```

```quiz
Why is `sort data.txt > data.txt` a mistake?
- [ ] `sort` cannot read a file twice
- [x] The shell empties data.txt before sort reads it, so the data is lost
- [ ] `>` appends, so the file would contain its content twice
> `>` truncates the target when the shell sets up the redirection, before the program runs. Use a different output file, then rename it.
```

```quiz
What does `command 2> errors.txt` do?
- [ ] Redirects standard output to errors.txt
- [x] Redirects standard error to errors.txt
- [ ] Runs the command twice
> The number before `>` selects the stream: 1 is standard output (the default) and 2 is standard error.
```

```quiz
Why is `uniq` normally used after `sort`?
- [x] Because it only collapses identical lines that are next to each other
- [ ] Because it needs a sorted file to open it
- [ ] Because sort removes the spaces uniq cannot read
> `uniq` compares each line with the previous one. Sorting puts identical lines side by side, so they get counted or merged.
```

```flashcard
What is the difference between `>` and `>>`?
---
`>` replaces the content of the file; `>>` appends to the end of the file.
```

```flashcard
What is a filter, and name three of them.
---
A program that reads text on standard input, transforms it and writes it to standard output, so it can sit in a pipe. For example `sort`, `grep`, `head` and `wc`.
```

```explain
In your own words: what does the pipe `|` do, and why does it make small programs more useful than one large program?
---
The pipe connects the standard output of one program to the standard input of the next, so the data flows from one to the other without a temporary file. It lets you assemble a new tool from small programs that each do one thing well, such as sort, count and filter, instead of needing one big program that does every job.
```

```resources
- title: GNU Coreutils manual
  url: https://www.gnu.org/software/coreutils/manual/coreutils.html
  source: other
  kind: reference
  why: The official manual for cp, mv, sort, uniq, wc, head and the other basic tools; its chapter on common options explains --help, --version and the lone -- that ends options.
  checked: 2026-12-14
- title: The Linux Command Line, by William Shotts
  url: https://www.linuxcommand.org/tlcl.php
  source: book
  kind: tutorial
  why: Its chapters on manipulating files and on redirection give many more exercises on exactly this material.
  checked: 2026-12-14
- title: Unix philosophy
  url: https://en.wikipedia.org/wiki/Unix_philosophy
  source: wikipedia
  kind: detour
  why: Where "do one thing well" and "work together through text streams" come from, with the quote from Pike and Kernighan about relationships among programs.
  checked: 2026-12-14
```
