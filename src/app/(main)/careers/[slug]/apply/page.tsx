import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ApplyForm from '@/components/careers/ApplyForm';
import JobDescription, { JobFacts } from '@/components/careers/JobDescription';
import { getJob, JOBS } from '@/lib/jobs';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return JOBS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const job = getJob((await params).slug);
  return job ? { title: `Apply: ${job.title}`, description: job.summary } : {};
}

export default async function ApplyPage({ params }: Props) {
  const job = getJob((await params).slug);
  if (!job) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href={`/careers/${job.slug}`} className="text-sm font-semibold text-[#b5ff42] hover:underline">
        ← Back to the role
      </Link>
      <h1 className="mt-4 text-3xl font-bold text-white">{job.title}</h1>
      <div className="mt-6 border-y border-zinc-800 py-5">
        <JobFacts job={job} />
      </div>
      <details className="border-b border-zinc-800 py-5">
        <summary className="cursor-pointer text-sm font-semibold text-zinc-200 hover:text-[#b5ff42]">
          Job description
        </summary>
        <div className="pt-6">
          <JobDescription job={job} />
        </div>
      </details>
      <div className="mt-8 rounded-xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8">
        <ApplyForm job={{ id: job.id, slug: job.slug, title: job.title }} />
      </div>
    </div>
  );
}
