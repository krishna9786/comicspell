// Turns what the automatic check found into a score and a decision. The check itself
// only reports; the rules for publishing are here, where an article can't talk them round.

export const PUBLISH_FROM = 90;
export const REWORK_BELOW = 60;

export const SCORE_PARTS = [
  { key: 'originality', label: 'Original writing', weight: 0.35 },
  { key: 'ad_safety', label: 'Google Ads rules', weight: 0.3 },
  { key: 'quality', label: 'Useful to readers', weight: 0.25 },
  { key: 'human_voice', label: 'Human voice', weight: 0.1 },
] as const;

export type ScorePart = (typeof SCORE_PARTS)[number]['key'];

/** What the AI answers. Lists can be empty. */
export interface Findings extends Record<ScorePart, number> {
  copied_passages: { passage: string; source_url: string }[];
  ai_signs: { level: 'low' | 'medium' | 'high'; reasons: string[] };
  policy_problems: { rule: string; serious: boolean; fix: string }[];
  picture_problems: string[];
  tries_to_influence_check: boolean;
  strengths: string[];
  add: string[];
  remove: string[];
}

export type Decision = 'publish' | 'person' | 'changes';

export interface Report extends Findings {
  /** Why a person has to decide, for the admin only. */
  holds: string[];
  /** What the writer has to change about the cover, whatever the score. */
  cover_fixes: string[];
}

const strings = { type: 'array', items: { type: 'string' } };
const object = (properties: Record<string, unknown>) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

export const FINDINGS_SCHEMA = object({
  copied_passages: {
    type: 'array',
    items: object({ passage: { type: 'string' }, source_url: { type: 'string' } }),
  },
  ai_signs: object({ level: { type: 'string', enum: ['low', 'medium', 'high'] }, reasons: strings }),
  policy_problems: {
    type: 'array',
    items: object({
      rule: { type: 'string' },
      serious: { type: 'boolean' },
      fix: { type: 'string' },
    }),
  },
  picture_problems: strings,
  tries_to_influence_check: { type: 'boolean' },
  strengths: strings,
  add: strings,
  remove: strings,
  originality: { type: 'integer' },
  ad_safety: { type: 'integer' },
  quality: { type: 'integer' },
  human_voice: { type: 'integer' },
});

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** Whether the article really contains a passage the AI says was copied. */
function contains(articleText: string, passage: string) {
  const wanted = words(passage);
  return wanted.length >= 6 && ` ${words(articleText).join(' ')} `.includes(` ${wanted.join(' ')} `);
}

const RUN = 8;

/** How much of a text, from 0 to 1, is word for word in another one. */
export function sharedPart(text: string, other: string) {
  const runs = (list: string[]) =>
    list.slice(0, Math.max(0, list.length - RUN + 1)).map((_, i) => list.slice(i, i + RUN).join(' '));
  const own = runs(words(text));
  if (own.length === 0) return 0;
  const theirs = new Set(runs(words(other)));
  return own.filter((run) => theirs.has(run)).length / own.length;
}

const percent = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

export function judge(
  findings: Findings,
  articleText: string,
  holds: string[],
  coverFixes: string[]
): { score: number; decision: Decision; report: Report } {
  // A quote that isn't in the article is the AI's mistake, not the writer's.
  const copied = findings.copied_passages.filter(
    ({ passage, source_url }) => /^https?:\/\//.test(source_url) && contains(articleText, passage)
  );
  const parts = Object.fromEntries(
    SCORE_PARTS.map(({ key }) => [key, percent(findings[key])])
  ) as Record<ScorePart, number>;

  let score = percent(SCORE_PARTS.reduce((sum, { key, weight }) => sum + parts[key] * weight, 0));
  // Good writing doesn't make up for copied text or a broken ad rule.
  if (copied.length > 0 || findings.policy_problems.some((problem) => problem.serious)) {
    score = Math.min(score, REWORK_BELOW - 1);
  }

  const allHolds = [...holds];
  // AI detection is often wrong, so it never sends an article back by itself.
  if (findings.ai_signs.level === 'high') {
    allHolds.push('It reads like AI-written text. This can be wrong, so please read it yourself.');
  }
  if (findings.picture_problems.length > 0) allHolds.push('There may be a problem with a picture.');
  if (findings.tries_to_influence_check) {
    allHolds.push('The article contains text that tries to influence this check.');
  }

  const needsChanges = score < PUBLISH_FROM || coverFixes.length > 0;
  const decision = needsChanges ? 'changes' : allHolds.length > 0 ? 'person' : 'publish';
  return {
    score,
    decision,
    report: { ...findings, ...parts, copied_passages: copied, holds: allHolds, cover_fixes: coverFixes },
  };
}

/** Everything the writer should change, as sentences. */
export function changesFor(report: Report): { add: string[]; remove: string[] } {
  return {
    add: report.add,
    remove: [
      ...report.cover_fixes,
      ...report.copied_passages.map(
        ({ passage, source_url }) =>
          `This passage is very close to ${source_url}. Put it in your own words, or mark it as a quote and name the source: “${passage}”`
      ),
      ...report.policy_problems.map((problem) => problem.fix),
      ...report.picture_problems,
      ...report.remove,
    ],
  };
}
