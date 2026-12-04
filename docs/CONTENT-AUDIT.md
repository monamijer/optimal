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


## Databases and SQL

Method: a real PostgreSQL 16 instance and SQLite (sql.js, the engine used by the in-page editor) were used.
- All `sql` blocks of the 9 chapters were run in order on the sample database in PostgreSQL; result tables in the text were compared with the actual output.
- Every exercise solution (with its `check` query) was run in SQLite; the read-only ones were also run in PostgreSQL with the same rows.
- Blocks not marked `postgresql-only` were run in SQLite.
- Concurrency claims were reproduced with two sessions: non-repeatable read at READ COMMITTED, snapshot stability at REPEATABLE READ, `deadlock detected`, `FOR UPDATE` blocking an update.
- EN/FR parity checked by script (SQL, exercises, quiz answer positions, headings): identical.

Fixed:
- `GROUP BY status` example had a tie on `orders_count`, so the displayed order was not guaranteed (PostgreSQL returned `cancelled` before `shipped`): added `status` to `ORDER BY`.
- Normalization: the "delete anomaly" example was wrong (the Notebook price also lives in order 1); it now uses the Backpack. The claim that normalization gives "exactly" the sample database was softened (the sample has no e-mail column).
- Indexes: on the 7-row sample, PostgreSQL still prints `Seq Scan` even with the index; the text now says so.
- Modifying data: SQLite (and the site's editor) does not enforce foreign keys by default, so the "fails: foreign key" examples only fail in PostgreSQL; a note was added.
- Window functions: `lag()` gives the previous date, not the delay; wording fixed.

Not changed: types are loosely enforced by SQLite (affinity), unlike PostgreSQL; the chapters already tag PostgreSQL-only statements.

## Computer networking

Method: no live network or networking tools were available in the workspace (`ping`, `dig`, `traceroute`, `ip`, `ss` absent, outbound traffic filtered), so only calculations could be run; tool output, DNS and TLS descriptions were reviewed against standard behavior, not executed.
- Run (Python `ipaddress`): every subnet table (/24 split into four /26, network/broadcast/usable hosts), the binary expansion of `192.168.10.77`, private ranges (172.16.0.0/12 ends at 172.31.255.255; 172.32.0.1 is public), link-local 169.254.0.0/16, longest-prefix match for the routing exercises and quizzes, and the three subnet exercises (172.16.5.128, 30, 10.4.3.255). All correct.
- `curl` to a closed local port fails with a connection error, as the chapter describes for "refused"; the "timed out" case could not be reproduced here.
- EN/FR parity checked by script (code blocks, exercises, answers, quiz answer positions): identical.

Fixed:
- The usable-hosts formula 2^(32−n) − 2 does not hold for `/31` (2) and `/32` (1): caveat added.
- The web-request walkthrough omitted TLS for HTTPS.
- HTTP/3 runs over QUIC (UDP); the chapter said HTTP is over TCP: note added.
- UDP "streaming" replaced by "live video" (most streaming uses TCP-based HTTP).
- Browsers no longer all show a padlock: wording generalized.
- `ping -c` is Linux/macOS; the Windows option is noted.
- Four chapters had no exercise: added a transfer-time calculation (introduction, answer 4), a frame-size calculation (models, 1058), a firewall rule-order case (security, deny) and a TTL/hops case (troubleshooting, 6), all computed or derived by hand from the chapter's own rules.

Not changed: the 203.0.113.0/24 documentation range is used as a "public" address in the routing example (acceptable for teaching; not routable in reality).
