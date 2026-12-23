import { query } from '@/lib/db';

export async function findPublishedPost(rawSlug: string) {
  let slug: string;
  try {
    slug = decodeURIComponent(rawSlug).trim();
  } catch {
    return null;
  }
  const res = await query(
    `SELECT id, slug, title, short_description, image_url, views_count, likes_count
     FROM posts
     WHERE LOWER(status) = 'published' AND (slug = $1 OR id::text = $1)
     ORDER BY (slug = $1) DESC
     LIMIT 1`,
    [slug]
  );
  return res.rows[0] || null;
}
