# Phase 05 shared filters and analytics checkpoint

Implemented in the local SQLite application:

- server-side search, type, contacted status, inclusive minimum confidence, region group, and country filtering
- region-to-country cascade derived from persisted authorized records
- URL-backed globe/table view, filters, search, threshold, and selected lead
- selection clearing notice when filters change
- removable active-filter chips and Reset all
- the same filtered records drive globe pins, table rows, KPI totals, region bars, inspector availability, and CSV export
- interactive region distribution rows
- filtered total, agency, brand, contacted rate, mapped coverage, and average contact accessibility metrics
- zero denominators display an em dash rather than a fabricated percentage

The current local schema requires coordinates for development records, so mapped coverage is 100% whenever the filtered denominator is nonzero. PostgreSQL restoration will re-enable valid unlocated records as defined by the manifest.

Browser acceptance covers hierarchy, URL reload, selection clearing, active chips, filtered CSV, globe/table parity, and responsive overflow.
