import Link from 'next/link';
import { Bangers } from 'next/font/google';
import LogoutButton from '@/components/LogoutButton';

const comicFont = Bangers({ weight: '400', subsets: ['latin'], variable: '--font-comic' });

export default function WriteForUsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`${comicFont.variable} h-dvh bg-black text-white antialiased flex flex-col overflow-hidden`}
    >
      <header className="flex items-center justify-between gap-3 border-b border-zinc-800 bg-black px-4 sm:px-6 w-full shrink-0 text-sm">
        <Link href="/" className="flex items-center gap-3">
          <img src="/logo.svg" alt="Comicspell" className="h-14 w-auto object-contain" />
          <span className="hidden font-bold text-white sm:inline">Writer portal</span>
        </Link>

        <div className="flex items-center gap-4 font-medium text-zinc-300">
          <Link href="/write-for-us/my-articles" className="hover:text-[#b5ff42] transition">
            <span className="sm:hidden">Articles</span>
            <span className="hidden sm:inline">My articles</span>
          </Link>
          <Link
            href="/write-for-us/formatting"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#b5ff42] transition"
          >
            <span className="sm:hidden">Rules</span>
            <span className="hidden sm:inline">Writing rules</span>
          </Link>
          <Link href="/" className="hover:text-[#b5ff42] transition">
            <span className="sm:hidden">Site</span>
            <span className="hidden sm:inline">Back to main site</span>
          </Link>
          <LogoutButton className="text-red-400 hover:text-red-300 font-semibold transition cursor-pointer" />
        </div>
      </header>

      <main className="relative flex-1 min-h-0 overflow-y-auto bg-black">{children}</main>
    </div>
  );
}
