-- The super admin role always keeps every permission. Enforced in the database so that no API client
-- (even one holding users.manage) can lock the organisation out by editing it. Migrations and the
-- service role (no auth.uid()) are not affected.
create or replace function public.guard_super_admin_permissions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and 'super_admin' in (coalesce(new.role_key, ''), coalesce(old.role_key, '')) then
    raise exception 'The super admin role permissions cannot be changed' using errcode = '42501';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger role_permissions_guard_super_admin
  before insert or update or delete on public.role_permissions
  for each row execute function public.guard_super_admin_permissions();
