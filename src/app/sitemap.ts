import type { MetadataRoute } from 'next';
import { categories } from '@/lib/categories';
import { query } from '@/lib/db';
import { JOBS } from '@/lib/jobs';
import { SITE_URL } from '@/lib/site';

// Built on request, so new articles appear without a deploy.
export const dynamic = 'force-dynamic';

const PAGES = [
  '',
  '/about',
  '/mission',
  '/contact',
  '/careers',
  '/privacy-policy',
  '/terms',
  '/disclaimer',
  '/dmca',
  '/cookies',
];

async function getArticles(): Promise<MetadataRoute.Sitemap> {
  try {
    const res = await query(
      `SELECT slug, updated_at FROM posts
       WHERE LOWER(status) = 'published'
       ORDER BY id DESC
       LIMIT 40000`
    );
    return res.rows.map((post) => ({
      url: `${SITE_URL}/posts/${encodeURIComponent(post.slug)}`,
      lastModified: post.updated_at ?? undefined,
    }));
  } catch (error) {
    // The other pages are still worth listing.
    console.error('Failed to list articles in the sitemap:', error);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [
    ...PAGES.map((path) => ({ url: `${SITE_URL}${path}` })),
    ...Object.keys(categories).map((slug) => ({ url: `${SITE_URL}/category/${slug}` })),
    ...JOBS.map(({ slug }) => ({ url: `${SITE_URL}/careers/${slug}` })),
    ...(await getArticles()),
  ];
}
