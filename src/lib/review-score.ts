import type { Problem, TextCheck } from '@/lib/article-rules';

// Turns what the automatic check found into a score and a decision.

export const PUBLISH_FROM = 90;
export const REWORK_BELOW = 60;

export type Decision = 'publish' | 'person' | 'changes';

export interface Report extends TextCheck {
  /** What the writer has to change about the cover, whatever the score. */
  cover_fixes: string[];
}

export function judge(
  check: TextCheck,
  coverFixes: string[]
): { score: number; decision: Decision; report: Report } {
  const lost = check.problems.reduce((sum, problem) => sum + problem.points, 0);
  let score = Math.max(0, 100 - lost);
  // Good writing doesn't make up for copied or harmful text.
  if (check.problems.some((problem) => problem.serious)) score = Math.min(score, REWORK_BELOW - 1);

  const needsChanges = score < PUBLISH_FROM || coverFixes.length > 0;
  const decision = needsChanges ? 'changes' : check.holds.length > 0 ? 'person' : 'publish';
  return { score, decision, report: { ...check, cover_fixes: coverFixes } };
}

/** Everything the writer should change, as sentences. */
export function changesFor(report: Report): { add: string[]; remove: string[] } {
  const messages = (action: Problem['action']) =>
    report.problems.filter((p) => p.action === action).map((p) => p.message);
  return { add: messages('add'), remove: [...report.cover_fixes, ...messages('change')] };
}
