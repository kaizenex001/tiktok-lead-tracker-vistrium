# SQLite development fallback

This directory is a temporary, development-only recovery aid. Production and hosted
development remain on Supabase PostgreSQL.

SQLite can verify table shape, foreign keys, uniqueness, validation constraints, seed data,
and file backup/restore. It cannot verify PostgreSQL enums, `auth.uid()`, row-level security,
security-definer functions, pgTAP, PostGIS, GIN indexes, or Supabase migration history.
Therefore, a successful SQLite drill is useful evidence but does not replace the deferred
PostgreSQL restore drill.

Run:

```powershell
python scripts\verify_sqlite_restore.py
```

The verifier uses temporary files and leaves no fixture database in the repository.

