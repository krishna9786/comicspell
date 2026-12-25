import { PUBLISH_FROM, REWORK_BELOW, SCORE_PARTS, changesFor } from '@/lib/review-score';
import type { Review } from '@/lib/review-status';

const scoreColor = (score: number) =>
  score >= PUBLISH_FROM ? 'text-[#b5ff42]' : score >= REWORK_BELOW ? 'text-yellow-400' : 'text-red-400';

function outcome({ decision, applied }: Review) {
  if (decision === 'publish') {
    return applied ? 'Published automatically' : 'Good enough to publish';
  }
  if (decision === 'person') return 'Needs your decision';
  return applied ? 'Sent back to the writer with changes' : 'Should be improved';
}

function List({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h4 className="font-bold text-white">{title}</h4>
      <ul className="mt-1 list-disc space-y-1 pl-5 wrap-anywhere">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** What the automatic check found, for the admin. */
export default function ReviewPanel({ review }: { review: Review }) {
  if (review.state === 'running') {
    return <p className="text-sm text-zinc-300">Checking this article. This takes a few minutes.</p>;
  }
  if (review.state === 'failed' || !review.report || review.score === null) {
    return (
      <p className="text-sm text-yellow-400">
        The automatic check didn’t finish. Check it again, or read the article yourself.
      </p>
    );
  }
  const { report, score } = review;
  const { add, remove } = changesFor(report);

  return (
    <details className="rounded-lg border border-zinc-800 bg-black/40 px-4 py-3 text-sm text-zinc-300">
      <summary className="cursor-pointer font-semibold text-white">
        <span className={scoreColor(score)}>{score}/100</span> · {outcome(review)}
        {review.applied && !review.emailed && (
          <span className="text-yellow-400"> · The writer got no email</span>
        )}
      </summary>
      <div className="mt-3 space-y-3">
        <p className="flex flex-wrap gap-x-5 gap-y-1">
          {SCORE_PARTS.map(({ key, label }) => (
            <span key={key}>
              {label}: <strong className={scoreColor(report[key])}>{report[key]}</strong>
            </span>
          ))}
        </p>
        <List title="Why you should look" items={report.holds} />
        <List title="What to add" items={add} />
        <List title="What to change or remove" items={remove} />
        <List
          title={`Signs of AI text: ${report.ai_signs.level} (a guess, often wrong)`}
          items={report.ai_signs.reasons}
        />
        <List title="What is good" items={report.strengths} />
      </div>
    </details>
  );
}
