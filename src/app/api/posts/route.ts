// src/app/api/posts/route.ts
import { NextResponse } from 'next/server';
import { Pool } from 'pg';
import { getAuth } from '@clerk/nextjs/server';
import type { NextRequest } from 'next/server';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

function toSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// GET: Fetch posts for spotlight, categories, admin (?all=true), or the homepage repeater
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const spotlight = searchParams.get('spotlight');
    const category = searchParams.get('category');
    const all = searchParams.get('all');
    const limit = searchParams.get('limit');

    let result;

    if (all === 'true') {
      const { userId } = getAuth(request);
      if (!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      result = await pool.query(`
        SELECT * FROM posts
        ORDER BY id DESC
      `);
    } else if (spotlight === 'true') {
      result = await pool.query(`
        SELECT * FROM posts
        WHERE is_spotlight = TRUE AND LOWER(status) = 'published'
        ORDER BY id DESC
        LIMIT 7
      `);
    } else if (category) {
      const cleanCategory = category.trim();
      const categorySlugParam = toSlug(cleanCategory);
      result = await pool.query(
        `
        SELECT * FROM posts
        WHERE LOWER(status) = 'published'
          AND (
            LOWER(category_slug) = LOWER($1)
            OR LOWER(category_slug) = LOWER($2)
            OR LOWER(category) = LOWER($1)
          )
        ORDER BY id DESC
      `,
        [cleanCategory, categorySlugParam]
      );
    } else {
      const parsedLimit = limit ? parseInt(limit, 10) : 10;
      const limitVal = Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : 10;
      result = await pool.query(
        `
        SELECT * FROM posts
        WHERE LOWER(status) = 'published'
        ORDER BY id DESC
        LIMIT $1
      `,
        [limitVal]
      );
    }

    return NextResponse.json(result.rows, { status: 200 });
  } catch (error) {
    console.error('GET /api/posts error:', error);
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}

// POST: Create/Publish a new post
export async function POST(req: NextRequest) {
  try {
    const { userId } = getAuth(req);

    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const {
      title,
      slug,
      description,
      image,
      imageUrl,
      image_url,
      category,
      categorySlug,
      author,
      authorSlug,
      isSpotlight,
      status,
    } = body;

    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    const cleanSlug = toSlug(typeof slug === 'string' && slug.trim() ? slug : cleanTitle);

    if (!cleanTitle || !cleanSlug) {
      return NextResponse.json({ error: 'Title and slug are required' }, { status: 400 });
    }

    const resolvedImage = image || image_url || imageUrl || '';
    const cleanCategory = typeof category === 'string' ? category.trim() : '';
    const resolvedCategorySlug =
      typeof categorySlug === 'string' && categorySlug.trim()
        ? toSlug(categorySlug)
        : toSlug(cleanCategory);
    const cleanAuthor =
      typeof author === 'string' && author.trim() ? author.trim() : 'Krishna Nand';
    const resolvedAuthorSlug =
      typeof authorSlug === 'string' && authorSlug.trim()
        ? toSlug(authorSlug)
        : toSlug(cleanAuthor) || 'admin';
    const normalizedStatus =
      typeof status === 'string' && status.toLowerCase() === 'published'
        ? 'published'
        : 'draft';

    const query = `
      INSERT INTO posts (
        clerk_id,
        title,
        slug,
        description,
        image,
        image_url,
        category,
        category_slug,
        author,
        author_slug,
        is_spotlight,
        status,
        created_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
      RETURNING *;
    `;

    const values = [
      userId,
      cleanTitle,
      cleanSlug,
      description || '',
      resolvedImage,
      resolvedImage,
      cleanCategory,
      resolvedCategorySlug,
      cleanAuthor,
      resolvedAuthorSlug,
      Boolean(isSpotlight),
      normalizedStatus,
    ];

    const result = await pool.query(query, values);

    return NextResponse.json({ success: true, post: result.rows[0] }, { status: 201 });
  } catch (error: any) {
    console.error('Error creating post:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}