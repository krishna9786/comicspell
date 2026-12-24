// src/app/api/posts/route.ts
import { NextResponse } from 'next/server';
import { currentUser, type User } from '@clerk/nextjs/server';
import type { NextRequest } from 'next/server';
import { getAdmin } from '@/lib/admin';
import { query } from '@/lib/db';
import {
  APPROVED,
  IN_REVIEW,
  IS_WRITER_DRAFT,
  WRITER_DRAFT,
  isPostId,
} from '@/lib/drafts';
import { PAGE_SIZE, readPage } from '@/lib/paging';
import { getWriterPages, getWriterProfile } from '@/lib/profiles';
import { toSlug } from '@/lib/slug';

const LIST_COLUMNS = `id, slug, title, short_description, author, category, image_url,
  image_credit, status, is_published, published_on, created_at, views_count, likes_count`;

// Sent with each article instead of its writer's account id.
async function withAuthorPages(rows: Record<string, unknown>[]) {
  let pages = new Map<string, string>();
  try {
    if (rows.length > 0) pages = await getWriterPages();
  } catch (error) {
    // Articles are still worth showing; their links fall back to the name.
    console.error('Failed to find author pages:', error);
  }
  return rows.map(({ clerk_id, ...post }) => ({
    ...post,
    author_slug: pages.get(clerk_id as string) ?? null,
  }));
}

// The same slug rule as toSlug(), in SQL.
const slugOf = (column: string) =>
  `TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(${column}), '[^a-z0-9]+', '-', 'g'))`;

// Category names have varied between the editor and the site.
const CATEGORY_ALIASES: Record<string, string[]> = {
  anime: ['anime', 'anime-manga'],
  'dc-comics': ['dc-comics', 'dc'],
  'k-drama': ['k-drama', 'kdrama'],
  'movies-series': ['movies-series', 'movie-series'],
};

// One page of published posts and how many there are in all.
async function getPage(page: number, category: string | null) {
  const categorySlug = category && toSlug(category);
  const names = categorySlug ? (CATEGORY_ALIASES[categorySlug] ?? [categorySlug]) : null;
  const where = `LOWER(status) = 'published'
    AND ($1::text[] IS NULL OR ${slugOf('category')} = ANY($1))`;

  const [posts, count] = await Promise.all([
    query(
      `SELECT ${LIST_COLUMNS}, clerk_id FROM posts
       WHERE ${where}
       ORDER BY id DESC
       LIMIT $2 OFFSET $3`,
      [names, PAGE_SIZE, (page - 1) * PAGE_SIZE]
    ),
    query(`SELECT COUNT(*)::int AS total FROM posts WHERE ${where}`, [names]),
  ]);
  return { posts: await withAuthorPages(posts.rows), total: count.rows[0].total as number };
}

// GET: the latest posts, or ?slug=, ?category=, ?author=, and ?all=true for the admin.
// With ?page=, one page of all posts or of a category, as { posts, total }.
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug');
    const category = searchParams.get('category');
    const author = searchParams.get('author');

    let result;

    if (searchParams.get('all') === 'true') {
      if (!(await getAdmin())) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      result = await query(`SELECT ${LIST_COLUMNS}, clerk_id FROM posts ORDER BY id DESC`);
    } else if (slug) {
      result = await query(
        `SELECT ${LIST_COLUMNS}, clerk_id, content FROM posts
         WHERE LOWER(status) = 'published' AND (slug = $1 OR id::text = $1)
         ORDER BY (slug = $1) DESC
         LIMIT 1`,
        [slug]
      );
    } else if (searchParams.has('page')) {
      return NextResponse.json(await getPage(readPage(searchParams.get('page')), category));
    } else if (category) {
      const categorySlug = toSlug(category);
      result = await query(
        `SELECT ${LIST_COLUMNS}, clerk_id FROM posts
         WHERE LOWER(status) = 'published' AND ${slugOf('category')} = ANY($1)
         ORDER BY id DESC`,
        [CATEGORY_ALIASES[categorySlug] ?? [categorySlug]]
      );
    } else if (author) {
      const page = toSlug(author);
      const accounts = [...(await getWriterPages())]
        .filter(([, slug]) => slug === page)
        .map(([clerkId]) => clerkId);
      result = await query(
        `SELECT ${LIST_COLUMNS}, clerk_id FROM posts
         WHERE LOWER(status) = 'published' AND clerk_id = ANY($1)
         ORDER BY id DESC`,
        [accounts]
      );
    } else {
      const requested = parseInt(searchParams.get('limit') ?? '', 10);
      const limit = requested > 0 ? Math.min(requested, 100) : 10;
      result = await query(
        `SELECT ${LIST_COLUMNS}, clerk_id FROM posts
         WHERE LOWER(status) = 'published'
         ORDER BY id DESC
         LIMIT $1`,
        [limit]
      );
    }

    return NextResponse.json(await withAuthorPages(result.rows), { status: 200 });
  } catch (error) {
    console.error('GET /api/posts error:', error);
    return NextResponse.json({ error: 'Failed to load posts' }, { status: 500 });
  }
}

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

