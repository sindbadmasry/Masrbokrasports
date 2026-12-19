-- Admin helpers used by the match manager.

-- Atomically replace one team's lineup for a match (RLS applies: security invoker).
create or replace function public.replace_match_lineup(p_match_id uuid, p_team_id uuid, p_rows jsonb)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not public.has_permission('matches.manage') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.matches m
    where m.id = p_match_id and (m.home_team_id = p_team_id or m.away_team_id = p_team_id)
  ) then
    raise exception 'team is not part of this match' using errcode = '22023';
  end if;

  delete from public.match_lineups where match_id = p_match_id and team_id = p_team_id;

  insert into public.match_lineups (match_id, team_id, player_id, player_name, shirt_number, position_code, slot, is_starter, is_captain, minutes_played, rating)
  select p_match_id, p_team_id,
         nullif(r->>'player_id', '')::uuid,
         nullif(r->>'player_name', ''),
         nullif(r->>'shirt_number', '')::smallint,
         nullif(r->>'position_code', ''),
         nullif(r->>'slot', '')::smallint,
         coalesce((r->>'is_starter')::boolean, false),
         coalesce((r->>'is_captain')::boolean, false),
         nullif(r->>'minutes_played', '')::smallint,
         nullif(r->>'rating', '')::numeric
  from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) r;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.replace_match_lineup(uuid, uuid, jsonb) from public, anon;
grant execute on function public.replace_match_lineup(uuid, uuid, jsonb) to authenticated;

-- Score computed from goal events (own goals count for the opponent).
create or replace function public.match_score_from_events(p_match_id uuid)
returns table (home integer, away integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    count(*) filter (where (e.type in ('goal', 'penalty_goal') and e.team_id = m.home_team_id) or (e.type = 'own_goal' and e.team_id = m.away_team_id))::int,
    count(*) filter (where (e.type in ('goal', 'penalty_goal') and e.team_id = m.away_team_id) or (e.type = 'own_goal' and e.team_id = m.home_team_id))::int
  from public.matches m
  left join public.match_events e on e.match_id = m.id
  where m.id = p_match_id
  group by m.id;
$$;

grant execute on function public.match_score_from_events(uuid) to authenticated;

-- Distinct audited tables (for the audit log filter).
create or replace function public.audit_entities()
returns setof text
language sql
stable
security invoker
set search_path = ''
as $$
  select distinct entity from public.audit_logs order by 1;
$$;
grant execute on function public.audit_entities() to authenticated;
