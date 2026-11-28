-- Vistrium Lead Tracker - Phase 01 database foundation
-- All timestamps are timestamptz and are stored in UTC by PostgreSQL.

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create type public.workspace_role as enum ('viewer', 'editor', 'admin', 'owner');
create type public.lead_type as enum ('agency', 'brand', 'unknown');
create type public.contact_status as enum ('contacted', 'not_contacted');
create type public.evidence_status as enum ('confirmed', 'claimed', 'unverified');
create type public.contact_channel as enum ('email', 'phone', 'whatsapp', 'viber', 'telegram', 'instagram', 'messenger', 'other');
create type public.contact_role as enum ('owner', 'founder', 'business_development', 'partnerships', 'sales', 'marketing', 'support', 'general', 'unknown');
create type public.location_precision as enum ('rooftop', 'street', 'postcode', 'city', 'admin1', 'country', 'unknown');
create type public.review_state as enum ('pending', 'accepted', 'rejected', 'needs_review');
create type public.crawl_job_status as enum ('queued', 'running', 'extracting', 'validating', 'geocoding', 'review', 'accepted', 'rejected', 'failed', 'canceled');
create type public.verification_state as enum ('published', 'format_valid', 'domain_dns_valid', 'link_reachable', 'manually_confirmed', 'stale', 'invalid', 'opt_out');

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now(),
  unique (id)
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.workspace_role not null default 'viewer',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  display_name text not null check (length(btrim(display_name)) between 1 and 240),
  canonical_domain text,
  website_url text,
  primary_social_url text,
  primary_type public.lead_type not null default 'unknown',
  agency_score smallint not null default 0 check (agency_score between 0 and 100),
  brand_score smallint not null default 0 check (brand_score between 0 and 100),
  classification_version text not null,
  partner_status public.evidence_status not null default 'unverified',
  shop_presence_status public.evidence_status not null default 'unverified',
  description text,
  status public.contact_status not null default 'not_contacted',
  contact_score smallint not null default 0 check (contact_score between 0 and 100),
  review_state public.review_state not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_verified_at timestamptz,
  version integer not null default 1 check (version > 0),
  archived_at timestamptz,
  unique (workspace_id, id),
  check (canonical_domain is null or canonical_domain = lower(canonical_domain)),
  check (website_url is not null or primary_social_url is not null)
);

create unique index leads_workspace_domain_active_uniq
  on public.leads (workspace_id, canonical_domain)
  where canonical_domain is not null and archived_at is null;
create index leads_workspace_filters_idx on public.leads (workspace_id, archived_at, primary_type, status, review_state);
create index leads_workspace_verified_idx on public.leads (workspace_id, last_verified_at desc nulls last);
create index leads_search_idx on public.leads using gin ((lower(display_name) || ' ' || lower(coalesce(description, ''))) extensions.gin_trgm_ops);

create table public.lead_sources (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  lead_id uuid not null,
  url text not null,
  canonical_url text not null,
  source_type text not null,
  fetch_status text not null,
  observed_at timestamptz not null,
  content_hash text,
  excerpt text,
  created_at timestamptz not null default now(),
  unique (workspace_id, id),
  unique (workspace_id, lead_id, canonical_url),
  foreign key (workspace_id, lead_id) references public.leads(workspace_id, id) on delete cascade
);

create table public.lead_locations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  lead_id uuid not null,
  country_code text check (country_code is null or country_code ~ '^[A-Z]{2}$'),
  region_group text check (region_group is null or region_group in ('EU', 'UK', 'US', 'SEA', 'Other', 'Unknown')),
  admin1 text,
  admin2 text,
  city text,
  postal_code text,
  public_business_address text,
  lat numeric(9,6) check (lat between -90 and 90),
  lng numeric(9,6) check (lng between -180 and 180),
  precision public.location_precision not null default 'unknown',
  geocoder text,
  source_id uuid,
  is_primary boolean not null default false,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, lead_id) references public.leads(workspace_id, id) on delete cascade,
  foreign key (workspace_id, source_id) references public.lead_sources(workspace_id, id) on delete restrict,
  check ((lat is null and lng is null) or (lat is not null and lng is not null))
);
create unique index lead_locations_one_primary_idx on public.lead_locations (workspace_id, lead_id) where is_primary;
create index lead_locations_facets_idx on public.lead_locations (workspace_id, region_group, country_code, admin1, city);

