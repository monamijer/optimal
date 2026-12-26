# Automating work: shell scripts

> Objectives: write a small script that runs on its own, read and use exit statuses, quote variables so names with spaces survive, test conditions, loop over arguments, and let a linter check what you wrote.

You already type commands one at a time. A **shell script** is the same commands saved in a file, so that you can run them again, run them on many machines and hand them to someone else. For people who defend or assess systems it is the daily tool: everything in the previous chapters becomes repeatable once it is in a script. The one catch is that a script does exactly what it says, including the wrong thing, so this chapter is as much about failing safely as about syntax.

## A script is a file with a first line

```bash
#!/usr/bin/env bash
# Greets the names given as arguments.
set -u
if [ "$#" -eq 0 ]; then
  echo "usage: $0 NAME..." >&2
  exit 2
fi
for name in "$@"; do
  echo "hello, $name"
done
```

The first line, `#!` followed by a program, is the **shebang** (also called hashbang). When you run an executable file that begins with it, the system starts the named interpreter and passes it the script's path; the interpreter itself treats the line as a comment, since `#` starts one. The two bytes of `#!` act as a magic number that tells the kernel's `exec` that the file is a script. If you run the script by naming the interpreter yourself (`bash hello.sh`), the line is never read.

`#!/usr/bin/env bash` asks `env` to find `bash` through your `PATH`. That is convenient when the interpreter lives in different places on different systems, but it is not universal (a few systems only have `/bin/env`) and some people advise against it in packaged software, because it trusts whatever `PATH` the user has. A fixed path such as `#!/bin/bash` has the opposite trade-off. Save the file as `hello.sh` and give it the execute permission you met in chapter 5:

```text
$ ./hello.sh ana
bash: ./hello.sh: Permission denied
$ chmod +x hello.sh
$ ./hello.sh ana "Jean Paul"
hello, ana
hello, Jean Paul
```

## Exit status: how commands answer

Every command ends with an **exit status**, a number from 0 to 255 that it returns to whoever started it. By convention `0` means success and anything else means failure, and the script above uses `exit 2` for "wrong usage". The special parameter `$?` holds the status of the most recent command. Three values come from the shell itself:

- **127**: the command was not found.
- **126**: the command was found but is not executable (the `Permission denied` above).
- **128 + n**: the command was terminated by signal *n*. A process stopped with `kill -TERM` (signal 15, chapter 6) reports 143.

```text
$ nosuchcmd; echo $?
127
$ ./hello.sh; echo $?
usage: ./hello.sh NAME...
2
```

Status drives control flow. In `command1 && command2`, `command2` runs if, and only if, `command1` returned zero; with `||` it runs only when the first one failed. An `if` runs its test commands and takes the `then` branch when their status is zero. The test itself is just a command:

```text
$ false && echo A || echo B
B
$ if grep -q ssh /etc/services; then echo "known"; fi
```

## Variables, arguments and quoting

`name=value` sets a variable, with no spaces around the `=`, and `$name` reads it. Arguments arrive as **positional parameters**: `$0` is the script's name, `$1`, `$2`... are the arguments, `$#` is how many there are, and `"$@"` expands to each argument as a separate word. `${name:-fallback}` gives `fallback` when `name` is unset or empty, which is a cheap way to offer defaults.

**Quoting** is where most script bugs and security holes begin. Double quotes keep the literal value of everything inside them except `$`, backquotes and backslashes, so `"$name"` stays a single word even if it contains spaces. Without quotes the shell splits the value into words and expands wildcards in them. Try it with a file called `two words.txt`:

```text
$ for f in $(ls *.txt); do echo "<$f>"; done
<data.txt>
<two>
<words.txt>
$ for f in *.txt; do echo "<$f>"; done
<data.txt>
<two words.txt>
```

The first loop broke one file into two. The second lets the shell expand the pattern itself and keeps names whole. The rule that follows: quote every variable you expand (`"$var"`, `"$@"`) unless you want splitting, and loop over patterns, never over the output of `ls`.

## Tests, conditions and loops

`[ ... ]` (the `test` command) and `[[ ... ]]` evaluate a condition and return a status. Spaces around every part matter: `[ -f "$file" ]` works, `[[ $x==0 ]]` is always true, because without spaces it is one non-empty string. `help test` lists the operators; the common ones are:

