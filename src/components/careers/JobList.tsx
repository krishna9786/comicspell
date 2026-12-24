'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { JOBS, TEAMS } from '@/lib/jobs';

/** The open roles, with search and a team filter. Keeps its state while roles are opened. */
export default function JobList() {
  const { slug } = useParams<{ slug?: string }>();
  const [search, setSearch] = useState('');
  const [team, setTeam] = useState('');

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const jobs = JOBS.filter((job) => {
    const text = `${job.title} ${job.team} ${job.employment} ${job.id} ${job.summary}`.toLowerCase();
    return (!team || job.team === team) && words.every((word) => text.includes(word));
  });

  const fieldClass =
    'w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#b5ff42] focus:outline-none';

  return (
    // On a phone, an open role takes the whole page.
    <section
      aria-label="Open roles"
      className={`${slug ? 'hidden lg:flex' : 'flex'} flex-col lg:sticky lg:top-32 lg:max-h-[calc(100vh-9rem)]`}
    >
      <div className="space-y-3 pb-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title or job ID"
          aria-label="Search roles"
          className={fieldClass}
        />
        <select
          value={team}
          onChange={(e) => setTeam(e.target.value)}
          aria-label="Filter by team"
          className={fieldClass}
        >
          <option value="">All teams</option>
          {TEAMS.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <p role="status" className="text-xs text-zinc-400">
          {jobs.length} {jobs.length === 1 ? 'role' : 'roles'}
        </p>
      </div>

      <ul className="space-y-2 lg:overflow-y-auto lg:pr-2">
        {jobs.map((job, index) => {
          const isOpen = job.slug === slug;
          // The careers page itself shows the first role on wide screens.
          const isPreviewed = !slug && job === JOBS[0] && index === 0;
          return (
            <li key={job.id}>
              <Link
                href={`/careers/${job.slug}`}
                aria-current={isOpen ? 'page' : undefined}
                className={`block rounded-lg border p-4 transition-colors focus-visible:outline-2 focus-visible:outline-[#b5ff42] ${
                  isOpen
                    ? 'border-[#b5ff42] bg-zinc-900'
                    : `border-zinc-800 hover:border-zinc-600 hover:bg-zinc-900/60 ${
                        isPreviewed ? 'lg:border-[#b5ff42] lg:bg-zinc-900' : ''
                      }`
                }`}
              >
                <span className="block text-sm font-semibold text-white">{job.title}</span>
                <span className="mt-1 block text-xs text-zinc-400">
                  {job.team} · {job.location} · {job.employment}
                </span>
                <span className="mt-1 block text-xs text-zinc-500">Job ID {job.id}</span>
              </Link>
            </li>
          );
        })}
        {jobs.length === 0 && (
          <li className="rounded-lg border border-zinc-800 p-4 text-sm text-zinc-400">
            No roles match. Try another search, or send a{' '}
            <Link href="/careers/general-application" className="text-[#b5ff42] hover:underline">
              general application
            </Link>
            .
          </li>
        )}
      </ul>
    </section>
  );
}
