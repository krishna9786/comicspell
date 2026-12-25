import type { Metadata } from 'next';
import { currentUser } from '@clerk/nextjs/server';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import CoverImage from '@/components/CoverImage';
import { articlePath } from '@/lib/article-seo';
import { getOwnArticles, type OwnArticle } from '@/lib/drafts';
import { categoryMood, findEditorCategory } from '@/lib/editor-categories';

export const metadata: Metadata = { title: 'My articles' };

const STATES = {
  draft: { label: 'Draft', note: 'Not sent to our editors yet.', chip: 'bg-zinc-800 text-white' },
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

function ArticleRow({ article }: { article: OwnArticle }) {
  const { label, note, chip } = STATES[article.state];
  const category = article.category ?? '';

  return (
    <li className="flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-[#121212] p-4 sm:flex-row sm:items-center">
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
          {note}
        </p>
        <p className="text-xs text-zinc-400">
          {category || 'No category yet'}
          {article.updated_at && `, last changed ${dateFormat.format(article.updated_at)}`}
        </p>
      </div>
      {article.state === 'draft' && (
        <Link
          href={`/write-for-us?draft=${article.id}`}
          className="rounded-xl bg-[#b5ff42] px-5 py-2.5 text-center text-sm font-bold text-black transition hover:bg-[#a2ef2d]"
        >
          Continue writing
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
    </li>
  );
}

export default async function MyArticlesPage() {
  const user = await currentUser();
  if (!user) redirect('/sign-in?redirect_url=%2Fwrite-for-us%2Fmy-articles');

  const articles = await getOwnArticles(user.id);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-4 sm:p-6">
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
