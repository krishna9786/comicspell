import Link from 'next/link';
import CoverImage from '@/components/CoverImage';
import { articlePath } from '@/lib/article-seo';
import { categoryHref } from '@/lib/slug';
import type { NextArticle } from '@/lib/posts';

/** A few more articles, for readers who finished this one. */
export default function ReadNext({ articles }: { articles: NextArticle[] }) {
  if (articles.length === 0) return null;

  return (
    <section aria-labelledby="read-next" className="space-y-5">
      <h2 id="read-next" className="text-2xl font-extrabold tracking-tight text-white">
        Read next
      </h2>
      <ul className="grid gap-4 md:grid-cols-3 md:gap-5">
        {articles.map((article) => (
          <li
            key={article.id}
            className="group relative flex overflow-hidden rounded-2xl border border-zinc-800 bg-black transition-colors hover:border-zinc-600 focus-within:border-zinc-600 md:flex-col"
          >
            {/* The cover is only downloaded once the reader gets near it. */}
            <div className="relative w-32 shrink-0 bg-zinc-900 [content-visibility:auto] sm:w-48 md:aspect-video md:w-full">
              {article.image_url && (
                <CoverImage
                  imageUrl={article.image_url}
                  className="transition-transform duration-500 group-hover:scale-105"
                />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2 p-4 md:p-5">
              {article.category && (
                <Link
                  href={categoryHref(article.category)}
                  className="relative z-10 inline-block text-xs font-bold uppercase tracking-wide text-[#22c55e] hover:underline"
                >
                  {article.category}
                </Link>
              )}
              <h3 className="font-bold leading-snug text-white transition-colors group-hover:text-[#b5ff42]">
                {/* The link covers the whole card. */}
                <Link href={articlePath(article.slug)} className="after:absolute after:inset-0">
                  {article.title}
                </Link>
              </h3>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
