import Link from 'next/link';
import type { Job } from '@/lib/jobs';
import JobDescription, { JobFacts } from './JobDescription';

function ApplyLink({ job }: { job: Job }) {
  return (
    <Link
      href={`/careers/${job.slug}/apply`}
      className="inline-block rounded-lg bg-[#b5ff42] px-8 py-3 text-sm font-bold text-black transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      Apply
    </Link>
  );
}

/** Everything about one role, with links to its application page. */
export default function JobDetail({ job }: { job: Job }) {
  return (
    <article className="rounded-xl border border-zinc-800 bg-zinc-950 p-6 sm:p-10">
      <h2 className="text-2xl font-bold text-white sm:text-3xl">{job.title}</h2>
      <p className="mt-2 text-zinc-400">{job.summary}</p>
      <div className="my-6 border-y border-zinc-800 py-5">
        <JobFacts job={job} />
      </div>
      <ApplyLink job={job} />
      <div className="mt-10">
        <JobDescription job={job} />
      </div>
      <div className="mt-10 border-t border-zinc-800 pt-6">
        <ApplyLink job={job} />
      </div>
    </article>
  );
}
