"""Build, back up, restore, and validate the development-only SQLite mirror."""

from __future__ import annotations

import sqlite3
import tempfile
from contextlib import closing
from pathlib import Path


EXPECTED_TABLES = {
    "audit_events", "candidates", "contact_events", "crawl_jobs", "crawl_pages",
    "keyword_rules", "lead_contacts", "lead_evidence", "lead_locations", "lead_sources",
    "leads", "suppression_list", "workspace_members", "workspace_preferences", "workspaces",
}


def expect_integrity_error(connection: sqlite3.Connection, sql: str, params: tuple) -> None:
    try:
        connection.execute(sql, params)
    except sqlite3.IntegrityError:
        return
    raise AssertionError(f"Expected constraint failure: {sql}")


def verify(connection: sqlite3.Connection) -> None:
    connection.execute("PRAGMA foreign_keys = ON")
    tables = {
        row[0]
        for row in connection.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
        )
    }
    assert tables == EXPECTED_TABLES, (tables, EXPECTED_TABLES)
    assert connection.execute("SELECT count(*) FROM keyword_rules").fetchone()[0] == 20

    connection.execute("INSERT INTO workspaces(id,name) VALUES('wa','Tenant A'),('wb','Tenant B')")
    connection.execute(
        "INSERT INTO leads(id,workspace_id,display_name,canonical_domain,website_url,classification_version) "
        "VALUES('la','wa','Lead A','a.example','https://a.example','1.0.0')"
    )
    expect_integrity_error(
        connection,
        "INSERT INTO leads(id,workspace_id,display_name,website_url,agency_score,classification_version) VALUES(?,?,?,?,?,?)",
        ("bad-score", "wa", "Bad", "https://bad.example", 101, "1.0.0"),
    )
    expect_integrity_error(
        connection,
        "INSERT INTO leads(id,workspace_id,display_name,canonical_domain,website_url,classification_version) VALUES(?,?,?,?,?,?)",
        ("duplicate", "wa", "Duplicate", "a.example", "https://a.example/2", "1.0.0"),
    )
    expect_integrity_error(
        connection,
        "INSERT INTO lead_locations(id,workspace_id,lead_id,lat,precision) VALUES(?,?,?,?,?)",
        ("bad-location", "wa", "la", 14.5, "city"),
    )
    expect_integrity_error(
        connection,
        "INSERT INTO lead_sources(id,workspace_id,lead_id,url,canonical_url,source_type,fetch_status,observed_at) VALUES(?,?,?,?,?,?,?,?)",
        ("cross-tenant", "wb", "la", "https://a.example", "https://a.example", "website", "ok", "2026-11-28T00:00:00Z"),
    )
    connection.execute("UPDATE leads SET description='changed' WHERE id='la'")
    assert connection.execute("SELECT version FROM leads WHERE id='la'").fetchone()[0] == 2
    connection.commit()


def main() -> None:
    schema = Path("sqlite/schema.sql").read_text(encoding="utf-8")
    with tempfile.TemporaryDirectory(prefix="vistrium-sqlite-") as temp_dir:
        source_path = Path(temp_dir) / "source.sqlite3"
        backup_path = Path(temp_dir) / "backup.sqlite3"
        restored_path = Path(temp_dir) / "restored.sqlite3"

        with closing(sqlite3.connect(source_path)) as source:
            source.executescript(schema)
            verify(source)
            with closing(sqlite3.connect(backup_path)) as backup:
                source.backup(backup)

        with closing(sqlite3.connect(backup_path)) as backup, closing(
            sqlite3.connect(restored_path)
        ) as restored:
            backup.backup(restored)

        with closing(sqlite3.connect(restored_path)) as restored:
            restored.execute("PRAGMA foreign_keys = ON")
            table_count = restored.execute(
                "SELECT count(*) FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
            ).fetchone()[0]
            rule_count = restored.execute("SELECT count(*) FROM keyword_rules").fetchone()[0]
            lead_version = restored.execute("SELECT version FROM leads WHERE id='la'").fetchone()[0]
            assert (table_count, rule_count, lead_version) == (15, 20, 2)
            assert restored.execute("PRAGMA integrity_check").fetchone()[0] == "ok"

        print("SQLite build: PASS")
        print("SQLite backup: PASS")
        print("SQLite restore: PASS")
        print("Integrity check: PASS")
        print("Tables: 15; keyword rules: 20; restored lead version: 2")


if __name__ == "__main__":
    main()
