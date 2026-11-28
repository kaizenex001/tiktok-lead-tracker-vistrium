create or replace function public.update_lead_status(
  p_lead_id uuid,
  p_new_status public.contact_status,
  p_expected_version integer,
  p_request_id text
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_lead public.leads%rowtype;
  next_version integer;
  actor uuid := (select auth.uid());
begin
  select * into current_lead
  from public.leads
  where id = p_lead_id and archived_at is null
  for update;

  if not found then raise exception 'lead_not_found' using errcode = 'P0002'; end if;
  if not private.has_workspace_role(current_lead.workspace_id, array['editor','admin','owner']::public.workspace_role[]) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if current_lead.version is distinct from p_expected_version then
    raise exception 'version_conflict' using errcode = '40001';
  end if;
  if current_lead.status = p_new_status then
    return current_lead.version;
  end if;

  update public.leads
  set status = p_new_status
  where id = p_lead_id
  returning version into next_version;

  insert into public.contact_events (workspace_id, lead_id, actor_id, old_status, new_status)
  values (current_lead.workspace_id, p_lead_id, actor, current_lead.status, p_new_status);

  insert into public.audit_events (workspace_id, actor_id, actor_type, action, entity_id, before_redacted, after_redacted, request_id)
  values (
    current_lead.workspace_id, actor, 'user', 'lead.status_updated', p_lead_id,
    jsonb_build_object('status', current_lead.status, 'version', current_lead.version),
    jsonb_build_object('status', p_new_status, 'version', next_version),
    p_request_id
  );

  return next_version;
end;
$$;

revoke all on function public.update_lead_status(uuid, public.contact_status, integer, text) from public, anon;
grant execute on function public.update_lead_status(uuid, public.contact_status, integer, text) to authenticated;
comment on function public.update_lead_status(uuid, public.contact_status, integer, text)
  is 'Atomically changes user-driven contact status with expected-version and audit checks.';
