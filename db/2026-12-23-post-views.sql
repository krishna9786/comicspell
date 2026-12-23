-- Remembers who has viewed which article, so each visitor counts once.
-- Run once, before deploying the code that uses it. It only adds a table;
-- existing view counts are not changed.
CREATE TABLE IF NOT EXISTS post_views (
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  -- 'guest:<id from the visitor cookie>' or 'user:<Clerk user id>'
  viewer_key TEXT NOT NULL,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, viewer_key)
);
