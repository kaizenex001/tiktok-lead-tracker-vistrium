# Phase 01 entity relationship diagram

```mermaid
erDiagram
  WORKSPACES ||--o{ WORKSPACE_MEMBERS : authorizes
  WORKSPACES ||--o{ LEADS : owns
  WORKSPACES ||--|| WORKSPACE_PREFERENCES : configures
  WORKSPACES ||--o{ SUPPRESSION_LIST : protects
  LEADS ||--o{ LEAD_SOURCES : cites
  LEADS ||--o{ LEAD_LOCATIONS : locates
  LEADS ||--o{ LEAD_CONTACTS : publishes
  LEADS ||--o{ LEAD_EVIDENCE : supports
  LEADS ||--o{ CONTACT_EVENTS : tracks
  LEAD_SOURCES ||--o{ LEAD_LOCATIONS : proves
  LEAD_SOURCES ||--o{ LEAD_CONTACTS : proves
  LEAD_SOURCES ||--o{ LEAD_EVIDENCE : contains
  KEYWORD_RULES ||--o{ LEAD_EVIDENCE : matches
  WORKSPACES ||--o{ CRAWL_JOBS : queues
  CRAWL_JOBS ||--o{ CRAWL_PAGES : fetches
  CRAWL_JOBS ||--o{ CANDIDATES : yields
  WORKSPACES ||--o{ AUDIT_EVENTS : records
```

Every tenant child carries `workspace_id`. Composite foreign keys such as
`(workspace_id, lead_id)` prevent a child record from referencing another tenant.
Candidates are isolated from admitted leads and can only be promoted transactionally.
