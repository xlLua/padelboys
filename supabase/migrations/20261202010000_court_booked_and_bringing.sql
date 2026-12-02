-- Match logistics:
--
--   * game_nights.court_booked: has someone actually booked the court? Any
--     signed-in player can flip it (a group action, like shuffling).
--   * night_players.brings_balls / brings_drinks: each joined player says what
--     they'll bring, and can only change it for themselves.
--
-- Neither touches the roster-reset or join-notify triggers: those fire on
-- insert/delete of night_players only, so toggling these never reshuffles or
-- pushes.

alter table game_nights add column court_booked boolean not null default false;

alter table night_players add column brings_balls boolean not null default false;
alter table night_players add column brings_drinks boolean not null default false;

-- game_nights already has a row policy for updates by any player; this only
-- widens the column grant.
grant update (court_booked) on game_nights to authenticated;

create policy "players update what they bring" on night_players
  for update to authenticated
  using (player_id = current_player_id())
  with check (player_id = current_player_id());

grant update (brings_balls, brings_drinks) on night_players to authenticated;
