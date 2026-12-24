import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Unsubscribe',
  robots: { index: false },
  // The address holds the subscriber's token, so don't pass it on to other sites.
  referrer: 'no-referrer',
};

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; done?: string; failed?: string }>;
}) {
  const { token, done, failed } = await searchParams;

  return (
    <div className="max-w-xl mx-auto px-6 py-24 text-center space-y-6">
      {done ? (
        <>
          <h1 className="text-4xl font-black text-white tracking-tight">You&apos;re unsubscribed</h1>
          <p className="text-zinc-400">
            You won&apos;t get any more newsletter emails from us. Changed your mind? Sign up again at
            the bottom of any page.
          </p>
          <Link href="/" className="inline-block text-sm font-bold text-[#b5ff42] hover:underline">
            Back to Comicspell
          </Link>
        </>
      ) : typeof token === 'string' && token ? (
        <>
          <h1 className="text-4xl font-black text-white tracking-tight">Leave the newsletter?</h1>
          <p className="text-zinc-400">
            You will stop getting Comicspell newsletters on all topics. To change topics instead, sign
            up again with the same email at the bottom of any page.
          </p>
          {failed && (
            <p role="alert" className="text-sm text-red-400">
              That didn&apos;t work. Please try again.
            </p>
          )}
          <form
            method="post"
            action={`/api/newsletter/unsubscribe?from=page&token=${encodeURIComponent(token)}`}
          >
            <button
              type="submit"
              className="bg-[#b5ff42] text-black font-bold text-sm px-6 py-3 rounded-xl hover:brightness-105 transition cursor-pointer"
            >
              Unsubscribe
            </button>
          </form>
        </>
      ) : (
        <>
          <h1 className="text-4xl font-black text-white tracking-tight">This link is incomplete</h1>
          <p className="text-zinc-400">
            Open the unsubscribe link in your newsletter email again, or write to{' '}
            <a href="mailto:contact@comicspell.com" className="text-[#b5ff42] hover:underline">
              contact@comicspell.com
            </a>{' '}
            and we will remove you.
          </p>
        </>
      )}
    </div>
  );
}