create table public.lead_contacts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  lead_id uuid not null,
  channel public.contact_channel not null,
  normalized_value text not null,
  display_value text not null,
  role public.contact_role not null default 'unknown',
  role_confidence smallint check (role_confidence between 0 and 100),
  verification_state public.verification_state not null default 'published',
  source_id uuid not null,
  observed_at timestamptz not null,
  last_checked_at timestamptz,
  opt_out_at timestamptz,
  created_at timestamptz not null default now(),
  unique (workspace_id, id),
  unique (workspace_id, lead_id, channel, normalized_value),
  foreign key (workspace_id, lead_id) references public.leads(workspace_id, id) on delete cascade,
  foreign key (workspace_id, source_id) references public.lead_sources(workspace_id, id) on delete restrict
);
create index lead_contacts_filters_idx on public.lead_contacts (workspace_id, channel, role, verification_state);

create table public.lead_evidence (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  lead_id uuid not null,
  source_id uuid not null,
  rule_id uuid,
  matched_text text not null,
  context text,
  weight smallint not null check (weight between -100 and 100),
  observed_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, lead_id) references public.leads(workspace_id, id) on delete cascade,
  foreign key (workspace_id, source_id) references public.lead_sources(workspace_id, id) on delete restrict
);

create table public.keyword_rules (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) on delete cascade,
  phrase text not null,
  locale text not null default 'en',
  category text not null,
  weight smallint not null check (weight between -100 and 100),
  negative_flag boolean not null default false,
  enabled boolean not null default true,
  rule_version text not null,
  created_at timestamptz not null default now(),
  unique nulls not distinct (workspace_id, phrase, locale, category, rule_version)
);

alter table public.lead_evidence
  add constraint lead_evidence_rule_fk foreign key (rule_id) references public.keyword_rules(id) on delete restrict;

create table public.crawl_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  input_url text not null,
  job_status public.crawl_job_status not null default 'queued',
  attempts smallint not null default 0 check (attempts between 0 and 20),
  next_run_at timestamptz,
  error_code text,
  progress smallint not null default 0 check (progress between 0 and 100),
  created_by uuid not null references auth.users(id) on delete restrict,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  unique (workspace_id, idempotency_key)
);
create index crawl_jobs_queue_idx on public.crawl_jobs (job_status, next_run_at, created_at) where job_status in ('queued', 'failed');

create table public.crawl_pages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  job_id uuid not null,
  url text not null,
  status text not null,
  hash text,
  observed_at timestamptz not null,
  unique (workspace_id, job_id, url),
  foreign key (workspace_id, job_id) references public.crawl_jobs(workspace_id, id) on delete cascade
);

create table public.candidates (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  job_id uuid not null,
  payload jsonb not null,
  gate_result boolean,
  rejection_reason text,
  review_state public.review_state not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, job_id) references public.crawl_jobs(workspace_id, id) on delete cascade,
  check (gate_result is distinct from false or rejection_reason is not null)
);

create table public.contact_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  lead_id uuid not null,
  actor_id uuid not null references auth.users(id) on delete restrict,
  old_status public.contact_status not null,
  new_status public.contact_status not null,
  notes text,
  occurred_at timestamptz not null default now(),
  foreign key (workspace_id, lead_id) references public.leads(workspace_id, id) on delete cascade,
  check (old_status is distinct from new_status)
);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete restrict,
  actor_id uuid,
  actor_type text not null check (actor_type in ('user', 'worker', 'mcp', 'system')),
  action text not null,
  entity_id uuid,
  before_redacted jsonb,
  after_redacted jsonb,
  request_id text not null,
  occurred_at timestamptz not null default now()
);
create index audit_events_lookup_idx on public.audit_events (workspace_id, entity_id, occurred_at desc);

