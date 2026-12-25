'use client';

import { Suspense, type ReactNode } from 'react';
import Pagination from '@/components/Pagination';
import type { Post } from '@/lib/types';
import { useArticlePage } from '@/lib/use-article-page';

type Props = {
  /** Already in the site's own HTML, so readers and search engines get it at once. */
  firstPage: { posts: Post[]; total: number };
  category?: string;
  renderArticles: (articles: Post[]) => ReactNode;
  /** Shown when the list has no articles at all. */
  empty: ReactNode;
  messageStyle: string;
};

const LIST = 'w-full md:w-[80%] space-y-6 transition-opacity';

/** A list of articles with its page buttons. */
export default function PagedArticles(props: Props) {
  const { firstPage, renderArticles, empty } = props;
  // Which page the address asks for is only known in the browser, so the HTML
  // itself has the first one.
  return (
    <Suspense
      fallback={
        <div className={LIST}>
          {firstPage.posts.length > 0 ? renderArticles(firstPage.posts) : empty}
        </div>
      }
    >
      <CurrentPage {...props} />
    </Suspense>
  );
}

function CurrentPage({ firstPage, category, renderArticles, empty, messageStyle }: Props) {
  const { page, pages, articles, failed, isChanging } = useArticlePage(firstPage, category);

  return (
    <div className={`${LIST} ${isChanging ? 'opacity-50' : ''}`} aria-busy={isChanging}>
      {failed ? (
        <div className={messageStyle}>Articles could not be loaded. Please refresh the page.</div>
      ) : articles.length > 0 ? (
        renderArticles(articles)
      ) : page > 1 ? (
        <div className={messageStyle}>There are no articles on this page.</div>
      ) : (
        empty
      )}
      <Pagination page={page} pages={pages} target="articles" />
    </div>
  );
}
