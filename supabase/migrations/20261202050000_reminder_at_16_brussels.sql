-- Move the game-day reminder from 06:00 UTC to 16:00 Brussels time.
--
-- pg_cron schedules in UTC, and Brussels is UTC+1 in winter and UTC+2 in
-- summer, so the job runs at both 14:00 and 15:00 UTC. The function checks the
-- Brussels clock and only the run that lands on 16:00 local sends anything.

select cron.unschedule('game-day-reminder');

select
  cron.schedule(
    'game-day-reminder',
    '0 14,15 * * *',
    $$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/game-day-reminder',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key')
      ),
      body := '{}'::jsonb
    );
    $$
  );
