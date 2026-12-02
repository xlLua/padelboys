-- Avatars go to 16x16 (256-char strings) on a new 62-colour palette, and
-- players get a private list of saved avatars to swap between.

-- ── Convert every stored avatar ─────────────────────────────────────────────
-- 1. Palette: each old code becomes the code of the same colour in the new
--    palette (src/lib/pixels.js). 36 of the 40 old colours exist unchanged;
--    the other four map to their nearest new colour:
--      7 #ffe0bd → m #ffe9cf    b #8d5524 → f #8a5a34
--      h #8a5a2a → f #8a5a34    j #6b4520 → d #6a4a2a
-- 2. Size: 10x10 → 16x16 by nearest neighbour, so drawings still fill the
--    square: new pixel (x, y) takes old pixel (x*10/16, y*10/16).

alter table players drop constraint players_avatar_check;

update players p
set avatar = (
  select string_agg(
    substr(
      translate(p.avatar,
        '0123456789abcdefghijklmnopqrstuvwxyzABCD',
        '0123456mljifcbdeffhdkgwQ789atuxXJHFTSmCp'),
      (y * 10 / 16) * 10 + (x * 10 / 16) + 1,
      1),
    '' order by y, x)
  from generate_series(0, 15) as y, generate_series(0, 15) as x
)
where p.avatar ~ '^[.0-9a-zA-Z]{100}$';

-- Only the new format from now on: an older cached app would write old-palette
-- codes, which would show the wrong colours, so its save is refused instead
-- (it shows "could not save" and picks up the update on reload).
-- (Postgres regexes cap repetition at 255, hence length() + a plain class.)
alter table players add constraint players_avatar_check
  check (avatar is null or (length(avatar) = 256 and avatar ~ '^[.0-9a-zA-Z]+$'));

-- ── Saved avatars: private per player ───────────────────────────────────────

create table saved_avatars (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references players(id) on delete cascade,
  avatar text not null check (length(avatar) = 256 and avatar ~ '^[.0-9a-zA-Z]+$'),
  created_at timestamptz not null default now(),
  unique (player_id, avatar)
);

create index saved_avatars_player_idx on saved_avatars (player_id, created_at desc);

alter table saved_avatars enable row level security;

-- Only you see, add and remove your own saves. No updates: a save is a
-- snapshot; changing it means saving a new one.
create policy "players read their own saved avatars" on saved_avatars
  for select to authenticated
  using (player_id = current_player_id());

create policy "players save their own avatars" on saved_avatars
  for insert to authenticated
  with check (player_id = current_player_id());

create policy "players delete their own saved avatars" on saved_avatars
  for delete to authenticated
  using (player_id = current_player_id());

grant select, insert, delete on saved_avatars to authenticated;
grant select, insert, update, delete on saved_avatars to service_role;

-- Keep each list to a phone screen's worth.
create function enforce_saved_avatar_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from saved_avatars where player_id = new.player_id) >= 24 then
    raise exception 'you can save up to 24 avatars' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger saved_avatar_limit
  before insert on saved_avatars
  for each row execute function enforce_saved_avatar_limit();

-- Everyone who already drew an avatar starts with it in their list.
insert into saved_avatars (player_id, avatar)
select id, avatar from players where avatar is not null;