```text
[ -f FILE ]    exists and is a regular file
[ -d FILE ]    exists and is a directory
[ -z STRING ]  the string is empty
[ "$a" = "$b" ]   strings are equal      [ "$n" -eq 3 ]   integers are equal
```

Inside `[[ ]]`, `=` and `==` are the same, and `<` and `>` compare strings by the current locale. Use `-eq`, `-lt` and friends for numbers. Two loops cover most needs. `for name in words...; do ...; done` runs once per word, and without `in` it runs once per positional parameter. `while command; do ...; done` repeats as long as the command succeeds:

```bash
while read -r line; do
  echo "line: $line"
done < /etc/hostname
```

## Failing safely

By default a script keeps going after an error, which is how a failed `cd` turns into a `rm` in the wrong directory. Three settings change that, and the Bash manual describes each in its entry for the `set` builtin:

- `set -u` treats an unset variable as an error when it is expanded, so a typo in a name stops the script instead of expanding to nothing: `bash: line 1: undefined_var: unbound variable`.
- `set -e` makes the shell exit immediately when a pipeline returns a non-zero status. Read its full entry before you rely on it; it has conditions, and it will not replace checking the statuses that matter.
- `set -o pipefail` makes a pipeline's status the last non-zero status of any of its commands, instead of the status of its last command alone.

```text
$ bash -c 'false | true; echo "without pipefail: $?"'
without pipefail: 0
$ bash -c 'set -o pipefail; false | true; echo "with pipefail: $?"'
with pipefail: 1
```

**ShellCheck** catches many of these mistakes before you run anything. It is a static analysis tool that gives warnings and suggestions for bash and sh scripts: run `shellcheck yourscript` in a terminal, in an editor integration or in a build. It is packaged for apt, pacman, emerge, dnf, zypper and Nix, among others. On the pitfalls above it says:

```text
$ shellcheck bad.sh
SC2045 (error): Iterating over ls output is fragile. Use globs.
SC2077 (error): You need spaces around the comparison operator.
```

Treat its output as a reviewer who never gets tired: read each message and fix the cause rather than silencing it.

## Where scripts run from: `PATH`

You typed `./hello.sh` with a path. A bare `hello.sh` is searched for in the directories of your `PATH` variable, a colon-separated list. See yours with `echo "$PATH" | tr ':' '\n'`, and ask where a command lives with `command -v NAME`. The current directory is usually not in the list, so a script in it must be called with `./`. That is good for security: it stops a hostile file named like a common command from running by accident in a directory you are visiting. To run your own scripts by name, put them in a directory such as `~/bin` and add it to `PATH`.

## Practice: your first script

```text
$ mkdir -p ~/lab && cd ~/lab
$ nano hello.sh                     # paste the script from the top of this chapter
$ ./hello.sh ana                    # fails: no execute permission yet
$ echo $?                           # 126
$ chmod +x hello.sh
$ ./hello.sh ana "Jean Paul"        # two lines, the name with a space intact
$ ./hello.sh; echo $?               # usage message and 2
$ shellcheck hello.sh               # no output means no findings
$ echo "$PATH" | tr ':' '\n' | grep -c '^\.$'    # 0 if "." is not in your PATH
```

Then break it on purpose: remove the quotes around `$name` and around `"$@"`, run it with `"Jean Paul"`, and watch the difference. Run `shellcheck` again and read what it says.

## In the field: a script that audits you

Chapter 10 ended with a review of listening ports. Turn it into a script so you can run it every week and compare. Save this as `~/lab/audit.sh`:

```bash
#!/usr/bin/env bash
# Appends the number of sockets open to every IPv4 address to the machine card.
set -u
card="${1:-$HOME/lab/machine-card.txt}"
exposed=$(ss -tuln | grep -c '0\.0\.0\.0:')
echo "listening on all IPv4 addresses: $exposed" >> "$card"
if [ "$exposed" -gt 0 ]; then
  echo "warning: $exposed socket(s) listen on 0.0.0.0" >&2
  exit 1
fi
```

Make it executable, run it, and check `echo $?` and the last line of the card. Start a throw-away listener in another terminal (`python3 -m http.server 8000 --bind 0.0.0.0`), run the script again, and watch the count rise by one. Notice what the script does well: it quotes every expansion, reads its default from `${1:-...}`, sends its warning to standard error, and reports through its exit status, so another script or a scheduler can act on it. Run `shellcheck` on it before you trust it. Run it only on your own machine or virtual machine.

