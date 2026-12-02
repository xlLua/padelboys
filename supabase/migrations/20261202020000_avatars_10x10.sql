-- Avatars grow from an 8x8 tile (8x6 drawing + 2-row accent band) to 10x10
-- (10x8 drawing + the same band). players.avatar goes from 48 to 80 chars.
--
-- Existing drawings keep their exact pixels at the same size: each old row
-- gets one transparent column on either side, and two transparent rows go on
-- top so the art still sits right on the accent band. Same transform as
-- upgradeLegacyAvatar() in src/lib/pixels.js.

alter table players drop constraint players_avatar_check;

update players
set avatar = repeat('.', 20) || (
  select string_agg('.' || substr(avatar, i * 8 + 1, 8) || '.', '' order by i)
  from generate_series(0, 5) as i
)
where avatar ~ '^[.0-9a-zA-Z]{48}$';

-- 48 stays accepted so a phone still on the old cached app can save its
-- drawing instead of failing; the app reads both (upgradeLegacyAvatar).
alter table players add constraint players_avatar_check
  check (avatar is null or avatar ~ '^([.0-9a-zA-Z]{80}|[.0-9a-zA-Z]{48})$');
