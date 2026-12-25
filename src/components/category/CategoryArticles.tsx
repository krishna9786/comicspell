'use client';

import Link from 'next/link';
import PagedArticles from '@/components/PagedArticles';
import { formatDate } from '@/lib/format-date';
import { toSlug } from '@/lib/slug';
import type { Post } from '@/lib/types';

/** The articles of one category. */
export default function CategoryArticles({
  slug,
  title,
  firstPage,
}: {
  slug: string;
  title: string;
  firstPage: { posts: Post[]; total: number };
}) {
  return (
    <PagedArticles
      firstPage={firstPage}
      category={slug}
      renderArticles={(articles) => renderArticles(articles, title)}
      messageStyle="text-zinc-500 py-12 text-center"
      empty={
        <div className="text-zinc-500 py-12 text-center bg-[#121212] rounded-2xl border border-zinc-800 w-full">
          <p className="text-base font-semibold text-zinc-300">No articles found in this category yet.</p>
          <p className="text-xs text-zinc-500 mt-1">
            Publish an article from your admin dashboard with this category to see it appear here!
          </p>
        </div>
      }
    />
  );
}

function renderArticles(articles: Post[], title: string) {
  return articles.map((article) => {
      const postImage = article.image_url;
      const postDate = formatDate(article.published_on);
      const postHref = article.slug ? `/posts/${article.slug}` : `/posts/${article.id}`;
      const authorName = article.author || 'Admin';
      const authorHref = `/user-profile/${encodeURIComponent(article.author_slug || toSlug(authorName) || 'admin')}`;

      return (
        <div
          key={article.id}
          className="group flex flex-col md:flex-row bg-[#121212] rounded-2xl overflow-hidden border border-zinc-800 shadow-lg transition-all duration-300 hover:scale-[1.02]"
        >
          <Link href={postHref} className="md:w-[42%] h-64 md:h-auto relative overflow-hidden shrink-0 block bg-zinc-900">
            {postImage && (
              <div
                className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                style={{ backgroundImage: `url('${postImage}')` }}
              ></div>
            )}
          </Link>
          <div className="flex flex-col justify-between p-6 md:p-8 md:w-[58%]">
            <div>
              <div className="flex justify-between items-center text-xs mb-3">
                <span className="text-[#22c55e] font-bold tracking-wide uppercase">
                  {title}
                </span>
                <span className="text-zinc-400">{postDate}</span>
              </div>
              <Link href={postHref} className="block">
                <h3 className="text-xl md:text-2xl font-bold text-white mb-3 group-hover:text-[#b5ff42] transition-colors leading-snug">
                  {article.title}
                </h3>
              </Link>
              <p className="text-zinc-400 text-sm leading-relaxed mb-6 line-clamp-5">
                {article.short_description}
              </p>
            </div>
            <div className="text-xs text-zinc-400 pt-2 border-t border-zinc-800/80">
              Authored By:{' '}
              <Link href={authorHref} className="text-zinc-200 font-medium hover:text-[#b5ff42]">
                {authorName}
              </Link>
            </div>
          </div>
        </div>
      );
    });
}
