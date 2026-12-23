import 'server-only';
import { createHash } from 'node:crypto';
import type { User } from '@clerk/nextjs/server';
import { getAdmin } from '@/lib/admin';
import { toSlug } from '@/lib/slug';
import { sql } from '@/lib/sql';

let tablesReady: Promise<void> | undefined;

// Once per server process, not on every request.
export function ensureProfileTables() {
  tablesReady ??= createProfileTables().catch((error) => {
    tablesReady = undefined;
    throw error;
  });
  return tablesReady;
}

async function createProfileTables() {
  await sql`
    CREATE TABLE IF NOT EXISTS author_profiles (
      slug TEXT PRIMARY KEY,
      clerk_id TEXT,
      display_name TEXT,
      bio TEXT,
      fandom TEXT,
      avatar_url TEXT,
      cover_url TEXT,
      contact_email TEXT,
      instagram_url TEXT,
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `;

  await sql`
    ALTER TABLE author_profiles
    ADD COLUMN IF NOT EXISTS clerk_id TEXT,
    ADD COLUMN IF NOT EXISTS contact_email TEXT,
    ADD COLUMN IF NOT EXISTS instagram_url TEXT
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS user_follows (
      id SERIAL PRIMARY KEY,
      follower_id TEXT NOT NULL,
      follower_slug TEXT,
      follower_name TEXT,
      follower_avatar TEXT,
      following_slug TEXT NOT NULL,
      following_name TEXT,
      following_avatar TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE (follower_id, following_slug)
    )
  `;
}

export function accountName(user: User | null) {
  return user?.fullName || user?.username || user?.firstName || '';
}

// A page is taken once another account has saved it, or has articles published
// under that name. The admin can still take over pages of their earlier accounts.
async function isTaken(slug: string, userId: string) {
  const [row] = await sql`
    SELECT
      EXISTS (
        SELECT 1 FROM author_profiles WHERE slug = ${slug} AND clerk_id <> ${userId}
      ) AS claimed,
      COUNT(*) > 0 AND NOT COALESCE(BOOL_OR(clerk_id = ${userId}), FALSE) AS published
    FROM posts
    WHERE LOWER(status) = 'published'
      AND TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(author), '[^a-z0-9]+', '-', 'g')) = ${slug}
  `;
  return row.claimed || (row.published && !(await getAdmin()));
}

/**
 * The address of the signed-in user's own profile page. It comes from their name,
 * with a code added when they have no usable name or someone else has that page.
 */
export async function getOwnProfileSlug(userId: string, user: User | null) {
  const [saved] = await sql`
    SELECT slug FROM author_profiles WHERE clerk_id = ${userId} ORDER BY updated_at LIMIT 1
  `;
  if (saved) return saved.slug as string;

  const base = toSlug(accountName(user));
  if (base && !(await isTaken(base, userId))) return base;

  const code = createHash('sha256').update(userId).digest('hex').slice(0, 8);
  return `${base || 'reader'}-${code}`;
}
