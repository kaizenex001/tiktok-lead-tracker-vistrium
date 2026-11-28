-- Replace FOR ALL policies with command-specific policies so SELECT evaluates
-- only the dedicated read policy. This removes redundant permissive checks.

drop policy workspace_members_admin on public.workspace_members;
create policy workspace_members_owner_insert on public.workspace_members for insert to authenticated
with check (private.has_workspace_role(workspace_id, array['owner']::public.workspace_role[]));
create policy workspace_members_owner_update on public.workspace_members for update to authenticated
using (private.has_workspace_role(workspace_id, array['owner']::public.workspace_role[]))
with check (private.has_workspace_role(workspace_id, array['owner']::public.workspace_role[]));
create policy workspace_members_owner_delete on public.workspace_members for delete to authenticated
using (private.has_workspace_role(workspace_id, array['owner']::public.workspace_role[]));

drop policy keyword_rules_admin on public.keyword_rules;
create policy keyword_rules_admin_insert on public.keyword_rules for insert to authenticated
with check (workspace_id is not null and private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]));
create policy keyword_rules_admin_update on public.keyword_rules for update to authenticated
using (workspace_id is not null and private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]))
with check (workspace_id is not null and private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]));
create policy keyword_rules_admin_delete on public.keyword_rules for delete to authenticated
using (workspace_id is not null and private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]));

drop policy workspace_preferences_admin on public.workspace_preferences;
create policy workspace_preferences_admin_insert on public.workspace_preferences for insert to authenticated
with check (private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]));
create policy workspace_preferences_admin_update on public.workspace_preferences for update to authenticated
using (private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]))
with check (private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]));
create policy workspace_preferences_admin_delete on public.workspace_preferences for delete to authenticated
using (private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]));

drop policy suppression_list_admin on public.suppression_list;
create policy suppression_list_admin_insert on public.suppression_list for insert to authenticated
with check (private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]));
create policy suppression_list_admin_update on public.suppression_list for update to authenticated
using (private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]))
with check (private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]));
create policy suppression_list_admin_delete on public.suppression_list for delete to authenticated
using (private.has_workspace_role(workspace_id, array['admin','owner']::public.workspace_role[]));
