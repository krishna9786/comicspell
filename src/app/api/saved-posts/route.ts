// src/app/api/saved-posts/route.ts
import { NextResponse } from 'next/server';
import { Pool } from 'pg';
import { getAuth } from '@clerk/nextjs/server';
import type { NextRequest } from 'next/server';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export async function GET(request: NextRequest) {
  try {
    const { userId } = getAuth(request);
    if (!userId) {
      return NextResponse.json({ posts: [] }, { status: 200 });
    }

    const res = await pool.query(
      `SELECT
         p.id,
         p.title,
         p.slug,
         p.short_description,
         p.author,
         p.published_on,
         p.image_url,
         p.category,
         p.views_count,
         p.likes_count,
         ps.created_at AS saved_at
       FROM post_saves ps
       INNER JOIN posts p ON p.id = ps.post_id
       WHERE ps.user_id = $1
       ORDER BY ps.created_at DESC, ps.id DESC`,
      [userId]
    );

    return NextResponse.json({ posts: res.rows }, { status: 200 });
  } catch (error) {
    console.error('GET /api/saved-posts error:', error);
    return NextResponse.json({ error: 'Failed to load saved posts' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userId } = getAuth(request);
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const postId = searchParams.get('postId');
    const numericPostId = postId ? Number(postId) : NaN;

    if (!postId || !Number.isFinite(numericPostId)) {
      return NextResponse.json({ error: 'Valid postId is required' }, { status: 400 });
    }

    await pool.query(
      `DELETE FROM post_saves WHERE user_id = $1 AND post_id = $2`,
      [userId, numericPostId]
    );

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('DELETE /api/saved-posts error:', error);
    return NextResponse.json({ error: 'Failed to remove saved post' }, { status: 500 });
  }
}