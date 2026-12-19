-- =====================================================================
-- Security: RBAC data, RLS policies, audit trail, RPC functions, storage
-- =====================================================================

-- ---------------------------------------------------------------------
-- Roles & permissions (system data, not demo)
-- ---------------------------------------------------------------------
insert into public.roles (key, name_ar, name_en, description) values
  ('super_admin',   'مدير النظام',        'Super Admin',   'Full access including users, roles and audit log'),
  ('club_manager',  'مدير النادي',        'Club Manager',  'All content and site settings, no user management'),
  ('news_editor',   'محرر الأخبار',       'News Editor',   'News, comments, notifications and polls'),
  ('match_manager', 'مدير المباريات',     'Match Manager', 'Matches, competitions, seasons, standings and match polls'),
  ('team_manager',  'مدير الفريق',        'Team Manager',  'Players, staff, academy and training'),
  ('media_manager', 'مدير الوسائط',       'Media Manager', 'Media library and sponsors');

insert into public.permissions (key, description) values
  ('dashboard.view',        'Open the admin dashboard'),
  ('news.manage',           'Create, edit, schedule and delete news, categories and tags'),
  ('comments.moderate',     'Approve, reject or delete fan comments'),
  ('players.manage',        'Manage players and player tests'),
  ('staff.manage',          'Manage technical and administrative staff'),
  ('matches.manage',        'Manage matches, lineups, events and statistics'),
  ('competitions.manage',   'Manage seasons, competitions, teams and standings'),
  ('media.manage',          'Manage the media library'),
  ('sponsors.manage',       'Manage sponsors'),
  ('pages.manage',          'Manage static pages'),
  ('history.manage',        'Manage history, trophies and legends'),
  ('academy.manage',        'Manage academy groups, training and applications'),
  ('polls.manage',          'Manage polls and votes'),
  ('messages.manage',       'Read and process contact messages and subscribers'),
  ('notifications.manage',  'Publish site notifications'),
  ('settings.manage',       'Change site identity, theme, navigation and SEO settings'),
  ('users.manage',          'Invite users and assign roles'),
  ('audit.view',            'Read the audit log');

insert into public.role_permissions (role_key, permission_key)
select 'super_admin', key from public.permissions;

insert into public.role_permissions (role_key, permission_key)
select 'club_manager', key from public.permissions where key not in ('users.manage');

insert into public.role_permissions (role_key, permission_key) values
  ('news_editor', 'dashboard.view'), ('news_editor', 'news.manage'), ('news_editor', 'comments.moderate'),
  ('news_editor', 'notifications.manage'), ('news_editor', 'polls.manage'), ('news_editor', 'pages.manage'),
  ('match_manager', 'dashboard.view'), ('match_manager', 'matches.manage'), ('match_manager', 'competitions.manage'),
  ('match_manager', 'polls.manage'), ('match_manager', 'notifications.manage'),
  ('team_manager', 'dashboard.view'), ('team_manager', 'players.manage'), ('team_manager', 'staff.manage'),
  ('team_manager', 'academy.manage'),
  ('media_manager', 'dashboard.view'), ('media_manager', 'media.manage'), ('media_manager', 'sponsors.manage'),
  ('media_manager', 'history.manage');

-- ---------------------------------------------------------------------
-- Audit trail (automatic for every admin write made through the API)
-- ---------------------------------------------------------------------
create or replace function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_role text := coalesce(current_setting('request.jwt.claim.role', true), (current_setting('request.jwt.claims', true)::jsonb ->> 'role'));
  v_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_row jsonb := coalesce(v_new, v_old);
  v_changed text[];
  v_action text := lower(tg_op);
  v_label text;
