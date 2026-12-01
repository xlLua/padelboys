-- Accounts: Google sign-in through Supabase Auth replaces "pick who you are on
-- this device". Every player row now belongs to exactly one auth user, the
-- roster is whoever has signed up, and the database (not the UI) decides what
-- each signed-in player may do. The anon key on its own can read or write
-- nothing.
--
--   * Signing up: create_player() makes your own player row. The first account
--     ever created becomes the admin.
--   * Acting as yourself only: join/leave nights, rename, avatar, push devices.
--   * Group actions any player may do: plan a night, shuffle, log/delete sets,
--     finish a night (same trust model as before, just behind a login).
--   * Admin only, now enforced here instead of a client-side password:
--     delete a night, change a night's time, backfill a finished night.

-- ── Players belong to accounts ──────────────────────────────────────────────

alter table players add column user_id uuid unique references auth.users(id) on delete cascade;
alter table players add column is_admin boolean not null default false;

-- The six seeded placeholder players have no account and nobody can ever log
-- in as them. On a fresh project nothing references them yet, so they go.
-- On a database with history, night_players/game_nights still reference them
-- and this fails loudly instead of silently dropping anyone's record.
delete from players where user_id is null;

alter table players alter column user_id set not null;

-- The UI has always allowed 9-character usernames (sanitizeUsername) but the
-- original check stopped at 6, so a longer rename failed as "NAME TAKEN".
alter table players drop constraint players_name_check;
alter table players add constraint players_name_check check (name ~ '^[A-Z0-9]{1,9}$');

-- At most one admin, ever.
create unique index players_single_admin on players (is_admin) where is_admin;

-- ── Who is calling ──────────────────────────────────────────────────────────
-- security definer so policies on players itself can call them without
-- recursing through players' own RLS.

create function current_player_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from players where user_id = auth.uid()
$$;

create function current_player_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from players where user_id = auth.uid()), false)
$$;

revoke execute on function current_player_id() from public, anon;
revoke execute on function current_player_is_admin() from public, anon;
grant execute on function current_player_id() to authenticated;
grant execute on function current_player_is_admin() to authenticated;

-- ── Sign-up ─────────────────────────────────────────────────────────────────

create function create_player(p_name text) returns players
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  accents text[] := array['#ffb03a', '#ff4d8d', '#7fd4e8', '#0f7f74', '#b18ad1', '#ffe9cf', '#ffd23a', '#8a5ad8'];
  accent text := accents[1 + floor(random() * array_length(accents, 1))::int];
  result players;
begin
  if uid is null then
    raise exception 'sign in before creating a player' using errcode = '42501';
  end if;

  -- Serialize sign-ups so two people racing on a fresh project can't both
  -- become admin or take the same sort_order.
  lock table players in share row exclusive mode;

  select * into result from players where user_id = uid;
  if found then
    return result;
  end if;

  insert into players (user_id, name, hair, skin, shirt, species, accent, sort_order, is_admin)
  values (
    uid,
    p_name,
    '#3a2a1d', '#e0a878', accent, 'human', accent,
    coalesce((select max(sort_order) from players), -1) + 1,
    not exists (select 1 from players where is_admin)
  )
  returning * into result;

  return result;
end;
$$;

revoke execute on function create_player(text) from public, anon;
grant execute on function create_player(text) to authenticated;

-- ── Triggers no longer need broad grants ────────────────────────────────────
-- The cap trigger's row lock used to need a table-wide UPDATE grant on
-- game_nights (see fix_night_player_join_permission.sql), which let any client
-- rewrite any column. Running both roster triggers as their owner removes that
-- need, so the grants below can stay column-scoped.

alter function enforce_night_player_cap() security definer set search_path = public;
alter function reset_night_schedule() security definer set search_path = public;

-- Changing when a night happens is an admin action. Row-level policies can't
-- tell columns apart, so this guard does it. Calls without a signed-in user
-- (service role, SQL editor) are not restricted.
create function guard_night_time_edit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.starts_at is distinct from old.starts_at or new.ends_at is distinct from old.ends_at)
     and auth.uid() is not null
     and not current_player_is_admin() then
    raise exception 'only the admin can change when a night is' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger night_time_edit_admin_only
  before update on game_nights
  for each row execute function guard_night_time_edit();

