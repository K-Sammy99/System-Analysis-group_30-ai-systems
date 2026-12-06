"""Check that every SQL statement the API ran during the test suite is valid on PostgreSQL.

1. Run the API tests while recording statements:
       G30_RECORD_SQL=/tmp/api.sql python -m unittest discover -s tests
2. Against a database migrated with database/migrate.sh --seed:
       python tests/check_postgres_sql.py /tmp/api.sql postgresql://user@host:5432/group30

Each distinct statement is PREPAREd (parsed, name-resolved and type-checked by PostgreSQL) inside a
transaction that is rolled back, so nothing is changed.
"""
from __future__ import annotations

import re
import subprocess
import sys


def main(path: str, url: str) -> int:
    stmts = sorted({line.strip() for line in open(path, encoding="utf-8") if line.strip()})
    script = ["BEGIN;"]
    for i, s in enumerate(stmts):
        n = 0

        def num(_):
            nonlocal n
            n += 1
            return f"${n}"

        script.append(f"PREPARE g30_{i} AS {re.sub(r'%s', num, s)};")
    script.append("ROLLBACK;")
    r = subprocess.run(["psql", url, "-X", "-q", "-v", "ON_ERROR_STOP=1"], input="\n".join(script), capture_output=True, text=True)
    if r.returncode:
        print(r.stderr)
        return 1
    print(f"{len(stmts)} distinct API statements are valid PostgreSQL")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1], sys.argv[2]))