begin
  -- Only audit API traffic (authenticated users or the service role); skip migrations / seeds.
  if v_actor is null and coalesce(v_role, '') <> 'service_role' then
    return null;
  end if;

  if tg_op = 'UPDATE' then
    select array_agg(k) into v_changed
    from jsonb_object_keys(v_new) k
    where k not in ('updated_at', 'search_vector') and v_new -> k is distinct from v_old -> k;
    if v_changed is null then
      return null;
    end if;
    if 'deleted_at' = any (v_changed) then
      v_action := case when v_new ->> 'deleted_at' is null then 'restore' else 'soft_delete' end;
    end if;
  end if;

  v_label := coalesce(v_row ->> 'title_ar', v_row ->> 'full_name_ar', v_row ->> 'name_ar', v_row ->> 'name',
                      v_row ->> 'question_ar', v_row ->> 'slug', v_row ->> 'key', v_row ->> 'email');

  insert into public.audit_logs (actor_id, actor_email, action, entity, entity_id, summary, details)
  values (
    v_actor,
    (select email from public.profiles where id = v_actor),
    v_action,
    tg_table_name,
    coalesce(v_row ->> 'id', v_row ->> 'key', v_row ->> 'match_id'),
    left(v_label, 200),
    jsonb_build_object('changed', to_jsonb(v_changed))
  );
  return null;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'role_permissions', 'site_settings', 'teams', 'seasons', 'competitions', 'standings',
    'players', 'staff', 'matches', 'match_lineups', 'match_events', 'match_statistics',
    'news_categories', 'news_tags', 'news', 'comments', 'media', 'academy_groups', 'training_programs',
    'training_sessions', 'player_tests', 'academy_applications', 'history_milestones', 'trophies', 'legends',
    'sponsors', 'pages', 'polls', 'poll_options', 'notifications', 'contact_messages', 'subscribers'
  ] loop
    execute format('create trigger %I after insert or update or delete on public.%I
                    for each row execute function public.audit_row_change()', t || '_audit', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- Automatic site notifications
-- ---------------------------------------------------------------------
create or replace function public.notify_match_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_home record;
  v_away record;
  v_title_ar text;
  v_title_en text;
begin
  if new.deleted_at is not null or new.status is not distinct from old.status then
    return new;
  end if;
  if new.status not in ('live', 'full_time', 'postponed', 'cancelled') then
    return new;
  end if;
  select name_ar, name_en into v_home from public.teams where id = new.home_team_id;
  select name_ar, name_en into v_away from public.teams where id = new.away_team_id;

  if new.status = 'live' then
    v_title_ar := 'انطلقت مباراة ' || v_home.name_ar || ' و' || v_away.name_ar;
    v_title_en := 'Kick-off: ' || v_home.name_en || ' vs ' || v_away.name_en;
  elsif new.status = 'full_time' then
    v_title_ar := 'نهاية المباراة: ' || v_home.name_ar || ' ' || new.home_score || ' - ' || new.away_score || ' ' || v_away.name_ar;
    v_title_en := 'Full time: ' || v_home.name_en || ' ' || new.home_score || ' - ' || new.away_score || ' ' || v_away.name_en;
  elsif new.status = 'postponed' then
    v_title_ar := 'تأجيل مباراة ' || v_home.name_ar || ' و' || v_away.name_ar;
    v_title_en := 'Postponed: ' || v_home.name_en || ' vs ' || v_away.name_en;
  else
    v_title_ar := 'إلغاء مباراة ' || v_home.name_ar || ' و' || v_away.name_ar;
    v_title_en := 'Cancelled: ' || v_home.name_en || ' vs ' || v_away.name_en;
  end if;

  insert into public.notifications (type, title_ar, title_en, link, match_id, is_demo)
  values ('match', v_title_ar, v_title_en, '/matches/' || new.slug, new.id, new.is_demo);
  return new;
end;
$$;
create trigger matches_notify after update of status on public.matches
  for each row execute function public.notify_match_status();

create or replace function public.notify_breaking_news()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'published' and new.is_breaking and new.deleted_at is null
     and (tg_op = 'INSERT' or old.status <> 'published' or not old.is_breaking)
     and not exists (select 1 from public.notifications where news_id = new.id) then
    insert into public.notifications (type, title_ar, title_en, link, news_id, published_at, is_demo)
    values ('news', new.title_ar, new.title_en, '/news/' || new.slug, new.id, new.published_at, new.is_demo);
  end if;
  return new;
end;
$$;
create trigger news_notify after insert or update of status, is_breaking on public.news
  for each row execute function public.notify_breaking_news();

-- ---------------------------------------------------------------------
-- RPC functions
-- ---------------------------------------------------------------------

-- Fixed-window rate limiter shared by all app instances. Server only (service role).
create or replace function public.check_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hits integer;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update
    set hits = case when r.window_start < now() - make_interval(secs => p_window_seconds) then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds) then now() else r.window_start end
  returning hits into v_hits;
  -- opportunistic cleanup
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;
  return v_hits <= p_max;
