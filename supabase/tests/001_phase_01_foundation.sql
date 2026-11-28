begin;
set local search_path = public, extensions;
select plan(24);

select has_table('public', 'workspaces', 'workspaces exists');
select has_table('public', 'leads', 'leads exists');
select has_table('public', 'lead_contacts', 'lead_contacts exists');
select has_table('public', 'lead_locations', 'lead_locations exists');
select has_table('public', 'audit_events', 'audit_events exists');
select has_function('public', 'promote_candidate', array['uuid', 'review_state', 'text'], 'promotion RPC exists');
select has_function('public', 'update_lead_status', array['uuid', 'contact_status', 'integer', 'text'], 'optimistic status RPC exists');

select ok((select relrowsecurity from pg_class where oid = 'public.leads'::regclass), 'leads RLS enabled');
select ok((select relrowsecurity from pg_class where oid = 'public.audit_events'::regclass), 'audit RLS enabled');

insert into auth.users (id, instance_id, aud, role, email, encrypted_password, created_at, updated_at)
values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'owner-a@example.test', '', now(), now()),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'editor-a@example.test', '', now(), now()),
  ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin-a@example.test', '', now(), now()),
  ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'viewer-b@example.test', '', now(), now());

insert into public.workspaces (id, name) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'Tenant A'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'Tenant B');
insert into public.workspace_members (workspace_id, user_id, role) values
  ('aaaaaaaa-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'owner'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'editor'),
  ('aaaaaaaa-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 'admin'),
  ('bbbbbbbb-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002', 'viewer');
insert into public.leads (id, workspace_id, display_name, website_url, canonical_domain, classification_version) values
  ('aaaaaaaa-1111-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'A Lead', 'https://a.example', 'a.example', '1.0.0'),
  ('bbbbbbbb-1111-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000002', 'B Lead', 'https://b.example', 'b.example', '1.0.0');

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000001';
select is((select count(*)::integer from public.leads), 1, 'owner sees only own tenant leads');
select is((select display_name from public.leads), 'A Lead', 'cross-tenant lead hidden');

set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000002';
select lives_ok(
  $$insert into public.leads (workspace_id, display_name, website_url, canonical_domain, classification_version) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Editor lead', 'https://editor.example', 'editor.example', '1.0.0')$$,
  'editor can create operational lead data'
);

set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000003';
select lives_ok(
  $$insert into public.keyword_rules (workspace_id, phrase, locale, category, weight, rule_version) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Admin rule', 'en', 'qualifying', 5, 'test')$$,
  'admin can configure workspace rules'
);

set local request.jwt.claim.sub = '20000000-0000-0000-0000-000000000002';
select is_empty(
  $$update public.leads set description = 'forbidden'
    where id = 'bbbbbbbb-1111-0000-0000-000000000002'
    returning id$$,
  'viewer cannot update operational lead data'
);

set local request.jwt.claim.sub = '10000000-0000-0000-0000-000000000001';

select throws_ok(
  $$insert into public.leads (workspace_id, display_name, website_url, classification_version) values ('bbbbbbbb-0000-0000-0000-000000000002', 'Forbidden', 'https://forbidden.example', '1.0.0')$$,
  '42501', null, 'cross-tenant insert denied'
);

select throws_ok(
  $$insert into public.leads (workspace_id, display_name, website_url, agency_score, classification_version) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Bad score', 'https://score.example', 101, '1.0.0')$$,
  '23514', null, 'score above 100 rejected'
);

select throws_ok(
  $$insert into public.lead_locations (workspace_id, lead_id, lat, precision) values ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-1111-0000-0000-000000000001', 14.5, 'city')$$,
  '23514', null, 'unpaired coordinate rejected'
);

select throws_ok(
  $$insert into public.lead_locations (workspace_id, lead_id, lat, lng, precision) values ('aaaaaaaa-0000-0000-0000-000000000001', 'aaaaaaaa-1111-0000-0000-000000000001', -91, 120, 'city')$$,
  '23514', null, 'out-of-range latitude rejected'
);

select throws_ok(
  $$insert into public.leads (workspace_id, display_name, website_url, canonical_domain, classification_version) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Duplicate', 'https://a.example/other', 'a.example', '1.0.0')$$,
  '23505', null, 'active canonical domain duplicate rejected'
);

update public.leads set description = 'changed' where id = 'aaaaaaaa-1111-0000-0000-000000000001';
select is((select version from public.leads where id = 'aaaaaaaa-1111-0000-0000-000000000001'), 2, 'lead update increments optimistic version');

select throws_ok(
  $$select public.update_lead_status('aaaaaaaa-1111-0000-0000-000000000001', 'contacted', 1, 'stale-test')$$,
  '40001', null, 'stale expected version is rejected'
);
select is(
  public.update_lead_status('aaaaaaaa-1111-0000-0000-000000000001', 'contacted', 2, 'status-test'),
  3,
  'matching expected version updates status atomically'
);

select throws_ok(
  $$delete from public.audit_events where workspace_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '42501', null, 'audit events cannot be deleted by authenticated users'
);

select is(
  (select count(*)::integer from public.keyword_rules where workspace_id is null),
  20,
  'global deterministic rules seeded'
);

select * from finish();
rollback;
