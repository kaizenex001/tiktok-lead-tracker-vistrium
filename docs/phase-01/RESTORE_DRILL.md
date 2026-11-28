# Backup and restore drill

## Safety boundary

Never reset the active development project to test recovery. Restore into an isolated branch
or separate recovery project, validate it, and delete it after evidence is recorded.

## Current state

- Project health: `ACTIVE_HEALTHY`
- PostgreSQL: 17
- Schema source of truth: four versioned migrations under `supabase/migrations`
- Logical dump attempt: blocked because Supabase CLI delegates `pg_dump` to Docker, and
  Docker/Podman is not installed on this workstation
- Supabase branch quote on 2026-11-28: USD 0.01344/hour
- Branch creation result: rejected because branching requires the Pro plan; no branch and no charge
- Separate recovery project quote: USD 0/month
- Recovery project creation result: rejected because the account has reached its two-active-free-project limit; no project and no charge
- Existing projects visible in the selected organization: only `Vistrium Lead Tracker`; it is not safe to reset for a recovery drill
- Remaining safe options: provide an owner-designated empty recovery project, free an account project slot, upgrade Supabase, or install a local PostgreSQL/container runtime

## Drill procedure when an isolated target is available

1. Create an isolated `phase-01-restore-drill` development branch.
2. Confirm the branch becomes `ACTIVE_HEALTHY`.
3. Verify all four migrations, 15 tables, 15 RLS-enabled tables, and 20 keyword rules.
4. Run the 24-assertion pgTAP suite against the branch.
5. Run schema lint and security/performance advisors.
6. Record results and delete the branch promptly to stop hourly charges.