## Key takeaways: shell scripts

- A script is an executable file whose first line, the shebang, names its interpreter; run through `bash file` the line is ignored.
- An exit status is 0 for success; 126 means found but not executable, 127 not found, 128+n killed by signal n. `$?` holds the last one.
- `&&` and `||` branch on exit status, and so does `if`.
- Quote expansions (`"$var"`, `"$@"`), loop over globs rather than `ls` output, and give `[ ]` its spaces.
- `set -u`, `set -o pipefail` and a careful reading of `set -e` make scripts fail loudly instead of continuing.
- ShellCheck reads your script like a reviewer; run it every time.
- `PATH` lists where bare command names are searched; the current directory is usually not in it.

```quiz
A command reports exit status 127. What does that mean?
- [ ] It was killed by a signal
- [x] The shell did not find the command
- [ ] It was found but is not executable
> 127 is the status for a command that was not found, 126 for one found but not executable, and 128+n for a command terminated by signal n.
```

```quiz
A file called `two words.txt` is split into `two` and `words.txt` by `for f in $(ls *.txt)`. Which change fixes the problem?
- [ ] Add `set -e` at the top of the script
- [x] Loop over the pattern itself: `for f in *.txt`, and quote `"$f"` when you use it
- [ ] Use `[[ ]]` instead of `[ ]`
> Unquoted command substitution is split into words, which breaks names that contain spaces. Letting the shell expand the pattern keeps each file name as one word.
```

```quiz
In `build && deploy`, when does `deploy` run?
- [ ] Always, after `build` finishes
- [ ] Only when `build` fails
- [x] Only when `build` returns exit status zero
> With `&&` the second command is executed if, and only if, the first returns zero. With `||` it runs only when the first one failed.
```

```quiz
`./hello.sh` prints `Permission denied` and `echo $?` shows 126. What is missing?
- [ ] A shebang line
- [x] The execute permission, for example `chmod +x hello.sh`
- [ ] The directory in your `PATH`
> 126 means the command was found but is not executable. Without the permission, running `bash hello.sh` would work, because then the file is only data for bash.
```

```flashcard
What do exit statuses 0, 126, 127 and 143 mean?
---
0 is success. 126 means the command was found but is not executable, 127 that it was not found. 143 is 128+15, a command ended by signal 15 (TERM).
```

```flashcard
What do `set -u` and `set -o pipefail` change?
---
`set -u` makes expanding an unset variable an error instead of silently using an empty string. `set -o pipefail` makes a pipeline's status the last non-zero status of any of its commands, not just of the last one.
```

```explain
In your own words: why are quoting and checking exit statuses the heart of a safe shell script?
---
The shell splits unquoted values into words and expands wildcards in them, so an unquoted variable can become several arguments or none, and a name with a space becomes two names. A script also keeps going after errors by default, so an unchecked failure can lead to a harmful command running in the wrong place. Quoting every expansion and acting on exit statuses (with set -u, pipefail and explicit if tests) makes a script do what it says on the data it actually gets, and makes it stop loudly when something is wrong.
```

```resources
- title: Bash Reference Manual
  url: https://www.gnu.org/software/bash/manual/bash.html
  source: other
  kind: reference
  why: The authoritative text on exit status, conditional and looping constructs, quoting, parameter expansion and the set builtin. Use the table of contents; the sections named in this chapter are short.
  checked: 2026-12-16
- title: ShellCheck, a static analysis tool for shell scripts
  url: https://chromium.googlesource.com/chromiumos/third_party/shellcheck/+/HEAD/README.md
  source: other
  kind: tutorial
  why: What ShellCheck checks, how to run it in a terminal, an editor or CI, the list of package managers that ship it and a gallery of common mistakes. This is the ChromiumOS mirror of the project's README.
  checked: 2026-12-16
- title: Debian Reference
  url: https://www.debian.org/doc/manuals/debian-reference/index.en.html
  source: other
  kind: reference
  why: Chapter 12 covers programming on Debian, including shell scripts; useful on any distribution for the shell-specific parts.
  checked: 2026-12-16
- title: Shebang (Unix)
  url: https://en.wikipedia.org/wiki/Shebang_(Unix)
  source: wikipedia
  kind: detour
  why: How Dennis Ritchie added the `#!` mechanism to Version 8 Unix in January 1980, why it was never given a proper name, and why interpreter paths cause portability trouble.
  checked: 2026-12-16
```
