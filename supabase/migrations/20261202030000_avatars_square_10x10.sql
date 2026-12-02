-- Avatars become the whole 10x10 square: no more accent band painted under a
-- 10x8 drawing. players.avatar goes from 80 to 100 chars.
--
-- To keep every avatar looking exactly as it does, the band each player was
-- shown with becomes two drawn rows in their accent colour, which they can
-- now draw over. Same transform as upgradeLegacyAvatar() in src/lib/pixels.js.
-- Rows still null keep falling back to the premade characters, which now
-- draw shoulders in the accent colour instead.

alter table players drop constraint players_avatar_check;

-- Any 8x6 drawing left over first goes to 10x8 (as in avatars_10x10.sql).
update players
set avatar = repeat('.', 20) || (
  select string_agg('.' || substr(avatar, i * 8 + 1, 8) || '.', '' order by i)
  from generate_series(0, 5) as i
)
where avatar ~ '^[.0-9a-zA-Z]{48}$';

-- 10x8 → 10x10: append the band as 20 cells of the accent's palette code.
update players
set avatar = avatar || repeat(
  case accent
    when '#ffb03a' then 't'
    when '#ff4d8d' then 'v'
    when '#7fd4e8' then 'w'
    when '#0f7f74' then 'y'
    when '#b18ad1' then 'z'
    when '#ffe9cf' then 'B'
    when '#ffd23a' then 'u'
    when '#8a5ad8' then 'A'
    else '.'
  end, 20)
where avatar ~ '^[.0-9a-zA-Z]{80}$';

-- Older lengths stay accepted so a phone still on a cached older app can save
-- its drawing instead of failing; the app reads all three.
alter table players add constraint players_avatar_check
  check (avatar is null or avatar ~ '^([.0-9a-zA-Z]{100}|[.0-9a-zA-Z]{80}|[.0-9a-zA-Z]{48})$');
