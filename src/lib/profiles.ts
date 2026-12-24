import 'server-only';
import { createHash } from 'node:crypto';
import { clerkClient, type User } from '@clerk/nextjs/server';
import { getAdminIds, isAdmin } from '@/lib/admin';
import { toSlug } from '@/lib/slug';
import { sql } from '@/lib/sql';
import type { WriterProfile } from '@/lib/types';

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

// Pages belong to accounts since this date. Older articles were all written by the
// admin, through accounts they no longer use.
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

const isOld = (writer: Writer | undefined) =>
  !!writer && new Date(writer.first_written).getTime() < PAGES_OWNED_SINCE;

/** The page the admin saved, if any. */
async function getAdminPage() {
  const [page] = await sql`
    SELECT slug FROM author_profiles
    WHERE clerk_id = ANY(${await getAdminIds()}::text[])
    ORDER BY updated_at LIMIT 1
  `;
  return page?.slug as string | undefined;
}

/**
 * The address of an account's profile page: the one they saved, or else one made
 * from their name. Whoever saved or published under a name first has the plain
 * address, and everyone else with that name gets a code added.
 */
async function pageOf(account: Account, writers: Writer[]) {
  if (account.saved_slug) return account.saved_slug;

  const id = account.clerk_id;
  if (isOld(writers.find((w) => w.clerk_id === id))) {
    const adminPage = await getAdminPage();
    if (adminPage) return adminPage;
  }

  const base = nameSlug(account.byline ?? '');
  if (base) {
    const sameName = writers.filter((w) => nameSlug(w.byline ?? '') === base);
    const [claim] = await sql`SELECT clerk_id FROM author_profiles WHERE slug = ${base}`;

    // Even if they saved a page elsewhere, since links to this one lead there.
    const first = sameName[0];
    if (!claim?.clerk_id && (!first || first.clerk_id === id || (await isAdmin(id)))) {
      return base;
    }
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

/** The signed-in user as their profile page shows them, which is also their byline. */
export async function getWriterProfile(user: User): Promise<WriterProfile> {
  await ensureProfileTables();
  const slug = await getOwnProfileSlug(user.id, user);
  const [saved] = await sql`
    SELECT display_name, avatar_url, fandom FROM author_profiles
    WHERE slug = ${slug} AND clerk_id = ${user.id}
  `;
  return {
    slug,
    name: saved?.display_name || accountName(user) || 'Writer',
    picture: saved?.avatar_url || user.imageUrl || null,
    fandom: saved?.fandom || null,
  };
}

/** The profile page of every account with a published article. */
export async function getWriterPages() {
  await ensureProfileTables();
  const writers = await getWriters();
  const pages = await Promise.all(writers.map((w) => pageOf(w, writers)));
  return new Map(writers.map((w, i) => [w.clerk_id, pages[i]]));
}

/**
 * Whose page an address shows. An address made from a writer's name leads to the
 * page they have now, so links from before they saved one keep working.
 */
export async function findProfilePage(address: string) {
  const [saved] = await sql`SELECT clerk_id FROM author_profiles WHERE slug = ${address}`;
  const writers = await getWriters();
  const pages = await getWriterPages();
  const isHeld = !!saved || [...pages.values()].includes(address);
  const named = writers.find((w) => nameSlug(w.byline ?? '') === address);
  const slug = isHeld || !named ? address : (pages.get(named.clerk_id) ?? address);

  const [owner] = await sql`SELECT clerk_id FROM author_profiles WHERE slug = ${slug}`;
  const writer = writers.find((w) => pages.get(w.clerk_id) === slug);
  return {
    slug,
    clerkId: (owner?.clerk_id ?? writer?.clerk_id ?? null) as string | null,
    byline: writer && nameSlug(writer.byline ?? '') ? writer.byline : null,
  };
}

/** The name and picture on an account, for a page that has none of its own. */
export async function getAccountDetails(clerkId: string) {
  try {
    const client = await clerkClient();
    const user = await client.users.getUser(clerkId);
    return { name: accountName(user) || null, picture: user.imageUrl || null };
  } catch (error) {
    // The rest of the page is still worth showing.
    if ((error as { status?: number }).status !== 404) {
      console.error('Failed to load account details:', error);
    }
    return { name: null, picture: null };
  }
}
