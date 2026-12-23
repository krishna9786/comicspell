// src/app/api/posts/[slug]/comments/[commentId]/reaction/route.ts
import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import type { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { findPublishedPost } from '@/lib/posts';
import { isVibeKey } from '@/lib/vibes';

type Context = { params: Promise<{ slug: string; commentId: string }> };

/** Sets the signed-in user's one reaction to a comment; null removes it. */
export async function PUT(request: NextRequest, context: Context) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const input = await request.json();
    const reaction = input?.reaction;
    if (reaction !== null && !isVibeKey(reaction)) {
      return NextResponse.json({ error: 'Unknown reaction' }, { status: 400 });
    }

    const { slug, commentId } = await context.params;
    const post = await findPublishedPost(slug);
    const comment = post
      ? await query(`SELECT id FROM post_comments WHERE post_id = $1 AND id::text = $2`, [
          post.id,
          commentId,
        ])
      : null;
    const id = comment?.rows[0]?.id;
    if (!id) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
    }

    if (reaction === null) {
      await query(`DELETE FROM comment_reactions WHERE comment_id = $1 AND user_id = $2`, [
        id,
        userId,
      ]);
    } else {
      await query(
        `INSERT INTO comment_reactions (comment_id, user_id, reaction)
         VALUES ($1, $2, $3)
         ON CONFLICT (comment_id, user_id) DO UPDATE SET reaction = EXCLUDED.reaction`,
        [id, userId, reaction]
      );
    }

    const counts = await query(
      `SELECT reaction, COUNT(*)::int AS count
       FROM comment_reactions
       WHERE comment_id = $1
       GROUP BY reaction`,
      [id]
    );
    const vibes: Record<string, number> = {};
    for (const row of counts.rows) vibes[row.reaction] = row.count;
    return NextResponse.json({ vibes, user_vibe: reaction }, { status: 200 });
  } catch (error) {
    console.error('PUT /api/posts/[slug]/comments/[commentId]/reaction error:', error);
    return NextResponse.json({ error: 'Failed to save reaction' }, { status: 500 });
  }
}
