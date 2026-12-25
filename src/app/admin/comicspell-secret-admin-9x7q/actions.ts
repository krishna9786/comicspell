'use server';

import { currentUser } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { runReview, startReview } from '@/lib/article-review';
import { query } from '@/lib/db';
import { APPROVED, IN_REVIEW, IS_WRITER_DRAFT, WRITER_DRAFT, isPostId } from '@/lib/drafts';
import { toSlug } from '@/lib/slug';

const ADMIN_PATH = '/admin/comicspell-secret-admin-9x7q';

// The site shows posts by `status`; `is_published` is kept in step with it.
// A draft that was never sent for review stays out of the queue.
// The publish date is set when a post goes live, not on every later edit.
const SET_PUBLISHED = (n: number) => `
  status = CASE WHEN $${n}::boolean THEN 'published' ELSE 'draft' END,
  is_published = $${n}::boolean,
  safety_status = CASE
    WHEN $${n}::boolean THEN '${APPROVED}'
    WHEN ${IS_WRITER_DRAFT} THEN '${WRITER_DRAFT}'
    ELSE '${IN_REVIEW}'
  END,
  published_on = CASE
    WHEN $${n}::boolean AND LOWER(status) IS DISTINCT FROM 'published' THEN CURRENT_DATE
    ELSE published_on
  END,
  updated_at = NOW()`;

export async function updateStatus(formData: FormData) {
  await requireAdmin();
  const publish = formData.get('isPublished') === 'true';

  await query(`UPDATE posts SET ${SET_PUBLISHED(1)} WHERE id = $2`, [
    publish,
    formData.get('postId'),
  ]);

  // The article's own page and every list it is in, and this admin page.
  revalidatePath('/', 'layout');
}

/** Checks one article now. Only one that waits for review is moved by the result. */
export async function checkArticle(formData: FormData) {
  await requireAdmin();
  const postId = Number(formData.get('postId'));
  if (!isPostId(postId)) return;
  const reviewId = await startReview(postId, false);
  if (reviewId !== null) after(() => runReview(reviewId, postId));
  revalidatePath(ADMIN_PATH);
}

export async function savePost(formData: FormData): Promise<{ error?: string }> {
  const { userId } = await requireAdmin();
  const text = (name: string) => String(formData.get(name) ?? '').trim();

  const postId = text('postId');
  const title = text('title');
  if (!title) return { error: 'Please enter a post title.' };

  const publish = text('status') === 'published';
  const fields = [
    title,
    text('short_description'),
    text('category') || (publish ? 'Marvel' : ''),
    text('image_url'),
    text('image_credit'),
    text('content'),
    publish,
  ];

  if (postId) {
    // Keep the slug and author: links to the article and its byline must survive an edit.
    await query(
      `UPDATE posts
       SET title = $1, short_description = $2, category = $3, image_url = $4,
           image_credit = $5, content = $6, ${SET_PUBLISHED(7)}
       WHERE id = $8`,
      [...fields, postId]
    );
  } else {
    const user = await currentUser();
    try {
      await query(
        `INSERT INTO posts (
           title, short_description, category, image_url, image_credit, content,
           is_published, status, safety_status, published_on, slug, author, clerk_id
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7::boolean,
           CASE WHEN $7::boolean THEN 'published' ELSE 'draft' END,
           CASE WHEN $7::boolean THEN '${APPROVED}' ELSE '${WRITER_DRAFT}' END,
           CASE WHEN $7::boolean THEN CURRENT_DATE END,
           $8, $9, $10
         )`,
        [...fields, toSlug(title) || `post-${Date.now()}`, user?.fullName || 'Krishna Nand', userId]
      );
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        return { error: 'An article with this title already exists. Please change the title.' };
      }
      throw error;
    }
  }

  // The article's own page and every list it is in, and this admin page.
  revalidatePath('/', 'layout');
  redirect(`${ADMIN_PATH}?tab=all`);
}
