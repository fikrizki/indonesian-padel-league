-- Indonesian Padel League: tables and access rules.
-- Safe to run more than once. Results, fixtures and standings come from SkorApp.
--
-- Roles:
--   guest       no account, or an account without a row in public.scorers: SkorApp data only
--   admin       reads and writes the recorded matches, and may drop one that is still being played
--   superadmin  the same, deletes any recorded match, and decides who has which role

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

-- Copy of SkorApp's matches and standings, kept up to date by private.sync_skorapp() below.
create table if not exists public.skorapp (
  id         text primary key,
  data       jsonb not null,
  changed_at timestamptz not null default now(),
  matches_at timestamptz not null default now(),
  checked_at timestamptz not null default now()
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
alter table public.scorers add column if not exists role text not null default 'admin';
alter table public.scorers drop constraint if exists scorers_role_check;
alter table public.scorers add constraint scorers_role_check check (role in ('admin', 'superadmin'));

-- Projects from before roles existed: the first account runs the league.
update public.scorers set role = 'superadmin'
where user_id = (
    select s.user_id from public.scorers s join auth.users u on u.id = s.user_id
    order by u.created_at, u.id limit 1
  )
  and not exists (select 1 from public.scorers where role = 'superadmin');

create or replace function public.my_role() returns text
language sql stable security definer set search_path = ''
as $$ select coalesce((select role from public.scorers where user_id = (select auth.uid())), 'guest') $$;

-- Admin or superadmin: may read and write recorded matches.
create or replace function public.is_scorer() returns boolean
language sql stable security definer set search_path = ''
as $$ select public.my_role() <> 'guest' $$;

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
alter table public.skorapp  enable row level security;
alter table public.matches  enable row level security;
alter table public.scorers  enable row level security;

revoke all on public.teams, public.skorapp, public.matches, public.scorers
  from anon, authenticated;
-- Guests may ask for matches but no policy below lets them see one, so they get an empty list.
grant select on public.teams, public.skorapp, public.matches to anon, authenticated;
grant insert, update, delete on public.matches to authenticated;

revoke all on function public.is_scorer(), public.my_role() from public, anon;
revoke all on function public.stamp_match() from public, anon, authenticated;
grant execute on function public.is_scorer(), public.my_role() to authenticated;

drop policy if exists "read teams" on public.teams;
create policy "read teams" on public.teams for select to anon, authenticated using (true);
drop policy if exists "read skorapp" on public.skorapp;
create policy "read skorapp" on public.skorapp for select to anon, authenticated using (true);
drop policy if exists "read matches" on public.matches;
create policy "read matches" on public.matches for select to authenticated
  using ((select public.is_scorer()));

drop policy if exists "scorers insert" on public.matches;
create policy "scorers insert" on public.matches for insert to authenticated
  with check ((select public.is_scorer()));
drop policy if exists "scorers update" on public.matches;
create policy "scorers update" on public.matches for update to authenticated
  using ((select public.is_scorer())) with check ((select public.is_scorer()));
drop policy if exists "scorers delete" on public.matches;
create policy "scorers delete" on public.matches for delete to authenticated
  using (
    (select public.my_role()) = 'superadmin'
    or ((select public.is_scorer()) and data ->> 'status' = 'LIVE')
  );

-- ---------- Users and roles ----------
create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Gives, changes or (with 'guest') takes away a role. Someone must always be left who can do this.
create or replace function private.set_role(member uuid, new_role text) returns void
language plpgsql set search_path = ''
as $$
begin
  lock table public.scorers in share row exclusive mode;
  if new_role = 'guest' then
    delete from public.scorers where user_id = member;
  else
    insert into public.scorers (user_id, role) values (member, new_role)
    on conflict (user_id) do update set role = excluded.role;
  end if;
  if not exists (select 1 from public.scorers where role = 'superadmin') then
    raise exception 'last-superadmin';
  end if;
end $$;

-- Accounts are made here rather than by signing up, because Supabase's own mail service only
-- delivers confirmation mails to the project's team. An address that already has an account always
-- gets the new password: anyone can sign up with someone else's address and wait for it to be let in.
create or replace function private.save_account(new_email text, new_password text, new_role text) returns uuid
language plpgsql set search_path = ''
as $$
declare
  mail   text := lower(trim(new_email));
  member uuid;
  hash   text;
begin
  if mail !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then raise exception 'bad-email'; end if;
  -- bcrypt ignores everything after 72 bytes.
  if length(new_password) < 8 or octet_length(new_password) > 72 or new_password is null then
    raise exception 'bad-password';
  end if;
  hash := extensions.crypt(new_password, extensions.gen_salt('bf', 10));

  select id into member from auth.users where lower(email) = mail order by created_at limit 1;
  if member is null then
    member := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', member, 'authenticated', 'authenticated', mail, hash, now(),
      '{"provider": "email", "providers": ["email"]}', '{}', now(), now(), '', '', '', ''
    );
    insert into auth.identities (id, user_id, provider_id, provider, identity_data, created_at, updated_at)
    values (
      gen_random_uuid(), member, member::text, 'email',
      jsonb_build_object('sub', member, 'email', mail, 'email_verified', true, 'phone_verified', false),
      now(), now()
    );
  else
    update auth.users
    set encrypted_password = hash, email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now()
    where id = member;
    delete from auth.sessions where user_id = member and user_id is distinct from auth.uid();
  end if;
  perform private.set_role(member, new_role);
  return member;
