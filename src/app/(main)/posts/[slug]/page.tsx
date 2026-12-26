import { notFound } from 'next/navigation';
import ArticleBody from '@/components/article/ArticleBody';
import ArticleView from '@/components/article/ArticleView';
import ReadNext from '@/components/article/ReadNext';
import { plainText } from '@/lib/article-seo';
import { formatDate } from '@/lib/format-date';
import { findAuthorSlug, findPublishedArticle, getFirstPage, getNextArticles } from '@/lib/posts';
import { repeatsText } from '@/lib/short-description';
import { toSlug } from '@/lib/slug';

// Made ahead of time and refreshed on publishing, like the home page.
export const revalidate = 300;

// The newest articles are made during the build, and any other on its first visit.
export async function generateStaticParams() {
  return (await getFirstPage()).posts.map(({ slug }) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export default async function ArticlePage({ params }: Props) {
  const post = await findPublishedArticle((await params).slug);
  if (!post) notFound();

  const author = post.author || 'Comicspell';
  const [authorPage, nextArticles] = await Promise.all([
    findAuthorSlug(post.clerk_id),
    getNextArticles(post),
  ]);
  const authorSlug = authorPage || toSlug(author) || 'admin';

  return (
    <ArticleView
      key={post.id}
      readNext={<ReadNext articles={nextArticles} />}
      article={{
        slug: post.slug,
        title: post.title,
        category: post.category,
        imageUrl: post.image_url,
        imageCredit: (post.image_credit ?? '').replace(/^image credit:\s*/i, '').trim(),
        author,
        authorHref: `/user-profile/${encodeURIComponent(authorSlug)}`,
        date: formatDate(post.published_on, { day: 'numeric', month: 'long', year: 'numeric' }),
        views: Number(post.views_count ?? 0),
        likes: Number(post.likes_count ?? 0),
      }}
    >
      {post.short_description && !repeatsText(post.short_description, plainText(post.content)) && (
        <p className="font-medium text-white text-lg md:text-xl">{post.short_description}</p>
      )}
      <div className="space-y-2">
        <ArticleBody content={post.content} />
      </div>
    </ArticleView>
  );
}
