# Phase 01 data dictionary

| Relation | Purpose | Important invariants |
|---|---|---|
| `workspaces` | Tenant boundary | UUID identity; no anonymous access |
| `workspace_members` | User-to-tenant role | One row per user/workspace; viewer/editor/admin/owner |
| `leads` | Admitted businesses only | Evidence gate happens before insert; scores 0-100; optimistic `version`; soft archive |
| `lead_locations` | Public business locations | Coordinates are paired and bounded; one primary location; precision is explicit |
| `lead_contacts` | Public business channels | Normalized uniqueness per lead/channel; source required; opt-out retained |
| `lead_sources` | Minimal source provenance | Canonical source unique per lead; excerpt/hash instead of indefinite full-page storage |
| `lead_evidence` | Rule matches and weighted evidence | Source and rule traceability; weight -100..100 |
| `keyword_rules` | Versioned deterministic catalog | Global seeds are client-immutable; workspace rules require admin |
| `crawl_jobs` | Durable intake queue | Idempotent per workspace; real status/progress; retry scheduling |
| `crawl_pages` | Per-page crawl outcome | Unique job URL and observed hash |
| `candidates` | Restricted pre-admission records | Failed gates require a rejection reason; never included in lead analytics |
| `contact_events` | User-driven contact status history | Old/new values must differ |
| `audit_events` | Redacted append-only audit log | No authenticated update/delete path; request correlation required |
| `workspace_preferences` | Retention and cost controls | Admin/owner controlled |
| `suppression_list` | Opt-out enforcement | Unique normalized channel value per workspace |

All temporal fields use `timestamptz`. Application code should display them in the
viewer’s timezone while preserving UTC storage semantics.
