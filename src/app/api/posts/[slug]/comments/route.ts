// src/app/api/posts/[slug]/comments/route.ts
import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import type { NextRequest } from 'next/server';
import { query } from '@/lib/db';
import { findPublishedPost } from '@/lib/posts';

const MAX_NAME = 80;
const MAX_BODY = 5000;

type Context = { params: Promise<{ slug: string }> };

export async function GET(_request: NextRequest, context: Context) {
  try {
    const { slug } = await context.params;
    const post = await findPublishedPost(slug);
    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const res = await query(
      `SELECT id, author_name, body, created_at
       FROM post_comments
       WHERE post_id = $1
       ORDER BY created_at DESC, id DESC
       LIMIT 200`,
      [post.id]
    );
    return NextResponse.json(res.rows, { status: 200 });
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

    const { slug } = await context.params;
    const post = await findPublishedPost(slug);
    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const res = await query(
      `INSERT INTO post_comments (post_id, user_id, author_name, body)
       VALUES ($1, $2, $3, $4)
       RETURNING id, author_name, body, created_at`,
      [post.id, userId, authorName, body]
    );
    return NextResponse.json(res.rows[0], { status: 201 });
  } catch (error) {
    console.error('POST /api/posts/[slug]/comments error:', error);
    return NextResponse.json({ error: 'Failed to save comment' }, { status: 500 });
  }
}
