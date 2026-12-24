import { query } from '@/lib/db';
import type { Post } from '@/lib/types';

// What posts.safety_status holds. A writer's own draft and one waiting for review both
// have the status 'draft'; this tells them apart.
export const WRITER_DRAFT = 'Draft';
export const IN_REVIEW = 'Pending';
export const APPROVED = 'Approved';

/** SQL: the article is still being written, so it isn't in the review queue. */
export const IS_WRITER_DRAFT = `(LOWER(status) IS DISTINCT FROM 'published'
  AND safety_status IS NOT DISTINCT FROM '${WRITER_DRAFT}')`;

// The largest id the column can hold; a larger one would fail the whole query.
export const isPostId = (id: number) => Number.isInteger(id) && id > 0 && id <= 2147483647;

export interface OwnArticle {
  id: number;
  slug: string;
  title: string;
  category: string | null;
  image_url: string | null;
  updated_at: Date | null;
  state: 'draft' | 'review' | 'published';
}

/** Everything an account has written, the last changed first. */
export async function getOwnArticles(clerkId: string): Promise<OwnArticle[]> {
  const res = await query(
    `SELECT id, slug, title, category, image_url, updated_at,
       CASE WHEN LOWER(status) = 'published' THEN 'published'
            WHEN ${IS_WRITER_DRAFT} THEN 'draft'
            ELSE 'review' END AS state
     FROM posts
     WHERE clerk_id = $1
     ORDER BY updated_at DESC NULLS LAST, id DESC`,
    [clerkId]
  );
  return res.rows;
}

/** A draft to go on with, or null if it isn't this writer's or is no longer a draft. */
export async function getOwnDraft(clerkId: string, id: number): Promise<Post | null> {
  if (!isPostId(id)) return null;
  const res = await query(
    `SELECT id, slug, title, short_description, content, category, image_url, image_credit
     FROM posts
     WHERE id = $1 AND clerk_id = $2 AND ${IS_WRITER_DRAFT}`,
    [id, clerkId]
  );
  return res.rows[0] ?? null;
}
