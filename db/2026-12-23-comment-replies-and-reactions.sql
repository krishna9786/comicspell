-- Adds storage for comment replies and reactions. Run once, before deploying
-- the code that uses it. It only adds; no existing rows are changed.
BEGIN;

ALTER TABLE post_comments
  ADD COLUMN IF NOT EXISTS parent_id INTEGER REFERENCES post_comments(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS reply_to_name TEXT;

CREATE TABLE IF NOT EXISTS comment_reactions (
  comment_id INTEGER NOT NULL REFERENCES post_comments(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  reaction TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (comment_id, user_id)
);

COMMIT;
