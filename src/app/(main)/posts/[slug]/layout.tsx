import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  articleJsonLd,
  articlePath,
  searchDescription,
  type SearchArticle,
} from '@/lib/article-seo';
import { findPublishedArticle } from '@/lib/posts';
import { getWriterPages } from '@/lib/profiles';

type Props = { children: React.ReactNode; params: Promise<{ slug: string }> };

// Shared by the metadata and the layout, so each visit looks the article up once.
// undefined means the database didn't answer, which must not look like a missing article.
const getPost = cache(async (slug: string) => {
  try {
    return await findPublishedArticle(slug);
  } catch (error) {
    console.error('Failed to look up the article for its page title:', error);
    return undefined;
  }
});

async function findAuthorSlug(post: SearchArticle & { clerk_id: string }) {
  try {
    return (await getWriterPages()).get(post.clerk_id) ?? null;
  } catch (error) {
    console.error('Failed to find the author page:', error);
    return null;
  }
}

export async function generateMetadata({ params }: Omit<Props, 'children'>): Promise<Metadata> {
  const post = await getPost((await params).slug);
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
      images: post.image_url ? [post.image_url] : undefined,
    },
    twitter: { card: post.image_url ? 'summary_large_image' : 'summary' },
  };
}

export default async function ArticleLayout({ children, params }: Props) {
  const post = await getPost((await params).slug);
  if (post === null) notFound();
  if (!post) return children;

  const jsonLd = articleJsonLd(post, await findAuthorSlug(post));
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
