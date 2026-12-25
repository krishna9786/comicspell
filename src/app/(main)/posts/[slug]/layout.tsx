import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { coverSrc } from '@/lib/cover';
import { articleJsonLd, articlePath, searchDescription } from '@/lib/article-seo';
import { findAuthorSlug, findPublishedArticle } from '@/lib/posts';

type Props = { children: React.ReactNode; params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Omit<Props, 'children'>): Promise<Metadata> {
  const post = await findPublishedArticle((await params).slug);
  if (!post) return {};

  const url = articlePath(post.slug);
  const description = searchDescription(post);
  return {
    title: post.title,
    description,
    authors: post.author ? [{ name: post.author }] : undefined,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      siteName: 'Comicspell',
      url,
      title: post.title,
      description,
      publishedTime: post.created_at?.toISOString(),
      modifiedTime: (post.updated_at ?? post.created_at)?.toISOString(),
      section: post.category || undefined,
      images: post.image_url ? [coverSrc(post.image_url)] : undefined,
    },
    twitter: { card: post.image_url ? 'summary_large_image' : 'summary' },
  };
}

export default async function ArticleLayout({ children, params }: Props) {
  const post = await findPublishedArticle((await params).slug);
  if (!post) notFound();

  const jsonLd = articleJsonLd(post, await findAuthorSlug(post.clerk_id));
  return (
    <>
      <script
        type="application/ld+json"
        // Escaped, so nothing in an article can close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      {children}
    </>
  );
}
