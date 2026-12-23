// src/app/api/posts/[slug]/engagement/route.ts
import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import type { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { findPublishedPost } from '@/lib/posts';
import { ensureVisitorCookie, recordView } from '@/lib/views';

let tablesReady: Promise<void> | undefined;

// Once per server process, not on every request.
function ensureEngagementTables() {
  tablesReady ??= createEngagementTables().catch((error) => {
    tablesReady = undefined;
    throw error;
  });
  return tablesReady;
}

async function createEngagementTables() {
  await query(`
    CREATE TABLE IF NOT EXISTS post_likes (
      id SERIAL PRIMARY KEY,
      post_id INTEGER NOT NULL,
      user_id TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE (post_id, user_id)
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS post_saves (
      id SERIAL PRIMARY KEY,
      post_id INTEGER NOT NULL,
      user_id TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE (post_id, user_id)
    );
  `);
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    await ensureEngagementTables();
    const { slug } = await context.params;
    const post = await findPublishedPost(slug);

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const { userId } = await auth();

    const [likesRes, savesRes, userLikeRes, userSaveRes] = await Promise.all([
      query(`SELECT COUNT(*)::int AS count FROM post_likes WHERE post_id = $1`, [post.id]),
      query(`SELECT COUNT(*)::int AS count FROM post_saves WHERE post_id = $1`, [post.id]),
      userId
        ? query(
            `SELECT 1 FROM post_likes WHERE post_id = $1 AND user_id = $2 LIMIT 1`,
            [post.id, userId]
          )
        : Promise.resolve({ rows: [] }),
      userId
        ? query(
            `SELECT 1 FROM post_saves WHERE post_id = $1 AND user_id = $2 LIMIT 1`,
            [post.id, userId]
          )
        : Promise.resolve({ rows: [] }),
    ]);

    const likesCount = Math.max(
      Number(post.likes_count || 0),
      Number(likesRes.rows[0]?.count || 0)
    );

    const response = NextResponse.json(
      {
        postId: post.id,
        slug: post.slug,
        viewsCount: Number(post.views_count || 0),
        likesCount,
        savesCount: Number(savesRes.rows[0]?.count || 0),
        liked: userLikeRes.rows.length > 0,
        saved: userSaveRes.rows.length > 0,
      },
      { status: 200 }
    );
    ensureVisitorCookie(request, response);
    return response;
  } catch (error) {
    console.error('GET /api/posts/[slug]/engagement error:', error);
    return NextResponse.json({ error: 'Failed to load engagement' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    await ensureEngagementTables();
    const { slug } = await context.params;
    const post = await findPublishedPost(slug);

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const body = await request.json();
    const action = body?.action;

    const { userId } = await auth();

    if (action === 'view') {
      const newTotal = await recordView(request, post.id, userId);
      return NextResponse.json(
        {
          success: true,
          counted: newTotal !== null,
          viewsCount: newTotal ?? Number(post.views_count || 0),
        },
        { status: 200 }
      );
    }

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (action === 'like') {
      const existing = await query(
        `SELECT id FROM post_likes WHERE post_id = $1 AND user_id = $2 LIMIT 1`,
        [post.id, userId]
      );

      let liked = false;
      if (existing.rows.length > 0) {
        await query(`DELETE FROM post_likes WHERE post_id = $1 AND user_id = $2`, [
          post.id,
          userId,
        ]);
        liked = false;
      } else {
        await query(
          `INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [post.id, userId]
        );
        liked = true;
      }

      const countRes = await query(
        `SELECT COUNT(*)::int AS count FROM post_likes WHERE post_id = $1`,
        [post.id]
      );
      const likesCount = Number(countRes.rows[0]?.count || 0);

      await query(`UPDATE posts SET likes_count = $1 WHERE id = $2`, [
        likesCount,
        post.id,
      ]);

      return NextResponse.json({ success: true, liked, likesCount }, { status: 200 });
    }

    if (action === 'save') {
      // The page says which state it wants. A plain toggle could do the opposite
      // of what the reader clicked if they changed it in another tab.
      const saved = body?.saved;
      if (typeof saved !== 'boolean') {
        return NextResponse.json({ error: 'saved must be true or false' }, { status: 400 });
      }

      if (saved) {
        await query(
          `INSERT INTO post_saves (post_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [post.id, userId]
        );
      } else {
        await query(`DELETE FROM post_saves WHERE post_id = $1 AND user_id = $2`, [
          post.id,
          userId,
        ]);
      }

      const savesRes = await query(
        `SELECT COUNT(*)::int AS count FROM post_saves WHERE post_id = $1`,
        [post.id]
      );

      return NextResponse.json(
        {
          success: true,
          saved,
          savesCount: Number(savesRes.rows[0]?.count || 0),
        },
        { status: 200 }
      );
    }

    return NextResponse.json({ error: 'Invalid engagement action' }, { status: 400 });
  } catch (error) {
    console.error('POST /api/posts/[slug]/engagement error:', error);
    return NextResponse.json({ error: 'Failed to update engagement' }, { status: 500 });
  }
}