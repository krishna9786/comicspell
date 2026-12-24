import type { Job } from '@/lib/jobs';

function Section({ title, items }: { title: string; items: string[] }) {
  return (
    <section>
      <h3 className="text-lg font-semibold text-white">{title}</h3>
      <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-zinc-600">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

/** The key facts of a role: ID, team, location and type. */
export function JobFacts({ job }: { job: Job }) {
  const facts = [
    ['Job ID', job.id],
    ['Team', job.team],
    ['Location', job.location],
    ['Type', job.employment],
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-4">
      {facts.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-zinc-500">{label}</dt>
          <dd className="mt-1 text-zinc-200">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function JobDescription({ job }: { job: Job }) {
  return (
    <div className="space-y-8 text-[15px] leading-relaxed text-zinc-300">
      <section>
        <h3 className="text-lg font-semibold text-white">About the role</h3>
        <p className="mt-3">{job.about}</p>
      </section>
      <Section title="What you will do" items={job.responsibilities} />
      <Section title="What we are looking for" items={job.requirements} />
      <Section title="Nice to have" items={job.niceToHave} />
      <section>
        <h3 className="text-lg font-semibold text-white">How we work</h3>
        <p className="mt-3">
          Comicspell is fully remote, earns no money yet and cannot pay for this role. You choose how
          much time you give, and you can stop at any time. Everyone has a direct line to leadership.
        </p>
      </section>
    </div>
  );
}
