// src/app/api/posts/[slug]/engagement/route.ts
import { NextResponse } from 'next/server';
import { Pool } from 'pg';
import { getAuth } from '@clerk/nextjs/server';
import type { NextRequest } from 'next/server';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

async function ensureEngagementTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS post_likes (
      id SERIAL PRIMARY KEY,
      post_id INTEGER NOT NULL,
      user_id TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE (post_id, user_id)
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS post_saves (
      id SERIAL PRIMARY KEY,
      post_id INTEGER NOT NULL,
      user_id TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE (post_id, user_id)
    );
  `);
}

async function findPostBySlugOrId(rawSlug: string) {
  const decoded = decodeURIComponent(rawSlug).trim();
  const numericId = /^\d+$/.test(decoded) ? Number(decoded) : null;

  const res = await pool.query(
    `
    SELECT id, slug, views_count, likes_count
    FROM posts
    WHERE slug = $1 OR ($2::int IS NOT NULL AND id = $2::int)
    LIMIT 1
    `,
    [decoded, numericId]
  );

  return res.rows[0] || null;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    await ensureEngagementTables();
    const { slug } = await context.params;
    const post = await findPostBySlugOrId(slug);

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const { userId } = getAuth(request);

    const [likesRes, savesRes, userLikeRes, userSaveRes] = await Promise.all([
      pool.query(`SELECT COUNT(*)::int AS count FROM post_likes WHERE post_id = $1`, [post.id]),
      pool.query(`SELECT COUNT(*)::int AS count FROM post_saves WHERE post_id = $1`, [post.id]),
      userId
        ? pool.query(
            `SELECT 1 FROM post_likes WHERE post_id = $1 AND user_id = $2 LIMIT 1`,
            [post.id, userId]
          )
        : Promise.resolve({ rows: [] }),
      userId
        ? pool.query(
            `SELECT 1 FROM post_saves WHERE post_id = $1 AND user_id = $2 LIMIT 1`,
            [post.id, userId]
          )
        : Promise.resolve({ rows: [] }),
    ]);

    const likesCount = Math.max(
      Number(post.likes_count || 0),
      Number(likesRes.rows[0]?.count || 0)
    );

    return NextResponse.json(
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
    const post = await findPostBySlugOrId(slug);

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const body = await request.json();
    const action = body?.action;

    if (action === 'view') {
      const updated = await pool.query(
        `
        UPDATE posts
        SET views_count = COALESCE(views_count, 0) + 1
        WHERE id = $1
        RETURNING views_count
        `,
        [post.id]
      );

      return NextResponse.json(
        {
          success: true,
          viewsCount: Number(updated.rows[0]?.views_count || 0),
        },
        { status: 200 }
      );
    }

    const { userId } = getAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (action === 'like') {
      const existing = await pool.query(
        `SELECT id FROM post_likes WHERE post_id = $1 AND user_id = $2 LIMIT 1`,
        [post.id, userId]
      );

      let liked = false;
      if (existing.rows.length > 0) {
        await pool.query(`DELETE FROM post_likes WHERE post_id = $1 AND user_id = $2`, [
          post.id,
          userId,
        ]);
        liked = false;
      } else {
        await pool.query(
          `INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [post.id, userId]
        );
        liked = true;
      }

      const countRes = await pool.query(
        `SELECT COUNT(*)::int AS count FROM post_likes WHERE post_id = $1`,
        [post.id]
      );
      const likesCount = Number(countRes.rows[0]?.count || 0);

      await pool.query(`UPDATE posts SET likes_count = $1 WHERE id = $2`, [
        likesCount,
        post.id,
      ]);

      return NextResponse.json({ success: true, liked, likesCount }, { status: 200 });
    }

    if (action === 'save') {
      const existing = await pool.query(
        `SELECT id FROM post_saves WHERE post_id = $1 AND user_id = $2 LIMIT 1`,
        [post.id, userId]
      );

      let saved = false;
      if (existing.rows.length > 0) {
        await pool.query(`DELETE FROM post_saves WHERE post_id = $1 AND user_id = $2`, [
          post.id,
          userId,
        ]);
        saved = false;
      } else {
        await pool.query(
          `INSERT INTO post_saves (post_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [post.id, userId]
        );
        saved = true;
      }

      const savesRes = await pool.query(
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