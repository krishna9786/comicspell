import 'server-only';
import { cache } from 'react';
import type { SearchArticle } from '@/lib/article-seo';
import { query } from '@/lib/db';
import { PAGE_SIZE } from '@/lib/paging';
import { getWriterPages } from '@/lib/profiles';
import { toSlug } from '@/lib/slug';
import type { Post } from '@/lib/types';

export const LIST_COLUMNS = `id, slug, title, short_description, author, category, image_url,
  image_credit, status, is_published, published_on, created_at, views_count, likes_count`;

// Sent with each article instead of its writer's account id.
export async function withAuthorPages(rows: Record<string, unknown>[]) {
  let pages = new Map<string, string>();
  try {
    if (rows.length > 0) pages = await getWriterPages();
  } catch (error) {
    // Articles are still worth showing; their links fall back to the name.
    console.error('Failed to find author pages:', error);
  }
  return rows.map(({ clerk_id, ...post }) => ({
    ...post,
    author_slug: pages.get(clerk_id as string) ?? null,
  }));
}

// The same slug rule as toSlug(), in SQL.
export const slugOf = (column: string) =>
  `TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(${column}), '[^a-z0-9]+', '-', 'g'))`;

// Category names have varied between the editor and the site.
const CATEGORY_ALIASES: Record<string, string[]> = {
  anime: ['anime', 'anime-manga'],
  'dc-comics': ['dc-comics', 'dc'],
  'k-drama': ['k-drama', 'kdrama'],
  'movies-series': ['movies-series', 'movie-series'],
};

export function categoryNames(category: string) {
  const slug = toSlug(category);
  return CATEGORY_ALIASES[slug] ?? [slug];
}

/** One page of published posts, newest first, and how many there are in all. */
export async function getArticlePage(page: number, category: string | null) {
  const names = category ? categoryNames(category) : null;
  const where = `LOWER(status) = 'published'
    AND ($1::text[] IS NULL OR ${slugOf('category')} = ANY($1))`;

  const [posts, count] = await Promise.all([
    query(
      `SELECT ${LIST_COLUMNS}, clerk_id FROM posts
       WHERE ${where}
       ORDER BY id DESC
       LIMIT $2 OFFSET $3`,
      [names, PAGE_SIZE, (page - 1) * PAGE_SIZE]
    ),
    query(`SELECT COUNT(*)::int AS total FROM posts WHERE ${where}`, [names]),
  ]);
  return { posts: await withAuthorPages(posts.rows), total: count.rows[0].total as number };
}

export type ArticlePage = { posts: Post[]; total: number };

/**
 * The first page of a list, put into the page's own HTML. An error is passed on, so
 * that a database problem keeps the last good copy of the page instead of an empty one.
 */
export async function getFirstPage(category: string | null = null): Promise<ArticlePage> {
  // A build without a database still succeeds.
  if (!process.env.DATABASE_URL) return { posts: [], total: 0 };
  // Dates become text, as they are in the API's answers.
  return JSON.parse(JSON.stringify(await getArticlePage(1, category)));
}

async function findPublished(rawSlug: string, columns: string) {
  let slug: string;
  try {
    slug = decodeURIComponent(rawSlug).trim();
  } catch {
    return null;
  }
  const res = await query(
    `SELECT ${columns}
     FROM posts
     WHERE LOWER(status) = 'published' AND (slug = $1 OR id::text = $1)
     ORDER BY (slug = $1) DESC
     LIMIT 1`,
    [slug]
  );
  return res.rows[0] || null;
}

export function findPublishedPost(slug: string) {
  return findPublished(
    slug,
    'id, slug, title, short_description, image_url, views_count, likes_count'
  );
}

export interface PublishedArticle extends SearchArticle {
  id: number;
  image_credit: string | null;
  clerk_id: string;
  published_on: Date | null;
  views_count: number;
  likes_count: number;
}

/** The whole article. Its page asks in several places, but the database only once. */
export const findPublishedArticle = cache(
  (slug: string): Promise<PublishedArticle | null> =>
    findPublished(
      slug,
      `id, slug, title, short_description, image_url, image_credit, content, category, author,
       clerk_id, published_on, created_at, updated_at, views_count, likes_count`
    )
);

export type NextArticle = Pick<PublishedArticle, 'id' | 'slug' | 'title' | 'category' | 'image_url'>;

const NEXT_ARTICLES = 3;

/**
 * What to read after an article: its category first, then the rest. Each goes on with the
 * next older one and starts over at the newest, so that every article gets recommended.
 */
export async function getNextArticles(
  { id, category }: Pick<PublishedArticle, 'id' | 'category'>
): Promise<NextArticle[]> {
  const res = await query(
    `SELECT id, slug, title, category, image_url
     FROM posts
     WHERE LOWER(status) = 'published' AND id <> $1
     ORDER BY COALESCE(${slugOf('category')} = ANY($2), FALSE) DESC, id < $1 DESC, id DESC
     LIMIT $3`,
    [id, category ? categoryNames(category) : [], NEXT_ARTICLES]
  );
  return res.rows;
}

/** The address of the profile page of an article's writer. */
export const findAuthorSlug = cache(async (clerkId: string) => {
  try {
    return (await getWriterPages()).get(clerkId) ?? null;
  } catch (error) {
    console.error('Failed to find the author page:', error);
    return null;
  }
});
