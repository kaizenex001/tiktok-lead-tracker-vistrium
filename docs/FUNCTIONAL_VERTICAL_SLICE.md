# Functional vertical slice

The local application now provides an end-to-end operational path instead of a static design preview.

## Working now

- persistent SQLite lead records through the Node SQLite runtime
- list and filtered-query API
- create lead with public URL, contact, confidence, and geographic coordinates
- live metrics derived from the current filtered records
- real Earth WebGL globe driven by those records
- edge-to-edge WebGL canvas across the complete central visual panel, without a visible square host
- synchronized table view using the same records
- complete lead editing from the selected-record inspector
- pin/row selection and lead inspector
- optimistic contacted/not-contacted changes with persistence and rollback
- lead deletion with confirmation
- search, type, status, and minimum-confidence filtering
- URL-backed view, search, filters, and selected lead state
- server-side region/country cascading filters, active chips, and shared globe/table/KPI/export parity
- contacted rate, mapped coverage, and average contact accessibility summaries with explicit zero-denominator behavior
- mobile Tools filter/export sheet and selected-lead CRM inspector sheet
- filtered CSV export with UTF-8 BOM, quoted fields, and spreadsheet-formula injection protection
- dark/light themes, responsive mobile navigation, globe controls, and WebGL fallback
- persistent URL intake jobs with public-DNS validation, idempotency, visible queue state, cancellation, and removal
- manually runnable pinned-IP worker with bounded HTML fetching and persisted review/error previews

The three initial records are explicitly development fixtures. User-created records are stored in `data/vistrium.sqlite`, which is excluded from Git.

## Automated acceptance

The browser suite rejects an unsafe local URL, runs and cleans up a safe URL job, creates a lead, verifies the globe count changes, edits the record, reloads URL-backed state, validates filtered CSV content, persists a status change, deletes the record, and then checks themes, mobile layout, component registry, console output, and overflow.

Known limitation: Node's built-in SQLite API is still reported as experimental by Node 22. It is appropriate for the requested local development mode but should be replaced by PostgreSQL/Supabase before staging or production.