create table public.workspace_preferences (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  retention_days integer not null default 365 check (retention_days between 30 and 3650),
  daily_crawl_limit integer not null default 100 check (daily_crawl_limit between 0 and 100000),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.suppression_list (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  channel public.contact_channel not null,
  normalized_value text not null,
  reason text not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (workspace_id, channel, normalized_value)
);

create or replace function private.current_workspace_role(target_workspace_id uuid)
returns public.workspace_role
language sql
stable
security definer
set search_path = ''
as $$
  select wm.role
  from public.workspace_members wm
  where wm.workspace_id = target_workspace_id
    and wm.user_id = (select auth.uid())
$$;

revoke all on function private.current_workspace_role(uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.current_workspace_role(uuid) to authenticated;

create or replace function private.has_workspace_role(target_workspace_id uuid, allowed_roles public.workspace_role[])
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(private.current_workspace_role(target_workspace_id) = any(allowed_roles), false)
$$;

revoke all on function private.has_workspace_role(uuid, public.workspace_role[]) from public, anon;
grant execute on function private.has_workspace_role(uuid, public.workspace_role[]) to authenticated;

create or replace function private.set_updated_at_and_version()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  if tg_table_name = 'leads' and row(new.*) is distinct from row(old.*) then
    new.version = old.version + 1;
  end if;
  return new;
end;
$$;

create trigger leads_updated_at before update on public.leads
for each row execute function private.set_updated_at_and_version();
create trigger crawl_jobs_updated_at before update on public.crawl_jobs
for each row execute function private.set_updated_at_and_version();
create trigger candidates_updated_at before update on public.candidates
for each row execute function private.set_updated_at_and_version();

-- Atomic candidate promotion. The function validates membership and a passed gate,
-- locks the candidate, creates the lead, and records an append-only audit event.
create or replace function public.promote_candidate(
  candidate_id uuid,
  expected_review_state public.review_state,
  request_id text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate_record public.candidates%rowtype;
  promoted_lead_id uuid;
begin
  select * into candidate_record
  from public.candidates
  where id = candidate_id
  for update;

  if not found then raise exception 'candidate_not_found' using errcode = 'P0002'; end if;
  if not private.has_workspace_role(candidate_record.workspace_id, array['editor','admin','owner']::public.workspace_role[]) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if candidate_record.review_state is distinct from expected_review_state then
    raise exception 'version_conflict' using errcode = '40001';
  end if;
  if candidate_record.gate_result is distinct from true then
    raise exception 'candidate_gate_failed' using errcode = '23514';
  end if;

  insert into public.leads (
    workspace_id, display_name, canonical_domain, website_url, primary_social_url,
    primary_type, agency_score, brand_score, classification_version,
    partner_status, shop_presence_status, description, contact_score, review_state
  ) values (
    candidate_record.workspace_id,
    candidate_record.payload->>'display_name',
    nullif(lower(candidate_record.payload->>'canonical_domain'), ''),
    nullif(candidate_record.payload->>'website_url', ''),
    nullif(candidate_record.payload->>'primary_social_url', ''),
    coalesce((candidate_record.payload->>'primary_type')::public.lead_type, 'unknown'),
    coalesce((candidate_record.payload->>'agency_score')::smallint, 0),
    coalesce((candidate_record.payload->>'brand_score')::smallint, 0),
    candidate_record.payload->>'classification_version',
    coalesce((candidate_record.payload->>'partner_status')::public.evidence_status, 'unverified'),
    coalesce((candidate_record.payload->>'shop_presence_status')::public.evidence_status, 'unverified'),
    candidate_record.payload->>'description',
    coalesce((candidate_record.payload->>'contact_score')::smallint, 0),
    'accepted'
  ) returning id into promoted_lead_id;

  update public.candidates set review_state = 'accepted' where id = candidate_id;
  insert into public.audit_events (workspace_id, actor_id, actor_type, action, entity_id, after_redacted, request_id)
  values (candidate_record.workspace_id, (select auth.uid()), 'user', 'candidate.promoted', promoted_lead_id,
    jsonb_build_object('candidate_id', candidate_id), request_id);
  return promoted_lead_id;
end;
$$;
revoke all on function public.promote_candidate(uuid, public.review_state, text) from public, anon;
grant execute on function public.promote_candidate(uuid, public.review_state, text) to authenticated;

-- RLS is enabled for every application table, including global keyword rules.
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.leads enable row level security;
alter table public.lead_locations enable row level security;
alter table public.lead_contacts enable row level security;
alter table public.lead_sources enable row level security;
alter table public.lead_evidence enable row level security;
alter table public.keyword_rules enable row level security;
alter table public.crawl_jobs enable row level security;
alter table public.crawl_pages enable row level security;
alter table public.candidates enable row level security;
alter table public.contact_events enable row level security;
alter table public.audit_events enable row level security;
alter table public.workspace_preferences enable row level security;
alter table public.suppression_list enable row level security;

-- Explicit grants: no anonymous table access; authenticated users get only operations
-- for which a matching RLS policy exists.
revoke all on all tables in schema public from anon;
revoke all on all tables in schema public from authenticated;
grant select on public.workspaces, public.workspace_members, public.leads, public.lead_locations,
  public.lead_contacts, public.lead_sources, public.lead_evidence, public.keyword_rules,
  public.crawl_jobs, public.crawl_pages, public.candidates, public.contact_events,
  public.workspace_preferences, public.suppression_list to authenticated;
grant insert, update on public.leads, public.lead_locations, public.lead_contacts, public.lead_sources,
  public.lead_evidence, public.crawl_jobs, public.crawl_pages, public.candidates, public.contact_events to authenticated;
grant insert, update, delete on public.keyword_rules, public.workspace_preferences, public.suppression_list to authenticated;
grant insert, update, delete on public.workspace_members to authenticated;
grant insert on public.audit_events to authenticated;
grant select on public.audit_events to authenticated;

create policy workspaces_select on public.workspaces for select to authenticated
using (private.has_workspace_role(id, array['viewer','editor','admin','owner']::public.workspace_role[]));
create policy workspace_members_select on public.workspace_members for select to authenticated
using (private.has_workspace_role(workspace_id, array['viewer','editor','admin','owner']::public.workspace_role[]));
create policy workspace_members_admin on public.workspace_members for all to authenticated
using (private.has_workspace_role(workspace_id, array['owner']::public.workspace_role[]))
with check (private.has_workspace_role(workspace_id, array['owner']::public.workspace_role[]));

-- Standard tenant policies. Viewer reads; editor/admin/owner write operational data.
do $$
declare table_name text;
begin
  foreach table_name in array array['leads','lead_locations','lead_contacts','lead_sources','lead_evidence','crawl_jobs','crawl_pages','candidates','contact_events'] loop
    execute format('create policy %I on public.%I for select to authenticated using (private.has_workspace_role(workspace_id, array[''viewer'',''editor'',''admin'',''owner'']::public.workspace_role[]))', table_name || '_select', table_name);
    execute format('create policy %I on public.%I for insert to authenticated with check (private.has_workspace_role(workspace_id, array[''editor'',''admin'',''owner'']::public.workspace_role[]))', table_name || '_insert', table_name);
    execute format('create policy %I on public.%I for update to authenticated using (private.has_workspace_role(workspace_id, array[''editor'',''admin'',''owner'']::public.workspace_role[])) with check (private.has_workspace_role(workspace_id, array[''editor'',''admin'',''owner'']::public.workspace_role[]))', table_name || '_update', table_name);
  end loop;
end $$;

create policy keyword_rules_select on public.keyword_rules for select to authenticated
using (workspace_id is null or private.has_workspace_role(workspace_id, array['viewer','editor','admin','owner']::public.workspace_role[]));
create policy keyword_rules_admin on public.keyword_rules for all to authenticated
using (workspace_id is not null and private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]))
with check (workspace_id is not null and private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]));

