import 'server-only';
import { clerkClient } from '@clerk/nextjs/server';
import { query } from '@/lib/db';

const CACHE_MS = 60_000;
const BATCH = 100;
const cache = new Map<string, { url: string | null; expires: number }>();

/**
 * Current pictures by Clerk user id: the one set on the site's profile page,
 * or else the account's own. Users without either are left out.
 */
export async function getAvatars(userIds: string[]) {
  const now = Date.now();
  const missing = [...new Set(userIds)].filter((id) => !((cache.get(id)?.expires ?? 0) > now));

  if (missing.length > 0) {
    try {
      const found = new Map<string, string>();
      const profiles = await query(
        `SELECT clerk_id, avatar_url FROM author_profiles
         WHERE clerk_id = ANY($1::text[]) AND avatar_url <> ''
         ORDER BY updated_at`,
        [missing],
      );
      for (const row of profiles.rows) found.set(row.clerk_id, row.avatar_url);

      const rest = missing.filter((id) => !found.has(id));
      if (rest.length > 0) {
        const client = await clerkClient();
        for (let i = 0; i < rest.length; i += BATCH) {
          const users = await client.users.getUserList({
            userId: rest.slice(i, i + BATCH),
            limit: BATCH,
          });
          for (const user of users.data) found.set(user.id, user.imageUrl);
        }
      }

      if (cache.size > 2000) cache.clear();
      for (const id of missing) {
        cache.set(id, { url: found.get(id) || null, expires: now + CACHE_MS });
      }
    } catch (error) {
      // Comments are still worth showing without pictures.
      console.error('Failed to load comment avatars:', error);
    }
  }

  const avatars = new Map<string, string>();
  for (const id of userIds) {
    const url = cache.get(id)?.url;
    if (url) avatars.set(id, url);
  }
  return avatars;
}
