'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

/** The first, last and nearby pages, with null where some are left out. */
function pageNumbers(page: number, pages: number) {
  const shown = [...new Set([1, page - 1, page, page + 1, pages])]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b);
  return shown.flatMap((n, i) => (i > 0 && n - shown[i - 1] > 1 ? [null, n] : [n]));
}

const buttonStyle =
  'min-w-10 h-10 px-3 inline-flex items-center justify-center rounded-full text-sm font-bold border transition';
const linkStyle = `${buttonStyle} border-zinc-800 bg-[#121212] text-zinc-200 hover:border-[#b5ff42] hover:text-[#b5ff42]`;

/** Links between the pages of a list. `target` is the id of the list to scroll to. */
export default function Pagination({
  page,
  pages,
  target,
}: {
  page: number;
  pages: number;
  target: string;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Past the last page there is still a way back.
  if (pages <= 1 && page <= 1) return null;

  const hrefOf = (n: number) => {
    const params = new URLSearchParams(searchParams);
    if (n > 1) params.set('page', String(n));
    else params.delete('page');
    const search = params.toString();
    return `${pathname}${search && `?${search}`}`;
  };

  // The buttons are below the list, so the next page would start out of view.
  const scroll = {
    scroll: false,
    onNavigate: () => document.getElementById(target)?.scrollIntoView(),
  };

  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-center gap-2 pt-6">
      {page > 1 && (
        <Link href={hrefOf(Math.min(page - 1, pages))} {...scroll} rel="prev" className={linkStyle}>
          Previous
        </Link>
      )}
      {pageNumbers(page, pages).map((n, i) =>
        n === null ? (
          <span key={`gap-${i}`} className="text-zinc-500">
            …
          </span>
        ) : n === page ? (
          <span
            key={n}
            aria-current="page"
            className={`${buttonStyle} border-[#b5ff42] bg-[#b5ff42] text-black`}
          >
            {n}
          </span>
        ) : (
          <Link key={n} href={hrefOf(n)} {...scroll} aria-label={`Page ${n}`} className={linkStyle}>
            {n}
          </Link>
        ),
      )}
      {page < pages && (
        <Link href={hrefOf(page + 1)} {...scroll} rel="next" className={linkStyle}>
          Next
        </Link>
      )}
    </nav>
  );
}
