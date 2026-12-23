import Link from 'next/link';

export default function PageNotFound() {
  return (
    <div className="min-h-[60vh] bg-[#121212] text-white flex flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-extrabold">Page not found</h1>
      <p className="text-sm text-zinc-400">
        It may have been moved, or it isn&apos;t published yet.
      </p>
      <Link href="/" className="text-[#b5ff42] font-bold hover:underline">
        Back to the homepage
      </Link>
    </div>
  );
}
