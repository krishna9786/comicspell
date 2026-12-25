'use client';

import Link from 'next/link';
import PagedArticles from '@/components/PagedArticles';
import { formatDate } from '@/lib/format-date';
import { categoryHref, toSlug } from '@/lib/slug';
import type { Post } from '@/lib/types';

const MESSAGE = 'text-zinc-500 text-sm py-10';

/** Every article, below the category cards. */
export default function ArticleList({ firstPage }: { firstPage: { posts: Post[]; total: number } }) {
  return (
    <PagedArticles
      firstPage={firstPage}
      renderArticles={renderArticles}
      messageStyle={MESSAGE}
      empty={
        <div className={MESSAGE}>
          No articles found. Publish a post from your admin dashboard to see it appear here!
        </div>
      }
    />
  );
}

function renderArticles(articles: Post[]) {
  return articles.map((article) => {
      const postImage = article.image_url;
      const postDate = formatDate(article.published_on ?? article.created_at);
      const authorName = article.author || 'Admin';
      const authorHref = `/user-profile/${encodeURIComponent(
        article.author_slug || toSlug(authorName) || 'admin'
      )}`;

      return (
        <div
          key={article.id}
          className="group flex flex-col md:flex-row bg-[#121212] rounded-2xl overflow-hidden border border-zinc-800 shadow-[0_12px_24px_-4px_rgba(39,39,42,0.7)] transform transition-all duration-300 hover:scale-[1.02] hover:border-zinc-700 hover:shadow-[0_20px_40px_-4px_rgba(45,45,48,0.9)]"
        >
          <Link
            href={article.slug ? `/posts/${article.slug}` : `/posts/${article.id}`}
            className="md:w-[42%] h-64 md:h-auto relative overflow-hidden shrink-0 block bg-zinc-900"
          >
            {postImage && (
              <div
                className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                style={{ backgroundImage: `url('${postImage}')` }}
              ></div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent md:hidden"></div>
          </Link>

          <div className="flex flex-col justify-between p-6 md:p-8 md:w-[58%]">
            <div>
              <div className="flex justify-between items-center text-xs mb-3">
                <Link
                  href={
                    categoryHref(article.category)
                  }
                  className="text-[#22c55e] font-bold tracking-wide uppercase hover:underline z-10 relative"
                >
                  {article.category}
                </Link>
                <span className="text-zinc-400">{postDate}</span>
              </div>

              <Link
                href={article.slug ? `/posts/${article.slug}` : `/posts/${article.id}`}
                className="block"
              >
                <h3 className="text-xl md:text-2xl font-bold text-white mb-3 group-hover:text-[#b5ff42] transition-colors leading-snug">
                  {article.title}
                </h3>
              </Link>

              <Link
                href={article.slug ? `/posts/${article.slug}` : `/posts/${article.id}`}
                className="block"
              >
                <p className="text-zinc-400 text-sm leading-relaxed mb-6 line-clamp-5">
                  {article.short_description}
                </p>
              </Link>
            </div>

            <div className="text-xs text-zinc-400 pt-2 border-t border-zinc-800/80">
              Authored By:{' '}
              <Link
                href={authorHref}
                className="text-zinc-200 font-medium hover:text-[#b5ff42] transition-colors z-10 relative"
              >
                {authorName}
              </Link>
            </div>
          </div>
        </div>
      );
    });
}
