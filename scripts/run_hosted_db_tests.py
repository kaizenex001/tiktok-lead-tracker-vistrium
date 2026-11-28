"""Run the committed pgTAP transaction against DATABASE_URL without printing secrets."""

from __future__ import annotations

import os
from pathlib import Path

import psycopg


def main() -> int:
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        raise SystemExit("DATABASE_URL is not set")

    sql = Path("supabase/tests/001_phase_01_foundation.sql").read_text(
        encoding="utf-8"
    )
    results: list[str] = []

    with psycopg.connect(database_url, autocommit=True) as connection:
        with connection.cursor() as cursor:
            cursor.execute(sql, prepare=False)
            while True:
                if cursor.description:
                    results.extend(str(row[0]) for row in cursor.fetchall())
                if not cursor.nextset():
                    break

    print("\n".join(results))
    failures = [result for result in results if result.startswith("not ok")]
    print(f"TAP_FAILED={len(failures)}")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
