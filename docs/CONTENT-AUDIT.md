# Content audit (criterion 6.4)

One section per course. "Verified" means actually run; nothing here was checked in a browser.

## Algorithms

Method: every C block of the 8 chapters was compiled together (`gcc -std=c17 -Wall -Wextra -fsanitize=address,undefined`) and tested: 3,000 random sorts against `qsort`, 2,000 searches (duplicates, empty arrays), list, stack, dynamic array, factorial/Fibonacci equivalence. 0 failures. Numeric claims were recomputed (binary-search steps 10/20/30, `fib(50)` = 40,730,022,147 calls, selection sort instability, `factorial(20)` as the 64-bit limit, `fib_iterative` exact up to n = 93).

Fixed:
- `find_max` precondition (`count >= 1`) now stated.
- `qsort` claim corrected: the C standard promises no complexity.
- Integer limits of `factorial` / `fib_iterative` documented.
- Added `free_list` and a note on the silent `malloc` failure in `push_front`.
- Added the circular-buffer `Queue` code the objective promised ("implement them").
- Exercises added to introduction, linked lists, stacks and queues, sorting (4 of 8 chapters had none). New answers (0, 9, 2, 6) were computed with code.
- FR: "Practice" now precedes the takeaways in arrays and searching (as in EN); takeaway headings unified to "Points clés".

Not changed (scope): no trees, hash tables or graphs; the course description matches what exists.
