-- The push Edge Functions (notify-night-planned, notify-night-joined,
-- game-day-reminder, send-test-push) query with the service-role key.
-- service_role bypasses RLS but still needs table privileges, and this project
-- never granted any (newer Supabase projects no longer add them by default),
-- so every function read came back empty and nothing was ever pushed:
-- the night-planned/joined calls all answered 404 "night not found".
--
-- service_role is server-side only (Edge Functions, never the browser), so it
-- gets full access to the app's tables, as on a classic Supabase project.

grant select, insert, update, delete
  on players, game_nights, night_players, sets, push_subscriptions
  to service_role;
