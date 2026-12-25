-- Keeps the result of each automatic article check.
-- Run once, before deploying the code that uses it. It only adds a table.
CREATE TABLE IF NOT EXISTS article_reviews (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  -- True when the writer sent the article, false when the admin asked for the check.
  sent_by_writer BOOLEAN NOT NULL,
  state TEXT NOT NULL DEFAULT 'running' CHECK (state IN ('running', 'done', 'failed')),
  score INTEGER,
  decision TEXT CHECK (decision IN ('publish', 'person', 'changes')),
  -- Whether the decision changed the article. Checks of live articles only report.
  applied BOOLEAN NOT NULL DEFAULT FALSE,
  emailed BOOLEAN NOT NULL DEFAULT FALSE,
  report JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS article_reviews_post ON article_reviews (post_id, id DESC);
