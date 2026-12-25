import type { Metadata } from 'next';
import { currentUser } from '@clerk/nextjs/server';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import CoverImage from '@/components/CoverImage';
import { articlePath } from '@/lib/article-seo';
import RefreshWhile from '@/components/RefreshWhile';
import { getOwnArticles, type OwnArticle } from '@/lib/drafts';
import { categoryMood, findEditorCategory } from '@/lib/editor-categories';
import { changesFor } from '@/lib/review-score';

export const metadata: Metadata = { title: 'My articles' };

const STATES = {
  draft: { label: 'Draft', note: 'Not sent to our editors yet.', chip: 'bg-zinc-800 text-white' },
  changes: {
    label: 'Needs changes',
    note: 'Improve it and send it again.',
    chip: 'bg-[#ff7ac6] text-black',
  },
  review: {
    label: 'In review',
    note: 'Our editors are checking it.',
    chip: 'bg-[#ffb52e] text-black',
  },
  published: { label: 'Published', note: 'Live on the site.', chip: 'bg-[#b5ff42] text-black' },
};

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Berlin',
});

function Feedback({ article }: { article: OwnArticle }) {
  const review = article.review;
  // A check that didn't change the article was the admin's own, or is out of date.
  if (!review?.applied || !review.report || article.state === 'draft') return null;
  const { add, remove } =
    article.state === 'changes' ? changesFor(review.report) : { add: [], remove: [] };
  const lists = [
    { title: 'What we liked', items: review.report.strengths },
    { title: 'What to add', items: add },
    { title: 'What to change or remove', items: remove },
  ].filter((list) => list.items.length > 0);

  return (
    <details
      open={article.state === 'changes'}
      className="w-full rounded-xl border border-zinc-800 bg-black/40 px-4 py-3 text-sm text-zinc-300"
    >
      <summary className="cursor-pointer font-bold text-white">
        Feedback: {review.score} out of 100
      </summary>
      {lists.map((list) => (
        <div key={list.title} className="mt-3">
          <h3 className="font-bold text-white">{list.title}</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 wrap-anywhere">
            {list.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ))}
    </details>
  );
}

function ArticleRow({ article }: { article: OwnArticle }) {
  const { label, note, chip } = STATES[article.state];
  const isChecking = article.state === 'review' && article.review?.state === 'running';
  const category = article.category ?? '';

  return (
    <li className="space-y-4 rounded-2xl border border-zinc-800 bg-[#121212] p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <span
          className={`${article.image_url ? 'flex' : 'hidden sm:flex'} relative aspect-video w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 bg-black text-2xl sm:w-36`}
          style={{ borderColor: categoryMood(category).color }}
        >
          {article.image_url ? (
            <CoverImage imageUrl={article.image_url} />
          ) : (
            (findEditorCategory(category)?.icon ?? '✏️')
          )}
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <h2 className="text-lg font-bold leading-snug text-white wrap-anywhere">{article.title}</h2>
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-zinc-300">
            <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${chip}`}>{label}</span>
            {isChecking ? 'Our automatic check is reading it. This takes a few minutes.' : note}
          </p>
          <p className="text-xs text-zinc-400">
            {category || 'No category yet'}
            {article.updated_at && `, last changed ${dateFormat.format(article.updated_at)}`}
          </p>
        </div>
        {(article.state === 'draft' || article.state === 'changes') && (
          <Link
            href={`/write-for-us?draft=${article.id}`}
            className="rounded-xl bg-[#b5ff42] px-5 py-2.5 text-center text-sm font-bold text-black transition hover:bg-[#a2ef2d]"
          >
            {article.state === 'changes' ? 'Improve and send again' : 'Continue writing'}
          </Link>
        )}
        {article.state === 'published' && (
          <Link
            href={articlePath(article.slug)}
            className="rounded-xl border border-zinc-700 px-5 py-2.5 text-center text-sm font-bold text-white transition hover:bg-zinc-800"
          >
            View article
          </Link>
        )}
      </div>
      <Feedback article={article} />
    </li>
  );
}

export default async function MyArticlesPage() {
  const user = await currentUser();
  if (!user) redirect('/sign-in?redirect_url=%2Fwrite-for-us%2Fmy-articles');

  const articles = await getOwnArticles(user.id);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-4 sm:p-6">
      <RefreshWhile active={articles.some((article) => article.review?.state === 'running')} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-5xl tracking-wide text-white [font-family:var(--font-comic),Impact,sans-serif]">
          My articles
        </h1>
        <Link
          href="/write-for-us"
          className="rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-zinc-800"
        >
          Write a new article
        </Link>
      </div>

      {articles.length === 0 ? (
        <p className="rounded-2xl border-2 border-dashed border-zinc-700 p-10 text-center text-zinc-300">
          Nothing here yet. Drafts you save and articles you send will show up here.
        </p>
      ) : (
        <ul className="space-y-3">
          {articles.map((article) => (
            <ArticleRow key={article.id} article={article} />
          ))}
        </ul>
      )}
    </div>
  );
}
