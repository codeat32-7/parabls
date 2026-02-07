-- Seed Greenhouse companies (run in Supabase SQL Editor)
-- Same data as data/greenhouse-board-tokens.json. Skips rows that already exist (ON CONFLICT slug).

INSERT INTO companies (name, slug, ats_type, ats_identifier, career_page_url, added_by)
VALUES
  ('vaulttec', 'greenhouse-vaulttec', 'greenhouse', 'vaulttec', 'https://boards.greenhouse.io/vaulttec', 'curated'),
  ('stripe', 'greenhouse-stripe', 'greenhouse', 'stripe', 'https://boards.greenhouse.io/stripe', 'curated'),
  ('notion', 'greenhouse-notion', 'greenhouse', 'notion', 'https://boards.greenhouse.io/notion', 'curated'),
  ('figma', 'greenhouse-figma', 'greenhouse', 'figma', 'https://boards.greenhouse.io/figma', 'curated'),
  ('discord', 'greenhouse-discord', 'greenhouse', 'discord', 'https://boards.greenhouse.io/discord', 'curated'),
  ('spotify', 'greenhouse-spotify', 'greenhouse', 'spotify', 'https://boards.greenhouse.io/spotify', 'curated'),
  ('reddit', 'greenhouse-reddit', 'greenhouse', 'reddit', 'https://boards.greenhouse.io/reddit', 'curated'),
  ('twitch', 'greenhouse-twitch', 'greenhouse', 'twitch', 'https://boards.greenhouse.io/twitch', 'curated'),
  ('coinbase', 'greenhouse-coinbase', 'greenhouse', 'coinbase', 'https://boards.greenhouse.io/coinbase', 'curated'),
  ('dropbox', 'greenhouse-dropbox', 'greenhouse', 'dropbox', 'https://boards.greenhouse.io/dropbox', 'curated'),
  ('box', 'greenhouse-box', 'greenhouse', 'box', 'https://boards.greenhouse.io/box', 'curated'),
  ('asana', 'greenhouse-asana', 'greenhouse', 'asana', 'https://boards.greenhouse.io/asana', 'curated'),
  ('monday', 'greenhouse-monday', 'greenhouse', 'monday', 'https://boards.greenhouse.io/monday', 'curated'),
  ('zapier', 'greenhouse-zapier', 'greenhouse', 'zapier', 'https://boards.greenhouse.io/zapier', 'curated'),
  ('hubspot', 'greenhouse-hubspot', 'greenhouse', 'hubspot', 'https://boards.greenhouse.io/hubspot', 'curated'),
  ('datadog', 'greenhouse-datadog', 'greenhouse', 'datadog', 'https://boards.greenhouse.io/datadog', 'curated'),
  ('segment', 'greenhouse-segment', 'greenhouse', 'segment', 'https://boards.greenhouse.io/segment', 'curated'),
  ('mixpanel', 'greenhouse-mixpanel', 'greenhouse', 'mixpanel', 'https://boards.greenhouse.io/mixpanel', 'curated'),
  ('amplitude', 'greenhouse-amplitude', 'greenhouse', 'amplitude', 'https://boards.greenhouse.io/amplitude', 'curated'),
  ('intercom', 'greenhouse-intercom', 'greenhouse', 'intercom', 'https://boards.greenhouse.io/intercom', 'curated'),
  ('zendesk', 'greenhouse-zendesk', 'greenhouse', 'zendesk', 'https://boards.greenhouse.io/zendesk', 'curated'),
  ('twilio', 'greenhouse-twilio', 'greenhouse', 'twilio', 'https://boards.greenhouse.io/twilio', 'curated'),
  ('plaid', 'greenhouse-plaid', 'greenhouse', 'plaid', 'https://boards.greenhouse.io/plaid', 'curated'),
  ('affirm', 'greenhouse-affirm', 'greenhouse', 'affirm', 'https://boards.greenhouse.io/affirm', 'curated'),
  ('robinhood', 'greenhouse-robinhood', 'greenhouse', 'robinhood', 'https://boards.greenhouse.io/robinhood', 'curated'),
  ('greenhouse', 'greenhouse-greenhouse', 'greenhouse', 'greenhouse', 'https://boards.greenhouse.io/greenhouse', 'curated'),
  ('gusto', 'greenhouse-gusto', 'greenhouse', 'gusto', 'https://boards.greenhouse.io/gusto', 'curated'),
  ('deel', 'greenhouse-deel', 'greenhouse', 'deel', 'https://boards.greenhouse.io/deel', 'curated'),
  ('remote', 'greenhouse-remote', 'greenhouse', 'remote', 'https://boards.greenhouse.io/remote', 'curated')
ON CONFLICT (slug) DO NOTHING;
