# Phase 03 deterministic classification engine

The pure TypeScript engine is versioned as `1.0.0` and is not connected to UI writes yet.

Implemented:

- fail-closed business identity, attributable source, visible keyword, public contact, and evidence gates
- excluded job, directory, news, and personal-page contexts
- unique signal-family agency and brand weights with 0-100 caps
- contradiction penalty and unresolved-identity rejection
- dual-role detection and close-score manual review
- authoritative partner confirmation versus self-claimed status
- bounded contact accessibility score with opt-out enforcement
- localized German, French, Spanish, Indonesian, and Malay keyword support

Regression coverage: positive agency, official partner, brand, dual-role, random TikTok
mention, jobs, missing contacts, inaccessible sources, localized copy, contradictory identity,
bounded redundancy, and opt-out. Run with `npm test`.

Additional tested foundation:

- canonical domains and URLs with tracking removal
- email, country-aware phone, social handle, Unicode business-name normalization
- exact domain/social/contact deduplication
- fuzzy name-and-location matches produce review suggestions, never automatic merges
- development-only regression fixtures are explicitly labeled
- manual, scraper, import, and MCP submissions share one admission service; rejected and duplicate candidates cannot be promoted

Regression total: 29 passing tests. Next: URL intake and worker-safe ingestion adapters.
