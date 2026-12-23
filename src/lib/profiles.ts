import 'server-only';
import { createHash } from 'node:crypto';
import type { User } from '@clerk/nextjs/server';
import { isAdmin } from '@/lib/admin';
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

type Account = { clerk_id: string; byline: string | null; saved_slug: string | null };
type Writer = Account & { first_written: Date | string };

// Pages belong to accounts since this date. Older articles under the admin's name
// were written by the admin, through accounts they no longer use.
const PAGES_OWNED_SINCE = Date.parse('2026-12-23T04:00:00Z');

// The name articles get when their writer has none.
const NO_NAME = 'writer';

const nameSlug = (name: string) => {
  const slug = toSlug(name);
  return slug === NO_NAME ? '' : slug;
};

/** Everyone with a published article, whoever published first at the top. */
async function getWriters() {
  return (await sql`
    SELECT
      w.clerk_id,
      w.byline,
      w.created_at AS first_written,
      (SELECT ap.slug FROM author_profiles ap
       WHERE ap.clerk_id = w.clerk_id ORDER BY ap.updated_at LIMIT 1) AS saved_slug
    FROM (
      SELECT DISTINCT ON (clerk_id) clerk_id, author AS byline, published_on, created_at, id
      FROM posts
      WHERE LOWER(status) = 'published'
      ORDER BY clerk_id, published_on NULLS FIRST, id
    ) w
    ORDER BY w.published_on NULLS FIRST, w.id
  `) as Writer[];
}

/**
 * The address of an account's profile page: the one they saved, or else one made
 * from their name. Whoever saved or published under a name first has the plain
 * address, and everyone else with that name gets a code added.
 */
async function pageOf(account: Account, writers: Writer[]) {
  if (account.saved_slug) return account.saved_slug;

  const id = account.clerk_id;
  const base = nameSlug(account.byline ?? '');
  if (base) {
    const sameName = writers.filter((w) => nameSlug(w.byline ?? '') === base);
    const [claim] = await sql`SELECT clerk_id FROM author_profiles WHERE slug = ${base}`;

    let isTheirs: boolean;
    if (claim?.clerk_id) {
      const writer = sameName.find((w) => w.clerk_id === id);
      const isOld = !!writer && new Date(writer.first_written).getTime() < PAGES_OWNED_SINCE;
      isTheirs = isOld && (await isAdmin(claim.clerk_id));
    } else {
      // Someone who saved a page elsewhere doesn't hold this one.
      const first = sameName.find((w) => !w.saved_slug);
      isTheirs = !first || first.clerk_id === id || (await isAdmin(id));
    }
    if (isTheirs) return base;
  }

  const code = createHash('sha256').update(id).digest('hex').slice(0, 8);
  return `${base || 'reader'}-${code}`;
}

/** The signed-in user's own profile page. */
export async function getOwnProfileSlug(userId: string, user: User | null) {
  const [saved] = await sql`
    SELECT slug FROM author_profiles WHERE clerk_id = ${userId} ORDER BY updated_at LIMIT 1
  `;
  if (saved) return saved.slug as string;

  // Writers keep the name on their first article, so their page and articles match.
  const writers = await getWriters();
  const writer = writers.find((w) => w.clerk_id === userId);
  const byline = writer && nameSlug(writer.byline ?? '') ? writer.byline : accountName(user);
  return pageOf({ clerk_id: userId, byline, saved_slug: null }, writers);
}

/** The profile page of every account with a published article. */
export async function getWriterPages() {
  await ensureProfileTables();
  const writers = await getWriters();
  const pages = await Promise.all(writers.map((w) => pageOf(w, writers)));
  return new Map(writers.map((w, i) => [w.clerk_id, pages[i]]));
}