-- ── Push subscriptions go through functions ─────────────────────────────────
-- A device's endpoint must be (re)assigned to whoever is signed in on it, and
-- removed again, without the client ever being able to read other devices'
-- keys. The old table-level grants couldn't do that: update/delete filter on
-- endpoint, which needs SELECT on the table, which was (rightly) never
-- granted, so turning notifications off failed with "permission denied".

create function save_push_subscription(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := current_player_id();
begin
  if me is null then
    raise exception 'create a player before subscribing' using errcode = '42501';
  end if;
  insert into push_subscriptions (player_id, endpoint, p256dh, auth)
  values (me, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set player_id = excluded.player_id, p256dh = excluded.p256dh, auth = excluded.auth;
end;
$$;

create function delete_push_subscription(p_endpoint text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if current_player_id() is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  delete from push_subscriptions where endpoint = p_endpoint;
end;
$$;

revoke execute on function save_push_subscription(text, text, text) from public, anon;
revoke execute on function delete_push_subscription(text) from public, anon;
grant execute on function save_push_subscription(text, text, text) to authenticated;
grant execute on function delete_push_subscription(text) to authenticated;

-- ── Replace every "anyone can" policy ───────────────────────────────────────

drop policy "anyone can read the roster" on players;
drop policy "anyone can rename a player" on players;
drop policy "anyone can read game nights" on game_nights;
drop policy "anyone can plan a game night" on game_nights;
drop policy "anyone can shuffle the schedule" on game_nights;
drop policy "anyone can delete a game night" on game_nights;
drop policy "anyone can read joins" on night_players;
drop policy "anyone can join a game night" on night_players;
drop policy "anyone can leave a game night" on night_players;
drop policy "anyone can subscribe a device" on push_subscriptions;
drop policy "anyone can update its own subscription row" on push_subscriptions;
drop policy "anyone can remove a device subscription" on push_subscriptions;
drop policy "anyone can read sets" on sets;
drop policy "anyone can log a set" on sets;
drop policy "anyone can delete a set" on sets;

revoke all on players, game_nights, night_players, sets, push_subscriptions from anon, authenticated;

-- players: everyone signed in sees the roster (also how "name taken" works);
-- you edit only your own row, and never user_id / is_admin / sort_order.
create policy "signed-in users read the roster" on players
  for select to authenticated
  using (true);

create policy "players edit themselves" on players
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select on players to authenticated;
grant update (name, species, accent, avatar) on players to authenticated;

-- game_nights
create policy "players read game nights" on game_nights
  for select to authenticated
  using (current_player_id() is not null);

-- Anyone plans a normal night as themselves; only the admin may insert one
-- that is already finished (the history backfill).
create policy "players plan game nights" on game_nights
  for insert to authenticated
  with check (created_by = current_player_id() and (status = 'upcoming' or current_player_is_admin()));

-- Shuffle and finish are group actions; time edits are additionally guarded
-- by guard_night_time_edit().
create policy "players update game nights" on game_nights
  for update to authenticated
  using (current_player_id() is not null)
  with check (current_player_id() is not null);

create policy "admin deletes game nights" on game_nights
  for delete to authenticated
  using (current_player_is_admin());

grant select, insert, delete on game_nights to authenticated;
grant update (schedule, status, starts_at, ends_at) on game_nights to authenticated;

-- night_players
create policy "players read joins" on night_players
  for select to authenticated
  using (current_player_id() is not null);

create policy "players join as themselves" on night_players
  for insert to authenticated
  with check (player_id = current_player_id());

create policy "players leave as themselves" on night_players
  for delete to authenticated
  using (player_id = current_player_id() or current_player_is_admin());

grant select, insert, delete on night_players to authenticated;

-- sets: logging and fixing scores stays a group action.
create policy "players read sets" on sets
  for select to authenticated
  using (current_player_id() is not null);

create policy "players log sets" on sets
  for insert to authenticated
  with check (current_player_id() is not null);

create policy "players delete sets" on sets
  for delete to authenticated
  using (current_player_id() is not null);

grant select, insert, delete on sets to authenticated;

-- push_subscriptions: no direct access at all; see the functions above. RLS
-- stays enabled with no policies, so the table is closed to clients.
