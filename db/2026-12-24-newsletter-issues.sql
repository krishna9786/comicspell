-- Lets the admin send newsletter issues, and lets subscribers unsubscribe.
-- Run once, before deploying the code that uses it. It only adds things;
-- existing subscribers are kept and each get their own unsubscribe token.
BEGIN;

-- The secret in a subscriber's unsubscribe link.
ALTER TABLE newsletter_subscribers
  ADD COLUMN IF NOT EXISTS unsubscribe_token UUID NOT NULL UNIQUE DEFAULT gen_random_uuid();

CREATE TABLE IF NOT EXISTS newsletter_issues (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- Made by the browser, so pressing Send again never creates a second issue.
  send_key UUID NOT NULL UNIQUE,
  subject TEXT NOT NULL,
  html TEXT NOT NULL,
  body_text TEXT NOT NULL,
  topics TEXT[] NOT NULL,
  sent_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Who an issue goes to, fixed when it is first sent. sent_at is empty until their
-- email is handed to Resend, so sending can stop and continue without repeats.
CREATE TABLE IF NOT EXISTS newsletter_deliveries (
  issue_id INTEGER NOT NULL REFERENCES newsletter_issues(id) ON DELETE CASCADE,
  subscriber_id INTEGER NOT NULL REFERENCES newsletter_subscribers(id) ON DELETE CASCADE,
  sent_at TIMESTAMPTZ,
  PRIMARY KEY (issue_id, subscriber_id)
);

COMMIT;
