// src/app/api/posts/[slug]/comments/route.ts
import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import type { NextRequest } from 'next/server';
import { getAvatars } from '@/lib/avatars';
import { query } from '@/lib/db';
import { findPublishedPost } from '@/lib/posts';

const MAX_NAME = 80;
const MAX_BODY = 5000;

type Context = { params: Promise<{ slug: string }> };

async function withAvatar(comment: object, userId: string) {
  const avatars = await getAvatars([userId]);
  return { ...comment, avatar_url: avatars.get(userId) ?? null };
}

export async function GET(_request: NextRequest, context: Context) {
  try {
    const { slug } = await context.params;
    const post = await findPublishedPost(slug);
    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const { userId } = await auth();

    // The newest 200 threads, each with all of its replies.
    const [commentsRes, reactionsRes] = await Promise.all([
      query(
        `WITH RECURSIVE thread AS (
           (SELECT id, user_id, parent_id, reply_to_name, author_name, body, created_at
            FROM post_comments
            WHERE post_id = $1 AND parent_id IS NULL
            ORDER BY created_at DESC, id DESC
            LIMIT 200)
           UNION ALL
           SELECT c.id, c.user_id, c.parent_id, c.reply_to_name, c.author_name, c.body, c.created_at
           FROM post_comments c
           INNER JOIN thread t ON c.parent_id = t.id
         )
         SELECT * FROM thread ORDER BY created_at DESC, id DESC`,
        [post.id]
      ),
      query(
        `SELECT r.comment_id, r.reaction, COUNT(*)::int AS count,
                COALESCE(BOOL_OR(r.user_id = $2::text), FALSE) AS mine
         FROM comment_reactions r
         INNER JOIN post_comments c ON c.id = r.comment_id
         WHERE c.post_id = $1
         GROUP BY r.comment_id, r.reaction`,
        [post.id, userId]
      ),
    ]);

    const avatars = await getAvatars(commentsRes.rows.map((row) => row.user_id));
    const comments = commentsRes.rows.map(({ user_id, ...row }) => ({
      ...row,
      avatar_url: avatars.get(user_id) ?? null,
      vibes: {} as Record<string, number>,
      user_vibe: null as string | null,
    }));
    const byId = new Map(comments.map((comment) => [comment.id, comment]));
    for (const row of reactionsRes.rows) {
      const comment = byId.get(row.comment_id);
      if (!comment) continue;
      comment.vibes[row.reaction] = row.count;
      if (row.mine) comment.user_vibe = row.reaction;
    }
    return NextResponse.json(comments, { status: 200 });
  } catch (error) {
    console.error('GET /api/posts/[slug]/comments error:', error);
    return NextResponse.json({ error: 'Failed to load comments' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, context: Context) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const input = await request.json();
    const authorName = typeof input?.author_name === 'string' ? input.author_name.trim() : '';
    const body = typeof input?.body === 'string' ? input.body.trim() : '';
    if (!authorName || !body || authorName.length > MAX_NAME || body.length > MAX_BODY) {
      return NextResponse.json({ error: 'A name and a comment are required' }, { status: 400 });
    }

    // The comment or reply being answered, if any.
    const replyToId = input?.reply_to_id ?? null;
    if (replyToId !== null && !Number.isInteger(replyToId)) {
      return NextResponse.json({ error: 'Invalid reply target' }, { status: 400 });
    }

    const { slug } = await context.params;
    const post = await findPublishedPost(slug);
    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    if (replyToId !== null) {
      const reply = await query(
        `INSERT INTO post_comments (post_id, user_id, author_name, body, parent_id, reply_to_name)
         SELECT $1, $2, $3, $4, target.id, target.author_name
         FROM post_comments target
         WHERE target.id::text = $5::text AND target.post_id = $1
         RETURNING id, parent_id, reply_to_name, author_name, body, created_at`,
        [post.id, userId, authorName, body, String(replyToId)]
      );
      if (reply.rows.length === 0) {
        return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
      }
      return NextResponse.json(await withAvatar(reply.rows[0], userId), { status: 201 });
    }

    const res = await query(
      `INSERT INTO post_comments (post_id, user_id, author_name, body)
       VALUES ($1, $2, $3, $4)
       RETURNING id, author_name, body, created_at`,
      [post.id, userId, authorName, body]
    );
    return NextResponse.json(await withAvatar(res.rows[0], userId), { status: 201 });
  } catch (error) {
    console.error('POST /api/posts/[slug]/comments error:', error);
    return NextResponse.json({ error: 'Failed to save comment' }, { status: 500 });
  }
}