end;
$$;

-- Vote once per poll per voter fingerprint. Server only (service role).
create or replace function public.cast_vote(p_poll_id uuid, p_option_id uuid, p_voter_hash text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_poll public.polls;
begin
  select * into v_poll from public.polls where id = p_poll_id and deleted_at is null;
  if not found or not v_poll.is_active then
    return 'closed';
  end if;
  if v_poll.opens_at > now() or (v_poll.closes_at is not null and v_poll.closes_at < now()) then
    return 'closed';
  end if;
  if not exists (select 1 from public.poll_options where id = p_option_id and poll_id = p_poll_id) then
    return 'invalid_option';
  end if;
  insert into public.poll_votes (poll_id, option_id, voter_hash) values (p_poll_id, p_option_id, p_voter_hash);
  return 'ok';
exception when unique_violation then
  return 'already_voted';
end;
$$;

-- Aggregated poll results are public; individual votes are not.
create or replace function public.poll_results(p_poll_id uuid)
returns table (option_id uuid, votes bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select o.id, count(v.id)
  from public.poll_options o
  join public.polls p on p.id = o.poll_id and p.deleted_at is null and (p.show_results or public.has_permission('polls.manage'))
  left join public.poll_votes v on v.option_id = o.id
  where o.poll_id = p_poll_id
  group by o.id;
$$;

create or replace function public.increment_news_views(p_news_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.news set views = views + 1
  where id = p_news_id and status = 'published' and deleted_at is null;
$$;

create or replace function public.track_page_view(p_path text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.page_views (day, path, views) values (current_date, left(p_path, 300), 1)
  on conflict (day, path) do update set views = public.page_views.views + 1;
$$;

-- Atomically replace the tags of an article.
create or replace function public.set_news_tags(p_news_id uuid, p_tag_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.has_permission('news.manage') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.news_tag_map where news_id = p_news_id and tag_id <> all (coalesce(p_tag_ids, '{}'));
  insert into public.news_tag_map (news_id, tag_id)
  select p_news_id, unnest(coalesce(p_tag_ids, '{}')) on conflict do nothing;
end;
$$;

-- Ensure only one current season.
create or replace function public.set_current_season(p_season_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.has_permission('competitions.manage') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.seasons set is_current = false where is_current and id <> p_season_id;
  update public.seasons set is_current = true where id = p_season_id;
end;
$$;

-- Delete every row flagged as demo data (run before launch).
create or replace function public.purge_demo_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_counts jsonb := '{}'::jsonb;
  v_n integer;
  t text;
begin
  if not public.has_permission('settings.manage') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  foreach t in array array[
    'notifications', 'polls', 'media', 'news', 'news_tags', 'news_categories', 'matches',
    'competitions', 'seasons', 'players', 'training_sessions', 'training_programs', 'academy_groups', 'staff',
    'history_milestones', 'trophies', 'legends', 'sponsors', 'teams'
  ] loop
    execute format('delete from public.%I where is_demo', t);
    get diagnostics v_n = row_count;
    v_counts := v_counts || jsonb_build_object(t, v_n);
  end loop;
  insert into public.audit_logs (actor_id, actor_email, action, entity, summary, details)
  values (auth.uid(), (select email from public.profiles where id = auth.uid()), 'purge', 'demo_data', 'Demo data purged', v_counts);
  return v_counts;
end;
$$;

create or replace function public.demo_data_present()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.news where is_demo)
      or exists (select 1 from public.matches where is_demo)
      or exists (select 1 from public.players where is_demo);
$$;

-- Function privileges ---------------------------------------------------
revoke execute on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke execute on function public.cast_vote(uuid, uuid, text) from public, anon, authenticated;
revoke execute on function public.increment_news_views(uuid) from public, anon, authenticated;
revoke execute on function public.track_page_view(text) from public, anon, authenticated;
revoke execute on function public.purge_demo_data() from public, anon;
revoke execute on function public.audit_row_change() from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;
grant execute on function public.cast_vote(uuid, uuid, text) to service_role;
grant execute on function public.increment_news_views(uuid) to service_role;
grant execute on function public.track_page_view(text) to service_role;
grant execute on function public.poll_results(uuid) to anon, authenticated;
grant execute on function public.purge_demo_data() to authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'roles', 'permissions', 'role_permissions', 'profiles', 'site_settings', 'teams', 'seasons', 'competitions',
    'standings', 'players', 'staff', 'matches', 'match_lineups', 'match_events', 'match_statistics',
    'news_categories', 'news_tags', 'news', 'news_tag_map', 'comments', 'media', 'academy_groups',
    'training_programs', 'training_sessions', 'player_tests', 'academy_applications', 'history_milestones',
    'trophies', 'legends', 'sponsors', 'pages', 'polls', 'poll_options', 'poll_votes', 'notifications',
    'subscribers', 'contact_messages', 'audit_logs', 'page_views', 'rate_limits'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end;
$$;

-- Helper macro: public read of non-deleted rows + permission-gated management.
create or replace function pg_temp.public_and_managed(p_table text, p_permission text, p_public_filter text)
returns void language plpgsql as $$
begin
  execute format('create policy %I on public.%I for select to anon, authenticated using (%s)',
                 p_table || '_public_read', p_table, p_public_filter);
  execute format('create policy %I on public.%I for all to authenticated using (public.has_permission(%L)) with check (public.has_permission(%L))',
                 p_table || '_manage', p_table, p_permission, p_permission);
end;
$$;

select pg_temp.public_and_managed('teams', 'competitions.manage', 'deleted_at is null');
select pg_temp.public_and_managed('seasons', 'competitions.manage', 'true');
select pg_temp.public_and_managed('competitions', 'competitions.manage', 'deleted_at is null');
select pg_temp.public_and_managed('standings', 'competitions.manage', 'true');
select pg_temp.public_and_managed('players', 'players.manage', 'deleted_at is null');
select pg_temp.public_and_managed('staff', 'staff.manage', 'deleted_at is null');
select pg_temp.public_and_managed('matches', 'matches.manage', 'deleted_at is null');
select pg_temp.public_and_managed('match_lineups', 'matches.manage', 'true');
select pg_temp.public_and_managed('match_events', 'matches.manage', 'true');
select pg_temp.public_and_managed('match_statistics', 'matches.manage', 'true');
select pg_temp.public_and_managed('news_categories', 'news.manage', 'true');
select pg_temp.public_and_managed('news_tags', 'news.manage', 'true');
select pg_temp.public_and_managed('news', 'news.manage', 'deleted_at is null and status = ''published'' and published_at <= now()');
select pg_temp.public_and_managed('news_tag_map', 'news.manage', 'true');
select pg_temp.public_and_managed('comments', 'comments.moderate', 'status = ''approved''');
select pg_temp.public_and_managed('media', 'media.manage', 'deleted_at is null');
select pg_temp.public_and_managed('academy_groups', 'academy.manage', 'deleted_at is null');
select pg_temp.public_and_managed('training_programs', 'academy.manage', 'deleted_at is null');
select pg_temp.public_and_managed('training_sessions', 'academy.manage', 'deleted_at is null and is_public');
select pg_temp.public_and_managed('history_milestones', 'history.manage', 'deleted_at is null');
select pg_temp.public_and_managed('trophies', 'history.manage', 'deleted_at is null');
select pg_temp.public_and_managed('legends', 'history.manage', 'deleted_at is null');
select pg_temp.public_and_managed('sponsors', 'sponsors.manage', 'deleted_at is null and is_active');
select pg_temp.public_and_managed('pages', 'pages.manage', 'deleted_at is null and is_published');
select pg_temp.public_and_managed('polls', 'polls.manage', 'deleted_at is null and is_active and opens_at <= now()');
select pg_temp.public_and_managed('poll_options', 'polls.manage', 'true');
select pg_temp.public_and_managed('notifications', 'notifications.manage', 'published_at <= now()');
select pg_temp.public_and_managed('site_settings', 'settings.manage', 'true');

-- Media editors other than media.manage need to attach media/news to matches, etc.
create policy matches_read_for_editors on public.matches for select to authenticated
  using (public.has_any_permission(array['news.manage', 'media.manage', 'polls.manage']));

-- Internal-only tables (no public read)
create policy player_tests_manage on public.player_tests for all to authenticated
  using (public.has_permission('players.manage')) with check (public.has_permission('players.manage'));
create policy academy_applications_manage on public.academy_applications for all to authenticated
  using (public.has_permission('academy.manage')) with check (public.has_permission('academy.manage'));
create policy contact_messages_manage on public.contact_messages for all to authenticated
  using (public.has_permission('messages.manage')) with check (public.has_permission('messages.manage'));
create policy subscribers_manage on public.subscribers for all to authenticated
  using (public.has_permission('messages.manage')) with check (public.has_permission('messages.manage'));
create policy poll_votes_manage on public.poll_votes for select to authenticated
  using (public.has_permission('polls.manage'));
create policy poll_votes_delete on public.poll_votes for delete to authenticated
  using (public.has_permission('polls.manage'));
create policy audit_logs_read on public.audit_logs for select to authenticated
  using (public.has_permission('audit.view'));
create policy page_views_read on public.page_views for select to authenticated
  using (public.has_permission('dashboard.view'));
-- rate_limits: no policies → only service role.

-- RBAC tables
create policy roles_read on public.roles for select to authenticated using (true);
create policy permissions_read on public.permissions for select to authenticated using (true);
create policy role_permissions_read on public.role_permissions for select to authenticated using (true);
create policy role_permissions_manage on public.role_permissions for all to authenticated
  using (public.has_permission('users.manage')) with check (public.has_permission('users.manage'));

create policy profiles_read_self on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_permission('users.manage') or public.has_permission('audit.view'));
create policy profiles_manage on public.profiles for update to authenticated
  using (public.has_permission('users.manage')) with check (public.has_permission('users.manage'));
create policy profiles_delete on public.profiles for delete to authenticated
  using (public.has_permission('users.manage') and id <> auth.uid());

-- Prevent anyone (even a super admin through the API) from changing their own role or deactivating themselves,
-- and keep at least one active super admin.
create or replace function public.guard_profile_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and new.id = auth.uid()
     and (new.role_key is distinct from old.role_key or new.is_active is distinct from old.is_active) then
    raise exception 'You cannot change your own role or status' using errcode = '42501';
  end if;
  if old.role_key = 'super_admin' and old.is_active
     and (new.role_key is distinct from 'super_admin' or not new.is_active)
     and (select count(*) from public.profiles where role_key = 'super_admin' and is_active) <= 1 then
    raise exception 'At least one active super admin is required' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_changes();

-- ---------------------------------------------------------------------
-- Storage: public "media" bucket, uploads restricted to content managers
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media', 'media', true, 10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'video/mp4', 'video/webm']
)
on conflict (id) do nothing;

create or replace function public.can_upload_media()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_any_permission(array[
    'media.manage', 'news.manage', 'players.manage', 'staff.manage', 'matches.manage', 'competitions.manage',
    'sponsors.manage', 'settings.manage', 'history.manage', 'academy.manage', 'pages.manage'
  ]);
$$;

create policy media_bucket_public_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'media');
create policy media_bucket_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.can_upload_media());
create policy media_bucket_update on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.can_upload_media());
create policy media_bucket_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.has_permission('media.manage'));
