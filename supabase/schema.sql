-- Indonesian Padel League: tables and access rules.
-- Safe to run more than once. Anyone may read; only accounts listed in
-- public.scorers may write matches. League data is edited in the dashboard.

create table if not exists public.teams (
  id             text primary key,
  name           text not null,
  monogram       text not null,
  primary_color  text not null,
  men_roster     text[] not null default '{}',
  women_roster   text[] not null default '{}',
  official_men   jsonb not null,
  official_women jsonb not null,
  sort           int  not null default 0
);

create table if not exists public.fixtures (
  id           text primary key,
  round        text not null,
  division     text not null check (division in ('IPL - Men', 'IPL - Women')),
  tie_label    text not null,
  home_team_id text not null references public.teams (id),
  away_team_id text not null references public.teams (id),
  sort         int  not null default 0,
  check (home_team_id <> away_team_id)
);

create table if not exists public.results (
  id               text primary key,
  round            text not null,
  division         text not null check (division in ('IPL - Men', 'IPL - Women')),
  tie_label        text not null,
  home_team_id     text not null references public.teams (id),
  home_pair        text not null,
  away_team_id     text not null references public.teams (id),
  away_pair        text not null,
  sets_score_label text not null,
  winner_side      text not null check (winner_side in ('HOME', 'AWAY')),
  sort             int  not null default 0,
  check (home_team_id <> away_team_id)
);

-- One row per scored match; data is the app's MatchRecord, points included.
create table if not exists public.matches (
  id         text primary key,
  data       jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid,
  check (data ->> 'id' = id),
  check (coalesce(jsonb_typeof(data -> 'points'), '') = 'array'),
  check (octet_length(data::text) < 2000000)
);

create table if not exists public.scorers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  note    text
);

create or replace function public.is_scorer() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.scorers where user_id = (select auth.uid())) $$;

create or replace function public.stamp_match() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then new.created_at := old.created_at; else new.created_at := now(); end if;
  new.updated_at := clock_timestamp();
  new.updated_by := auth.uid();
  return new;
end $$;

drop trigger if exists stamp_match on public.matches;
create trigger stamp_match before insert or update on public.matches
  for each row execute function public.stamp_match();

alter table public.teams    enable row level security;
alter table public.fixtures enable row level security;
alter table public.results  enable row level security;
alter table public.matches  enable row level security;
alter table public.scorers  enable row level security;

revoke all on public.teams, public.fixtures, public.results, public.matches, public.scorers
  from anon, authenticated;
grant select on public.teams, public.fixtures, public.results, public.matches to anon, authenticated;
grant insert, update, delete on public.matches to authenticated;

revoke all on function public.is_scorer() from public, anon;
revoke all on function public.stamp_match() from public, anon, authenticated;
grant execute on function public.is_scorer() to authenticated;

drop policy if exists "read teams" on public.teams;
create policy "read teams" on public.teams for select to anon, authenticated using (true);
drop policy if exists "read fixtures" on public.fixtures;
create policy "read fixtures" on public.fixtures for select to anon, authenticated using (true);
drop policy if exists "read results" on public.results;
create policy "read results" on public.results for select to anon, authenticated using (true);
drop policy if exists "read matches" on public.matches;
create policy "read matches" on public.matches for select to anon, authenticated using (true);

drop policy if exists "scorers insert" on public.matches;
create policy "scorers insert" on public.matches for insert to authenticated
  with check ((select public.is_scorer()));
drop policy if exists "scorers update" on public.matches;
create policy "scorers update" on public.matches for update to authenticated
  using ((select public.is_scorer())) with check ((select public.is_scorer()));
drop policy if exists "scorers delete" on public.matches;
create policy "scorers delete" on public.matches for delete to authenticated
  using ((select public.is_scorer()));

-- Make the API see the tables right away.
notify pgrst, 'reload schema';
