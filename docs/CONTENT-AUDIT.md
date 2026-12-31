# Course content audit

This audit records what was checked in the course material and what still has limits. **Run** means the code, query or calculation was executed. **Reviewed** means it was checked against expected behaviour or documentation but could not be run in the available environment.

This is a content review, not a browser or accessibility audit.

## Algorithms

**Checked:** C examples across all eight chapters were compiled with warnings and sanitizers. Sorting, searching, data structures and numeric examples were tested against reference results.

**Improved:** clarified input preconditions and integer limits, corrected the claim about `qsort` complexity, added missing memory cleanup notes and a circular-buffer queue implementation, and filled gaps in chapter exercises.

**Scope:** trees, hash tables and graphs are not included; the course description reflects that scope.

## Databases and SQL

**Checked:** chapter SQL examples were run against PostgreSQL 16 and SQLite where supported. Exercise solutions and check queries were run in SQLite. Transaction behaviour was reproduced with concurrent PostgreSQL sessions. English and French content was compared for parity.

**Improved:** fixed an ambiguous sort order, corrected a normalisation example, clarified index behaviour on a tiny dataset, documented SQLite's foreign-key setting, and corrected the explanation of `lag()`.

**Limit:** SQLite and PostgreSQL differ in typing and behaviour. PostgreSQL-only examples are labelled.

## Computer networking

**Checked:** subnet calculations, address ranges, routing exercises and quiz answers were verified with Python's `ipaddress` module. English and French code and exercise content were compared.

**Reviewed, not run:** most network commands and DNS/TLS descriptions. The environment did not provide the required tools or unrestricted network access.

**Improved:** added the HTTPS/TLS and HTTP/3/QUIC distinctions, clarified address and ping behaviour, corrected the /31 and /32 subnet caveat, and added missing exercises.

**Limit:** one documentation-only address range is used in an example; it is not a routable public address.

## Computer security

**Checked:** available OpenSSL, firewall, shell, SQL and log-analysis examples were run. Several command behaviours were reproduced, and English/French content was compared.

**Reviewed, not run:** SSH server configuration, Fail2ban, LUKS and mount operations that required missing tools or privileges.

**Improved:** corrected disk-imaging guidance, log-field parsing, SSH keepalive behaviour and firewall port consistency. Updated references to OWASP and NIST, and clarified cryptographic and privacy claims.

**Safety:** destructive disk and security exercises must be performed only in a controlled environment on systems the learner owns or is authorised to test.

## Limits and maintenance

- A successful command-line check does not prove that a chapter is clear or correct on every system.
- Tool versions and operating-system behaviour can change. Recheck commands against current primary documentation when updating a chapter.
- Browser rendering of course pages was not part of this audit.
- Keep this file aligned with actual checks. Do not describe a command as tested if it was only read about.

For the product-level status and remaining work, see [ACCEPTANCE-STATUS.md](ACCEPTANCE-STATUS.md).
