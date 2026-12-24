import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import JobDetail from '@/components/careers/JobDetail';
import { getJob, JOBS } from '@/lib/jobs';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return JOBS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const job = getJob((await params).slug);
  return job ? { title: `${job.title} | Careers`, description: job.summary } : {};
}

export default async function JobPage({ params }: Props) {
  const job = getJob((await params).slug);
  if (!job) notFound();

  return (
    <div>
      <Link
        href="/careers"
        className="mb-4 inline-block text-sm font-semibold text-[#b5ff42] hover:underline lg:hidden"
      >
        ← All roles
      </Link>
      <JobDetail job={job} />
    </div>
  );
}
