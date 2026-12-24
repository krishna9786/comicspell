import JobList from '@/components/careers/JobList';

export default function CareersLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <header className="mb-10 max-w-3xl">
        <h1 className="text-3xl font-bold text-white sm:text-4xl">Careers at Comicspell</h1>
        <p className="mt-3 text-zinc-400">
          Help us tell the stories behind comics, anime, film and K-dramas. Every role is remote.
        </p>
        <p className="mt-4 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm text-zinc-200">
          Comicspell is a new project and earns no money yet, so all roles are unpaid. Volunteers
          choose how much time they give and can stop at any time.
        </p>
      </header>
      <div className="grid items-start gap-8 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <JobList />
        {children}
      </div>
    </div>
  );
}
