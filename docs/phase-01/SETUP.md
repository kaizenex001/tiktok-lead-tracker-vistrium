# Phase 01 setup and connection

## Environment separation

Use four independent environments: local, development, staging, and production.
Never link this checkout to staging or production while building. Create a dedicated
development Supabase project in an owner-selected region and record only its project
reference and environment name in project documentation. Keep credentials in the host
secret manager; `.env` is ignored and `.env.example` contains placeholders only.

## Local workflow

Requirements: Node 20+, this repository's pinned CLI, and Docker Desktop (or another
Docker-compatible runtime).

```powershell
npm.cmd install
npm.cmd run db:start
npm.cmd run db:reset
npm.cmd run db:test
npm.cmd run db:lint
npm.cmd run db:types
```

`db:reset` applies every migration from a clean database. Do not edit an already-applied
migration; add a new one with `npm.cmd exec supabase -- migration new <name>`.

## Hosted development project

After the owner creates the dedicated development project:

```powershell
npm.cmd exec supabase -- login
npm.cmd exec supabase -- link --project-ref <development-project-ref>
npm.cmd exec supabase -- db push --dry-run
npm.cmd exec supabase -- db push
```

Review the dry run before approving a hosted write. Verify by listing schemas and running
`select current_database(), current_user, now();`. Do not provide a service-role or secret
key to Codex.

## Project-scoped developer MCP

Use OAuth and restrict the hosted MCP URL to the development project and read-only mode:

```text
https://mcp.supabase.com/mcp?project_ref=<development-project-ref>&read_only=true&features=database,docs
```

Configure it with `codex mcp add`, complete `codex mcp login supabase`, then verify in
Codex with `/mcp`. Temporarily enable explicitly approved write access only for reviewed
development migrations; restore read-only mode immediately afterward.

## Backup, restore, and rollback

- Enable platform backups before hosted writes and confirm the development restore path.
- Prefer a forward corrective migration. Never delete an applied migration from history.
- Before a risky change, capture a logical backup and record the migration version.
- Restore into a separate recovery project first, validate row counts and RLS, then decide
  whether to promote the recovery or apply a forward repair.
- Test restore in development before staging or production exists.

## Gate evidence

Phase 01 passes only after a fresh reset, pgTAP suite, lint/advisors, two-tenant role tests,
duplicate/concurrency tests, generated types, hosted harmless query, and backup/restore drill
all succeed. Record results in `CHECKLIST.md`.
