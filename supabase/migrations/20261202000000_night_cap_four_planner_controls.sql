-- Two rule changes:
--
--   * A night is exactly one court again: at most 4 players can join (it was 6,
--     with 5 and 6 rotating through the bench).
--   * Whoever planned a night may delete it or change its time, not only the
--     admin, as long as the night isn't finished. Finished nights feed the
--     rankings, so deleting or retiming those stays admin-only.

-- ── Cap of 4 ────────────────────────────────────────────────────────────────
-- create or replace resets a function's options, so security definer and
-- search_path (set in the accounts migration) are restated here.
create or replace function enforce_night_player_cap() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform 1 from game_nights where id = new.night_id for update;
  if (select count(*) from night_players where night_id = new.night_id) >= 4 then
    raise exception 'game night already has 4 players';
  end if;
  return new;
end;
$$;

-- ── Planner may manage their own unfinished night ───────────────────────────

create function current_player_can_manage_night(p_created_by uuid, p_status text) returns boolean
language sql stable security definer set search_path = public as $$
  select current_player_is_admin()
      or (p_created_by is not null and p_created_by = current_player_id() and p_status <> 'finished')
$$;

revoke execute on function current_player_can_manage_night(uuid, text) from public, anon;
grant execute on function current_player_can_manage_night(uuid, text) to authenticated;

drop policy "admin deletes game nights" on game_nights;

create policy "admin or planner deletes game nights" on game_nights
  for delete to authenticated
  using (current_player_can_manage_night(created_by, status));

create or replace function guard_night_time_edit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.starts_at is distinct from old.starts_at or new.ends_at is distinct from old.ends_at)
     and auth.uid() is not null
     and not current_player_can_manage_night(old.created_by, old.status) then
    raise exception 'only the planner or the admin can change when a night is' using errcode = '42501';
  end if;
  return new;
end;
$$;
