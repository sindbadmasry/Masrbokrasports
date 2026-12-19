-- =====================================================================
-- FOOTBALL SPORTS MEDIA PLATFORM — core schema
-- Conventions:
--   * bilingual text columns use the suffixes _ar / _en
--   * every content table has created_at / updated_at
--   * content tables support soft delete through deleted_at
--   * is_demo marks sample rows that can be purged before launch
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------
create type public.player_position as enum ('GK', 'DF', 'MF', 'FW');
create type public.player_status as enum ('active', 'injured', 'suspended', 'unregistered');
create type public.match_status as enum ('scheduled', 'live', 'half_time', 'full_time', 'postponed', 'cancelled');
create type public.match_event_type as enum (
  'kickoff', 'goal', 'own_goal', 'penalty_goal', 'penalty_missed',
  'yellow_card', 'second_yellow', 'red_card', 'substitution',
  'half_time', 'second_half', 'full_time', 'var', 'injury', 'note'
);
create type public.news_status as enum ('draft', 'published', 'archived');
create type public.media_type as enum ('image', 'video');
create type public.media_category as enum (
  'match_photos', 'training_photos', 'player_photos', 'competition_photos',
  'videos', 'goals', 'highlights', 'interviews', 'press_conferences', 'history'
);
create type public.media_provider as enum ('upload', 'youtube', 'external');
create type public.comment_status as enum ('pending', 'approved', 'rejected', 'spam');
create type public.staff_role as enum (
  'head_coach', 'assistant_coach', 'goalkeeper_coach', 'fitness_coach',
  'team_manager', 'medical', 'media_officer', 'analyst', 'board', 'other'
);
create type public.competition_type as enum ('league', 'cup', 'super_cup', 'friendly', 'continental');
create type public.poll_type as enum ('general', 'man_of_the_match', 'player_of_the_month', 'goal_of_the_month');
create type public.request_status as enum ('new', 'in_review', 'accepted', 'rejected', 'closed');

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- RBAC: roles, permissions, profiles
-- (auth.users is the "users" table; profiles extends it 1:1)
-- ---------------------------------------------------------------------
create table public.roles (
  key text primary key check (key ~ '^[a-z_]+$'),
  name_ar text not null,
  name_en text not null,
  description text,
  created_at timestamptz not null default now()
);

create table public.permissions (
  key text primary key check (key ~ '^[a-z_]+\.[a-z_]+$'),
  description text not null,
  created_at timestamptz not null default now()
);

create table public.role_permissions (
  role_key text not null references public.roles(key) on delete cascade,
  permission_key text not null references public.permissions(key) on delete cascade,
  primary key (role_key, permission_key)
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  role_key text references public.roles(key) on delete set null,
  is_active boolean not null default true,
  last_sign_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_role_idx on public.profiles(role_key);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create a profile (with no role = no admin access) for every new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.has_permission(p_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles pr
    join public.role_permissions rp on rp.role_key = pr.role_key
    where pr.id = auth.uid()
      and pr.is_active
      and rp.permission_key = p_permission
  );
$$;

create or replace function public.has_any_permission(p_permissions text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles pr
    join public.role_permissions rp on rp.role_key = pr.role_key
    where pr.id = auth.uid()
      and pr.is_active
      and rp.permission_key = any (p_permissions)
  );
$$;

create or replace function public.my_permissions()
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select rp.permission_key
  from public.profiles pr
  join public.role_permissions rp on rp.role_key = pr.role_key
  where pr.id = auth.uid() and pr.is_active;
$$;

-- ---------------------------------------------------------------------
-- Site settings (key / jsonb value)
-- ---------------------------------------------------------------------
create table public.site_settings (
  key text primary key check (key ~ '^[a-z_]+$'),
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Teams, seasons, competitions, standings participation
-- ---------------------------------------------------------------------
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_en text not null,
  short_name text check (char_length(short_name) <= 5),
  logo_url text,
  city text,
  stadium text,
  founded_year smallint check (founded_year between 1850 and 2100),
  is_own_club boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create unique index teams_single_own_club on public.teams (is_own_club) where is_own_club and deleted_at is null;
create trigger teams_updated_at before update on public.teams
  for each row execute function public.set_updated_at();

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  start_date date not null,
  end_date date not null,
  is_current boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date > start_date)
);
create unique index seasons_single_current on public.seasons (is_current) where is_current;
create trigger seasons_updated_at before update on public.seasons
  for each row execute function public.set_updated_at();

