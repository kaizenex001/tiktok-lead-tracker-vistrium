# Phase 01 completion checklist

## Implemented locally

- [x] Supabase CLI pinned as a project dependency
- [x] Supabase project initialized with current `config.jsonc` format
- [x] Typed schema migration created through the CLI
- [x] Tenant-scoped composite foreign keys and validation constraints
- [x] RLS enabled on every application table; anonymous table access revoked
- [x] Viewer/editor/admin/owner policy model
- [x] Transactional candidate promotion with optimistic state check
- [x] Soft archive, lead versioning, updated-at triggers, append-only audit access
- [x] Deterministic versioned keyword seed catalog
- [x] pgTAP coverage for tenant isolation, constraints, duplicates, versioning, and audit immutability
- [x] Environment template, ERD, data dictionary, and recovery notes

## Required owner/environment gate

- [x] Owner created a dedicated **development** Supabase project
- [x] Owner selected and recorded the project region and project reference (no secrets)
- [ ] Checkout linked only to that development project
- [x] Project-scoped read-only Supabase MCP authenticated and schema list verified
- [x] Fresh hosted migration completed successfully
- [x] RLS tests passed against two tenants and all four roles (24 assertions)
- [x] Database lint/advisors have no unresolved security or performance findings
- [x] Generated TypeScript client definitions checked in
- [x] Duplicate prevention and optimistic concurrent-edit behavior verified
- [ ] Backup and restore drill completed in development
- [x] Temporary SQLite structural backup/restore fallback passed (PostgreSQL/RLS restore remains deferred)
- [x] Harmless hosted `SELECT` verified
- [ ] Owner approved Phase 01 and authorized Phase 02

**Gate status: CONDITIONALLY ACCEPTED by owner with a temporary SQLite recovery fallback. PostgreSQL/RLS restore remains mandatory before staging or production. Phase 02 may proceed.**