end $$;

create or replace function private.require_superadmin() returns void
language plpgsql stable set search_path = ''
as $$
begin
  if public.my_role() <> 'superadmin' then
    raise exception 'superadmin only' using errcode = '42501';
  end if;
end $$;

create or replace function public.list_members()
returns table (user_id uuid, email text, role text, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_superadmin();
  return query
    select s.user_id, u.email::text, s.role, u.last_sign_in_at
    from public.scorers s join auth.users u on u.id = s.user_id
    order by s.role desc, u.email;
end $$;

create or replace function public.save_member(new_email text, new_password text, new_role text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_superadmin();
  perform private.save_account(new_email, new_password, new_role);
end $$;

create or replace function public.set_member_role(member uuid, new_role text) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_superadmin();
  perform private.set_role(member, new_role);
end $$;

revoke all on function
  private.set_role(uuid, text), private.save_account(text, text, text), private.require_superadmin(),
  public.list_members(), public.save_member(text, text, text), public.set_member_role(uuid, text)
  from public, anon, authenticated;
grant execute on function
  public.list_members(), public.save_member(text, text, text), public.set_member_role(uuid, text)
  to authenticated;

-- ---------- SkorApp ----------
-- SkorApp does not let other websites read its data in the browser, so the database fetches it.
create extension if not exists http with schema extensions;
create extension if not exists pg_cron;

-- The http extension looks up its own types by name, so its schema has to be on the path.
create or replace function private.skorapp_get(path text) returns jsonb
language plpgsql set search_path = extensions
as $$
declare
  res record;
begin
  select status, content into res from extensions.http_get('https://event.skorapp.id/api/' || path);
  if res.status is distinct from 200 then
    raise exception 'SkorApp answered % for %', res.status, path;
  end if;
  return res.content::jsonb;
end $$;

-- Any problem raises an error, which leaves the last good copy in place.
create or replace function private.sync_skorapp(force boolean default false) returns text
language plpgsql set search_path = ''
as $$
declare
  cur       public.skorapp;
  standings jsonb;
  raw       jsonb;
  compact   jsonb;
begin
  begin
    perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '20000');
  exception when others then
    null; -- Older versions name this option differently; their default limit is enough.
  end;

  standings := jsonb_build_object(
    'IPL - Men', private.skorapp_get('games/322974/squad-battle-leaderboard'),
    'IPL - Women', private.skorapp_get('games/328687/squad-battle-leaderboard')
  );
  if coalesce(jsonb_array_length(standings -> 'IPL - Men'), 0) = 0
    or coalesce(jsonb_array_length(standings -> 'IPL - Women'), 0) = 0 then
    raise exception 'SkorApp sent empty standings';
  end if;

  -- The standings move with every finished match, so the large match list is only
  -- fetched when they change, and every half hour to pick up corrections.
  select * into cur from public.skorapp where id = 'ipl';
  if found and not force and cur.data -> 'standings' = standings
    and cur.matches_at > now() - interval '30 minutes' then
    update public.skorapp set checked_at = now() where id = 'ipl';
    return 'unchanged';
  end if;

  raw := private.skorapp_get('matches?event_id=1812e3a4-ab09-42cf-abb2-d465a7065a04&limit=1000&offset=0');
  if jsonb_typeof(raw) <> 'array' or jsonb_array_length(raw) = 0
    or jsonb_array_length(raw) < (raw -> 0 ->> 'total_count')::int then
    raise exception 'SkorApp sent an incomplete match list';
  end if;

  select jsonb_agg(
    jsonb_build_object(
      'id', m -> 'id',
      'game', m -> 'game_id',
      'division', m -> 'game_name',
      'round', m -> 'round_number',
      'roundName', m -> 'round_name',
      'tie', m -> 'court_name',
      'finished', m ->> 'status' = 'finished',
      'home', m -> 'team_a_participants' -> 0 -> 'name',
      'away', m -> 'team_b_participants' -> 0 -> 'name',
      'homePair', jsonb_path_query_array(m, '$.team_a_lineup[*].name'),
      'awayPair', jsonb_path_query_array(m, '$.team_b_lineup[*].name'),
      'homeSets', m -> 'team_a_score',
      'awaySets', m -> 'team_b_score',
      'sets', (
        select coalesce(
          jsonb_agg(jsonb_build_array(s -> 'team_a' -> 'score', s -> 'team_b' -> 'score') order by (s ->> 'set_number')::int),
          '[]'::jsonb
        )
        from jsonb_path_query(m, '$.sets[*]') s
        where jsonb_typeof(s) = 'object'
      )
    )
    order by (m ->> 'round_number')::int, (m ->> 'id')::bigint
  )
  into compact
  from jsonb_array_elements(raw) m;

  insert into public.skorapp as s (id, data)
  values ('ipl', jsonb_build_object('standings', standings, 'matches', compact))
  on conflict (id) do update set
    changed_at = case when s.data is distinct from excluded.data then now() else s.changed_at end,
    matches_at = now(),
    checked_at = now(),
    data = excluded.data;
  return 'updated';
end $$;

revoke all on function private.skorapp_get(text), private.sync_skorapp(boolean) from public, anon, authenticated;

select cron.schedule('skorapp-sync', '*/2 * * * *', 'select private.sync_skorapp()');
select cron.schedule('skorapp-log-cleanup', '17 3 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '2 days'$$);

-- Make the API see the tables right away.
notify pgrst, 'reload schema';