create policy workspace_preferences_select on public.workspace_preferences for select to authenticated
using (private.has_workspace_role(workspace_id, array['viewer','editor','admin','owner']::public.workspace_role[]));
create policy workspace_preferences_admin on public.workspace_preferences for all to authenticated
using (private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]))
with check (private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]));
create policy suppression_list_select on public.suppression_list for select to authenticated
using (private.has_workspace_role(workspace_id, array['editor','admin','owner']::public.workspace_role[]));
create policy suppression_list_admin on public.suppression_list for all to authenticated
using (private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]))
with check (private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]));

-- Audit events are append-only. Admins/owners can read; users may insert only for their
-- own workspace and actor ID. No update or delete grant/policy exists.
create policy audit_events_select on public.audit_events for select to authenticated
using (private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]));
create policy audit_events_insert on public.audit_events for insert to authenticated
with check (
  private.has_workspace_role(workspace_id, array['editor','admin','owner']::public.workspace_role[])
  and actor_type = 'user'
  and actor_id = (select auth.uid())
);

-- Seed versioned global deterministic keyword rules. Global rows remain immutable to clients.
insert into public.keyword_rules (workspace_id, phrase, locale, category, weight, negative_flag, rule_version)
values
  (null, 'TikTok Shop', 'en', 'qualifying', 0, false, '1.0.0'),
  (null, 'TikTok Shop Partner', 'en', 'agency', 35, false, '1.0.0'),
  (null, 'TikTok Shop agency', 'en', 'agency', 35, false, '1.0.0'),
  (null, 'affiliate management', 'en', 'agency', 15, false, '1.0.0'),
  (null, 'creator seeding', 'en', 'agency', 15, false, '1.0.0'),
  (null, 'GMV Max', 'en', 'qualifying', 0, false, '1.0.0'),
  (null, 'livestream commerce', 'en', 'qualifying', 0, false, '1.0.0'),
  (null, 'TikTok Shop Agentur', 'de', 'qualifying', 0, false, '1.0.0'),
  (null, 'agence TikTok Shop', 'fr', 'qualifying', 0, false, '1.0.0'),
  (null, 'agencia TikTok Shop', 'es', 'qualifying', 0, false, '1.0.0'),
  (null, 'toko TikTok Shop', 'id', 'qualifying', 0, false, '1.0.0'),
  (null, 'kedai TikTok Shop', 'ms', 'qualifying', 0, false, '1.0.0'),
  (null, 'careers', 'en', 'excluded_context', 0, true, '1.0.0'),
  (null, 'vacancy', 'en', 'excluded_context', 0, true, '1.0.0'),
  (null, 'apply now', 'en', 'excluded_context', 0, true, '1.0.0'),
  (null, 'job description', 'en', 'excluded_context', 0, true, '1.0.0'),
  (null, 'hiring post', 'en', 'excluded_context', 0, true, '1.0.0'),
  (null, 'directory listing', 'en', 'excluded_context', 0, true, '1.0.0'),
  (null, 'news article', 'en', 'excluded_context', 0, true, '1.0.0'),
  (null, 'personal profile', 'en', 'excluded_context', 0, true, '1.0.0');

comment on table public.leads is 'Admitted, evidence-backed businesses only. Rejected candidates must never be inserted here.';
comment on table public.audit_events is 'Append-only redacted audit trail; updates and deletes are intentionally unavailable.';
comment on function public.promote_candidate(uuid, public.review_state, text) is 'Atomically promotes a passed candidate after role and optimistic-state checks.';
