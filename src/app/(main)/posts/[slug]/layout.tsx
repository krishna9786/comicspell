import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { findPublishedPost } from '@/lib/posts';

type Props = { children: React.ReactNode; params: Promise<{ slug: string }> };

// Shared by the metadata and the layout, so each visit looks the article up once.
// undefined means the database didn't answer, which must not look like a missing article.
const getPost = cache(async (slug: string) => {
  try {
    return await findPublishedPost(slug);
  } catch (error) {
    console.error('Failed to look up the article for its page title:', error);
    return undefined;
  }
});

export async function generateMetadata({ params }: Omit<Props, 'children'>): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return {};

  const url = `/posts/${encodeURIComponent(post.slug)}`;
  const description = post.short_description || undefined;
  return {
    title: post.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      siteName: 'Comicspell',
      url,
      title: post.title,
      description,
      images: post.image_url ? [post.image_url] : undefined,
    },
    twitter: { card: post.image_url ? 'summary_large_image' : 'summary' },
  };
}

export default async function ArticleLayout({ children, params }: Props) {
  if ((await getPost((await params).slug)) === null) notFound();
  return children;
}
