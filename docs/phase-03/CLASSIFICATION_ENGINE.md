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

Next: normalization, deterministic deduplication, regression fixtures, and database service integration.