type WrittenPost = { values: unknown[] };

// Reads and checks an article sent by its writer. A draft only needs a title; the
// rest is asked for once it is sent for review. Only the admin can publish.
async function readWrittenPost(
  user: User,
  body: Record<string, unknown>
): Promise<WrittenPost | { error: string }> {
  const title = text(body.title);
  const content = text(body.content);
  const category = text(body.category);
  const isDraft = text(body.status).toLowerCase() !== 'published';

  if (!title) return { error: 'Please enter a title' };
  if (!isDraft && !content) return { error: 'Article text is required' };
  if (!isDraft && !category) return { error: 'Please choose a content category' };

  const publish = !isDraft && Boolean(await getAdmin());
  // Always the name on the writer's own profile, never one sent with the article.
  const { name: byline } = await getWriterProfile(user);
  const slug = toSlug(title) || `post-${Date.now()}`;

  return {
    values: [
      user.id,
      title,
      slug,
      text(body.short_description),
      content,
      byline,
      category,
      text(body.image_url),
      text(body.image_credit),
      publish ? 'published' : 'draft',
      publish,
      publish ? APPROVED : isDraft ? WRITER_DRAFT : IN_REVIEW,
    ],
  };
}

function saveFailed(error: unknown) {
  if ((error as { code?: string }).code === '23505') {
    return NextResponse.json(
      { error: 'An article with this title already exists. Please change the title.' },
      { status: 409 }
    );
  }
  console.error('Error saving post:', error);
  return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
}

// POST: a new article.
export async function POST(req: NextRequest) {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const post = await readWrittenPost(user, await req.json());
    if ('error' in post) return NextResponse.json({ error: post.error }, { status: 400 });

    const result = await query(
      `INSERT INTO posts (
         clerk_id, title, slug, short_description, content, author, category,
         image_url, image_credit, status, is_published, safety_status, published_on
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
               CASE WHEN $11::boolean THEN CURRENT_DATE END)
       RETURNING id, slug, status`,
      post.values
    );
    return NextResponse.json({ success: true, post: result.rows[0] }, { status: 201 });
  } catch (error) {
    return saveFailed(error);
  }
}

// PUT: go on with your own draft. Once it is in review or live, only the admin edits it.
export async function PUT(req: NextRequest) {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const id = Number(body.id);
    if (!isPostId(id)) {
      return NextResponse.json({ error: 'Which draft is missing' }, { status: 400 });
    }

    const post = await readWrittenPost(user, body);
    if ('error' in post) return NextResponse.json({ error: post.error }, { status: 400 });

    const result = await query(
      `UPDATE posts
       SET title = $2, slug = $3, short_description = $4, content = $5, author = $6,
           category = $7, image_url = $8, image_credit = $9, status = $10,
           is_published = $11, safety_status = $12, updated_at = NOW(),
           published_on = CASE WHEN $11::boolean THEN CURRENT_DATE END
       WHERE id = $13 AND clerk_id = $1 AND ${IS_WRITER_DRAFT}
       RETURNING id, slug, status`,
      [...post.values, id]
    );
    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'This draft was already sent or removed, so it can’t be changed here.' },
        { status: 409 }
      );
    }
    return NextResponse.json({ success: true, post: result.rows[0] });
  } catch (error) {
    return saveFailed(error);
  }
}