create table public.competitions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  season_id uuid not null references public.seasons(id) on delete restrict,
  name_ar text not null,
  name_en text not null,
  type public.competition_type not null default 'league',
  logo_url text,
  rounds_count smallint check (rounds_count between 1 and 100),
  points_win smallint not null default 3,
  points_draw smallint not null default 1,
  points_loss smallint not null default 0,
  tiebreakers text[] not null default array['goal_difference', 'goals_for', 'head_to_head', 'wins'],
  show_standings boolean not null default true,
  description_ar text,
  description_en text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (tiebreakers <@ array['goal_difference', 'goals_for', 'goals_against', 'head_to_head', 'wins', 'away_goals', 'fair_play']::text[])
);
create index competitions_season_idx on public.competitions(season_id);
create trigger competitions_updated_at before update on public.competitions
  for each row execute function public.set_updated_at();

-- Teams participating in a competition (+ manual point adjustments).
-- Table figures (played, won, points...) are always computed from match results.
create table public.standings (
  competition_id uuid not null references public.competitions(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  group_name text,
  points_adjustment smallint not null default 0,
  adjustment_note text,
  created_at timestamptz not null default now(),
  primary key (competition_id, team_id)
);
create index standings_team_idx on public.standings(team_id);

-- ---------------------------------------------------------------------
-- Players & staff
-- ---------------------------------------------------------------------
create table public.players (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  team_id uuid references public.teams(id) on delete set null,
  full_name_ar text not null,
  full_name_en text not null,
  short_name_ar text,
  short_name_en text,
  photo_url text,
  shirt_number smallint check (shirt_number between 1 and 99),
  position public.player_position not null,
  detailed_position text,
  birth_date date,
  nationality text,
  height_cm smallint check (height_cm between 120 and 230),
  weight_kg smallint check (weight_kg between 35 and 150),
  preferred_foot text check (preferred_foot in ('left', 'right', 'both')),
  joined_at date,
  status public.player_status not null default 'active',
  bio_ar text,
  bio_en text,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index players_team_idx on public.players(team_id) where deleted_at is null;
create unique index players_team_shirt_unique on public.players(team_id, shirt_number)
  where deleted_at is null and shirt_number is not null and status <> 'unregistered';
create trigger players_updated_at before update on public.players
  for each row execute function public.set_updated_at();

create table public.staff (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  full_name_ar text not null,
  full_name_en text not null,
  role public.staff_role not null,
  title_ar text,
  title_en text,
  photo_url text,
  nationality text,
  birth_date date,
  joined_at date,
  bio_ar text,
  bio_en text,
  sort_order integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create trigger staff_updated_at before update on public.staff
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Matches
-- ---------------------------------------------------------------------
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  competition_id uuid not null references public.competitions(id) on delete restrict,
  round text,
  home_team_id uuid not null references public.teams(id) on delete restrict,
  away_team_id uuid not null references public.teams(id) on delete restrict,
  kickoff_at timestamptz not null,
  venue text,
  referee text,
  attendance integer check (attendance >= 0),
  status public.match_status not null default 'scheduled',
  live_minute smallint check (live_minute between 0 and 150),
  home_score smallint check (home_score >= 0),
  away_score smallint check (away_score >= 0),
  home_penalties smallint check (home_penalties >= 0),
  away_penalties smallint check (away_penalties >= 0),
  home_formation text check (home_formation in ('4-4-2', '4-3-3', '4-2-3-1', '3-5-2', '5-3-2')),
  away_formation text check (away_formation in ('4-4-2', '4-3-3', '4-2-3-1', '3-5-2', '5-3-2')),
  home_coach text,
  away_coach text,
  highlights_url text,
  stream_url text,
  report_ar text,
  report_en text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (home_team_id <> away_team_id),
  check (status not in ('full_time') or (home_score is not null and away_score is not null))
);
create index matches_kickoff_idx on public.matches(kickoff_at) where deleted_at is null;
create index matches_competition_idx on public.matches(competition_id) where deleted_at is null;
create index matches_home_idx on public.matches(home_team_id);
create index matches_away_idx on public.matches(away_team_id);
create index matches_status_idx on public.matches(status) where deleted_at is null;
create trigger matches_updated_at before update on public.matches
  for each row execute function public.set_updated_at();

create table public.match_lineups (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  player_id uuid references public.players(id) on delete set null,
  player_name text,
  shirt_number smallint check (shirt_number between 1 and 99),
  position_code text,
  slot smallint check (slot between 0 and 10),
  is_starter boolean not null default true,
  is_captain boolean not null default false,
  minutes_played smallint check (minutes_played between 0 and 150),
  rating numeric(3, 1) check (rating between 0 and 10),
  created_at timestamptz not null default now(),
  check (player_id is not null or player_name is not null)
);
create index match_lineups_match_idx on public.match_lineups(match_id);
create index match_lineups_player_idx on public.match_lineups(player_id);
create unique index match_lineups_player_unique on public.match_lineups(match_id, player_id) where player_id is not null;
create unique index match_lineups_slot_unique on public.match_lineups(match_id, team_id, slot) where is_starter and slot is not null;

create table public.match_events (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  team_id uuid references public.teams(id) on delete cascade,
  type public.match_event_type not null,
  minute smallint not null check (minute between 0 and 150),
  extra_minute smallint check (extra_minute between 0 and 30),
  player_id uuid references public.players(id) on delete set null,
  player_name text,
  related_player_id uuid references public.players(id) on delete set null,
  related_player_name text,
  detail_ar text,
  detail_en text,
  created_at timestamptz not null default now()
);
create index match_events_match_idx on public.match_events(match_id, minute);
create index match_events_player_idx on public.match_events(player_id);
create index match_events_related_idx on public.match_events(related_player_id);

create table public.match_statistics (
  match_id uuid not null references public.matches(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  possession smallint check (possession between 0 and 100),
  shots smallint check (shots >= 0),
  shots_on_target smallint check (shots_on_target >= 0),
  corners smallint check (corners >= 0),
  fouls smallint check (fouls >= 0),
  passes smallint check (passes >= 0),
  pass_accuracy smallint check (pass_accuracy between 0 and 100),
  yellow_cards smallint check (yellow_cards >= 0),
  red_cards smallint check (red_cards >= 0),
  offsides smallint check (offsides >= 0),
  updated_at timestamptz not null default now(),
  primary key (match_id, team_id),
  check (shots_on_target is null or shots is null or shots_on_target <= shots)
);
create trigger match_statistics_updated_at before update on public.match_statistics
  for each row execute function public.set_updated_at();

-- Player statistics are DERIVED (no duplicated data): appearances/minutes/rating
-- from lineups, goals/assists/cards from events.
create view public.player_statistics
with (security_invoker = on) as
with played as (
  select l.player_id, m.competition_id, m.id as match_id, l.is_starter, l.minutes_played, l.rating
  from public.match_lineups l
  join public.matches m on m.id = l.match_id
  where l.player_id is not null
    and m.deleted_at is null
    and m.status in ('live', 'half_time', 'full_time')
),
apps as (
  select player_id, competition_id,
    count(*) filter (where is_starter or coalesce(minutes_played, 0) > 0) as appearances,
    count(*) filter (where is_starter) as starts,
    coalesce(sum(minutes_played), 0)::int as minutes,
    round(avg(rating), 2) as avg_rating
  from played
  group by player_id, competition_id
),
ev as (
  select e.player_id, e.related_player_id, e.type, m.competition_id
  from public.match_events e
  join public.matches m on m.id = e.match_id
  where m.deleted_at is null and m.status in ('live', 'half_time', 'full_time')
),
scored as (
  select player_id, competition_id,
    count(*) filter (where type in ('goal', 'penalty_goal')) as goals,
    count(*) filter (where type = 'penalty_goal') as penalty_goals,
    count(*) filter (where type in ('yellow_card', 'second_yellow')) as yellow_cards,
    count(*) filter (where type in ('red_card', 'second_yellow')) as red_cards
  from ev where player_id is not null
  group by player_id, competition_id
),
assisted as (
  select related_player_id as player_id, competition_id, count(*) as assists
  from ev where related_player_id is not null and type in ('goal', 'penalty_goal')
  group by related_player_id, competition_id
),
keys as (
  select player_id, competition_id from apps
  union select player_id, competition_id from scored
  union select player_id, competition_id from assisted
)
select
  k.player_id,
  k.competition_id,
  c.season_id,
  coalesce(a.appearances, 0)::int as appearances,
  coalesce(a.starts, 0)::int as starts,
  coalesce(a.minutes, 0)::int as minutes,
  coalesce(s.goals, 0)::int as goals,
  coalesce(s.penalty_goals, 0)::int as penalty_goals,
  coalesce(x.assists, 0)::int as assists,
  coalesce(s.yellow_cards, 0)::int as yellow_cards,
  coalesce(s.red_cards, 0)::int as red_cards,
  a.avg_rating
from keys k
join public.competitions c on c.id = k.competition_id
left join apps a on a.player_id = k.player_id and a.competition_id = k.competition_id
left join scored s on s.player_id = k.player_id and s.competition_id = k.competition_id
left join assisted x on x.player_id = k.player_id and x.competition_id = k.competition_id;

-- ---------------------------------------------------------------------
-- News
-- ---------------------------------------------------------------------
create table public.news_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_ar text not null,
  name_en text not null,
  color text check (color ~ '^#[0-9a-fA-F]{6}$'),
  sort_order integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger news_categories_updated_at before update on public.news_categories
  for each row execute function public.set_updated_at();

create table public.news_tags (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_ar text not null,
  name_en text not null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.news (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title_ar text not null,
  title_en text,
  excerpt_ar text,
  excerpt_en text,
  content_ar text,
  content_en text,
  cover_url text,
  cover_alt text,
  video_url text,
  category_id uuid references public.news_categories(id) on delete set null,
  author_id uuid references auth.users(id) on delete set null,
  author_name text,
  match_id uuid references public.matches(id) on delete set null,
  status public.news_status not null default 'draft',
  published_at timestamptz,
  is_breaking boolean not null default false,
  is_featured boolean not null default false,
  allow_comments boolean not null default true,
  views integer not null default 0,
  seo_title text,
  seo_description text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  search_vector tsvector generated always as (
    to_tsvector('simple',
      coalesce(title_ar, '') || ' ' || coalesce(title_en, '') || ' ' ||
      coalesce(excerpt_ar, '') || ' ' || coalesce(excerpt_en, ''))
  ) stored,
  check (status <> 'published' or published_at is not null)
);
create index news_published_idx on public.news(published_at desc) where deleted_at is null and status = 'published';
create index news_category_idx on public.news(category_id);
create index news_search_idx on public.news using gin(search_vector);
create trigger news_updated_at before update on public.news
  for each row execute function public.set_updated_at();

create table public.news_tag_map (
  news_id uuid not null references public.news(id) on delete cascade,
  tag_id uuid not null references public.news_tags(id) on delete cascade,
  primary key (news_id, tag_id)
);
create index news_tag_map_tag_idx on public.news_tag_map(tag_id);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  news_id uuid not null references public.news(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 2 and 60),
  body text not null check (char_length(body) between 2 and 1500),
  status public.comment_status not null default 'pending',
  client_hash text,
  created_at timestamptz not null default now(),
  moderated_at timestamptz,
  moderated_by uuid references auth.users(id) on delete set null
);
create index comments_news_idx on public.comments(news_id, created_at) where status = 'approved';
create index comments_status_idx on public.comments(status, created_at);

-- ---------------------------------------------------------------------
-- Media library
-- ---------------------------------------------------------------------
create table public.media (
  id uuid primary key default gen_random_uuid(),
  type public.media_type not null,
  category public.media_category not null,
  provider public.media_provider not null default 'upload',
  title_ar text not null,
  title_en text,
  description_ar text,
  description_en text,
  url text not null,
  storage_path text,
  thumbnail_url text,
  season_id uuid references public.seasons(id) on delete set null,
  match_id uuid references public.matches(id) on delete set null,
  player_id uuid references public.players(id) on delete set null,
  taken_at date,
  is_featured boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index media_category_idx on public.media(category, created_at desc) where deleted_at is null;
create index media_match_idx on public.media(match_id);
create index media_season_idx on public.media(season_id);
create trigger media_updated_at before update on public.media
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Academy & training
-- ---------------------------------------------------------------------
create table public.academy_groups (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_ar text not null,
  name_en text not null,
  birth_year_from smallint,
  birth_year_to smallint,
  coach_staff_id uuid references public.staff(id) on delete set null,
  schedule_ar text,
  schedule_en text,
  description_ar text,
  description_en text,
  accepting_applications boolean not null default true,
  sort_order integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create trigger academy_groups_updated_at before update on public.academy_groups
  for each row execute function public.set_updated_at();

create table public.training_programs (
  id uuid primary key default gen_random_uuid(),
  title_ar text not null,
  title_en text,
  phase text not null check (phase in ('pre_season', 'in_season', 'transition', 'rehab', 'academy')),
  description_ar text,
  description_en text,
  starts_on date,
  ends_on date,
  sort_order integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create trigger training_programs_updated_at before update on public.training_programs
  for each row execute function public.set_updated_at();

create table public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  title_ar text not null,
  title_en text,
  session_type text not null check (session_type in ('tactical', 'technical', 'physical', 'recovery', 'testing', 'match_prep', 'goalkeeping')),
  academy_group_id uuid references public.academy_groups(id) on delete cascade,
  program_id uuid references public.training_programs(id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  location text,
  notes_ar text,
  notes_en text,
  is_public boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (ends_at > starts_at)
);
create index training_sessions_starts_idx on public.training_sessions(starts_at) where deleted_at is null;
create trigger training_sessions_updated_at before update on public.training_sessions
  for each row execute function public.set_updated_at();

-- Fitness / medical tests (internal, never public)
create table public.player_tests (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  test_date date not null,
  test_type text not null,
  value numeric(10, 2) not null,
  unit text,
  notes text,
  created_at timestamptz not null default now()
);
create index player_tests_player_idx on public.player_tests(player_id, test_date desc);

create table public.academy_applications (
  id uuid primary key default gen_random_uuid(),
  academy_group_id uuid references public.academy_groups(id) on delete set null,
  player_name text not null check (char_length(player_name) between 3 and 100),
  birth_date date not null,
  guardian_name text not null check (char_length(guardian_name) between 3 and 100),
  phone text not null check (phone ~ '^[0-9+()\s-]{7,20}$'),
  email text,
  preferred_position text,
  current_club text,
  notes text check (char_length(notes) <= 1000),
  status public.request_status not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger academy_applications_updated_at before update on public.academy_applications
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- History & achievements
-- ---------------------------------------------------------------------
create table public.history_milestones (
  id uuid primary key default gen_random_uuid(),
  year smallint not null check (year between 1850 and 2100),
  title_ar text not null,
  title_en text,
  description_ar text,
  description_en text,
  image_url text,
  sort_order integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create trigger history_milestones_updated_at before update on public.history_milestones
  for each row execute function public.set_updated_at();

create table public.trophies (
  id uuid primary key default gen_random_uuid(),
  title_ar text not null,
  title_en text,
  seasons text[] not null default '{}',
  image_url text,
  description_ar text,
  description_en text,
  sort_order integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create trigger trophies_updated_at before update on public.trophies
  for each row execute function public.set_updated_at();

create table public.legends (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_en text,
  role_ar text,
  role_en text,
  era text,
  bio_ar text,
  bio_en text,
  photo_url text,
  sort_order integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create trigger legends_updated_at before update on public.legends
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Sponsors, static pages
-- ---------------------------------------------------------------------
create table public.sponsors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  website_url text,
  tier text not null default 'partner' check (tier in ('main', 'official', 'partner', 'supplier')),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create trigger sponsors_updated_at before update on public.sponsors
  for each row execute function public.set_updated_at();

create table public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title_ar text not null,
  title_en text,
  content_ar text,
  content_en text,
  is_published boolean not null default true,
  show_in_footer boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create trigger pages_updated_at before update on public.pages
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Fan engagement
-- ---------------------------------------------------------------------
create table public.polls (
  id uuid primary key default gen_random_uuid(),
  type public.poll_type not null default 'general',
  question_ar text not null,
  question_en text,
  match_id uuid references public.matches(id) on delete cascade,
  opens_at timestamptz not null default now(),
  closes_at timestamptz,
  is_active boolean not null default true,
  show_results boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (closes_at is null or closes_at > opens_at)
);
create trigger polls_updated_at before update on public.polls
  for each row execute function public.set_updated_at();

create table public.poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  label_ar text,
  label_en text,
  player_id uuid references public.players(id) on delete cascade,
  sort_order integer not null default 0,
  check (label_ar is not null or player_id is not null)
);
create index poll_options_poll_idx on public.poll_options(poll_id);

create table public.poll_votes (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls(id) on delete cascade,
  option_id uuid not null references public.poll_options(id) on delete cascade,
  voter_hash text not null,
  created_at timestamptz not null default now(),
  unique (poll_id, voter_hash)
);
create index poll_votes_option_idx on public.poll_votes(option_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('news', 'match', 'general')),
  title_ar text not null,
  title_en text,
  body_ar text,
  body_en text,
  link text,
  news_id uuid references public.news(id) on delete cascade,
  match_id uuid references public.matches(id) on delete cascade,
  published_at timestamptz not null default now(),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index notifications_published_idx on public.notifications(published_at desc);

create table public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  locale text not null default 'ar' check (locale in ('ar', 'en')),
  topics text[] not null default array['news', 'matches'],
  unsubscribe_token uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text,
  subject text not null check (char_length(subject) between 2 and 150),
  message text not null check (char_length(message) between 10 and 3000),
  status public.request_status not null default 'new',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger contact_messages_updated_at before update on public.contact_messages
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Operations: audit log, page views, rate limits
-- ---------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  actor_email text,
  action text not null,
  entity text not null,
  entity_id text,
  summary text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs(created_at desc);
create index audit_logs_entity_idx on public.audit_logs(entity, entity_id);
create index audit_logs_actor_idx on public.audit_logs(actor_id);

create table public.page_views (
  day date not null default current_date,
  path text not null check (char_length(path) <= 300),
  views integer not null default 0,
  primary key (day, path)
);

create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 0
);
