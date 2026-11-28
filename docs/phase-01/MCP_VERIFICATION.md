# Project-scoped Supabase MCP verification

Verified on 2026-11-28 (Asia/Manila):

- Codex MCP entry: `supabase-vistrium-dev`
- Project reference: `cskfhwdzbtledphqazug`
- Transport: HTTPS Streamable HTTP with OAuth
- Restrictions: `read_only=true`, features limited to `database,docs`
- OAuth authentication: successful
- Schema visibility: 15 `public` tables listed
- RLS visibility: enabled on all 15 tables
- Harmless query: `select current_database(), now()` succeeded
- No service-role key or database password is stored in the MCP URL

The MCP connection is intentionally read-only. Reviewed development migrations continue
through the explicit CLI database URL workflow and require a dry run plus confirmation.

