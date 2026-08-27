SELECT cron.unschedule('tails-wave-morning-edt');
SELECT cron.unschedule('tails-wave-morning-est');
SELECT cron.unschedule('tails-wave-afternoon-edt');
SELECT cron.unschedule('tails-wave-afternoon-est');
SELECT cron.unschedule('tails-wave-primetime-edt');
SELECT cron.unschedule('tails-wave-primetime-est');
DROP EXTENSION pg_net;
CREATE EXTENSION pg_net WITH SCHEMA extensions;