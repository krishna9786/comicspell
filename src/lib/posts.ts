import { query } from '@/lib/db';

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

/** With the text and the dates, for what search engines read. */
export function findPublishedArticle(slug: string) {
  return findPublished(
    slug,
    `slug, title, short_description, image_url, content, category, author, clerk_id,
     created_at, updated_at`
  );
}
