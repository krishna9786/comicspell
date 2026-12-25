import type { Decision, Report } from '@/lib/review-score';

export interface Review {
  state: 'running' | 'done' | 'failed';
  score: number | null;
  decision: Decision | null;
  applied: boolean;
  emailed: boolean;
  report: Report | null;
}

/** SQL: the newest check of each post `p`, as JSON. One that never finished has failed. */
export const LATEST_REVIEW = `(
  SELECT json_build_object(
    'state', CASE WHEN r.state = 'running' AND r.created_at < NOW() - INTERVAL '6 minutes'
                  THEN 'failed' ELSE r.state END,
    'score', r.score, 'decision', r.decision, 'applied', r.applied, 'emailed', r.emailed,
    'report', r.report)
  FROM article_reviews r WHERE r.post_id = p.id ORDER BY r.id DESC LIMIT 1
)`;
