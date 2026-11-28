# Phase 04 URL intake checkpoint

This checkpoint establishes the worker-safe boundary before any network crawler is enabled.

Implemented:

- explicit HTTP/HTTPS scheme allowlist
- rejection of embedded credentials, non-standard ports, local/internal hostnames, and malformed URLs
- deterministic hostname, path, query, fragment, and tracking-parameter canonicalization
- IPv4 and IPv6 blocking for loopback, private, link-local, carrier-grade NAT, documentation, benchmark, multicast, and reserved ranges
- DNS fail-closed behavior when no addresses resolve or any answer is non-public
- redirect targets use the same validation boundary to reduce rebinding and metadata endpoint risk
- idempotent, workspace-scoped queued-job service contract
- SQLite-backed URL jobs API and visible application queue
- cancel and remove operations with real persisted state
- no fetch or browser execution occurs at this layer; the UI explicitly labels that the separate worker is not running

Run `npm test` for the URL and queue regression suite.

Deferred to the next Phase 04 checkpoint: bounded HTTP fetching, redirect loop enforcement, response MIME/size/time limits, robots/terms controls, per-domain throttling, visible-text extraction, and a separately deployed worker.
