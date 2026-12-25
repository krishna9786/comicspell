// src/app/api/profiles/[slug]/route.ts
import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/sql';
import { auth, currentUser } from '@clerk/nextjs/server';
import {
  accountName,
  ensureProfileTables,
  findProfilePage,
  getAccountDetails,
  getOwnProfileSlug,
} from '@/lib/profiles';
import { toSlug } from '@/lib/slug';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    await ensureProfileTables();
    const { slug } = await context.params;
    const page = await findProfilePage(toSlug(decodeURIComponent(slug)));
    const cleanSlug = page.slug;
    const { userId } = await auth();

    const rows = await sql`
      SELECT
        slug,
        clerk_id,
        display_name,
        bio,
        fandom,
        avatar_url,
        cover_url,
        contact_email,
        instagram_url
      FROM author_profiles
      WHERE slug = ${cleanSlug}
      LIMIT 1
    `;

    const profile = rows[0] || null;
    const account =
      page.clerkId && !(profile?.display_name && profile?.avatar_url)
        ? await getAccountDetails(page.clerkId)
        : null;

    const followersRows = await sql`
      SELECT
        uf.follower_id AS id,
        COALESCE(ap.display_name, uf.follower_name, 'Reader') AS name,
        COALESCE(ap.slug, uf.follower_slug, '') AS slug,
        COALESCE(ap.avatar_url, uf.follower_avatar, '') AS avatar
      FROM user_follows uf
      LEFT JOIN author_profiles ap
        ON ap.clerk_id = uf.follower_id
      WHERE uf.following_slug = ${cleanSlug}
      ORDER BY uf.created_at DESC
    `;

    const followingRows = await sql`
      SELECT
        uf.following_slug AS slug,
        COALESCE(ap.display_name, uf.following_name, uf.following_slug) AS name,
        COALESCE(ap.avatar_url, uf.following_avatar, '') AS avatar
      FROM user_follows uf
      LEFT JOIN author_profiles ap ON ap.slug = uf.following_slug
      WHERE CASE
        WHEN ${profile?.clerk_id ?? null}::text IS NULL THEN uf.follower_slug = ${cleanSlug}
        ELSE uf.follower_id = ${profile?.clerk_id ?? null}::text
      END
      ORDER BY uf.created_at DESC
    `;

    const isFollowingRows = userId
      ? await sql`
          SELECT 1
          FROM user_follows
          WHERE follower_id = ${userId} AND following_slug = ${cleanSlug}
          LIMIT 1
        `
      : [];

    return NextResponse.json({
      slug: cleanSlug,
      displayName: profile?.display_name || page.byline || account?.name || null,
      bio: profile?.bio ?? null,
      fandom: profile?.fandom ?? null,
      avatarUrl: profile?.avatar_url || account?.picture || null,
      coverUrl: profile?.cover_url ?? null,
      contactEmail: profile?.contact_email ?? null,
      instagramUrl: profile?.instagram_url ?? null,
      followersCount: followersRows.length,
      followingCount: followingRows.length,
      isFollowing: isFollowingRows.length > 0,
      followers: followersRows,
      following: followingRows,
    });
  } catch (error) {
    console.error('GET /api/profiles/[slug] error:', error);
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await ensureProfileTables();
    const { slug } = await context.params;
    const cleanSlug = toSlug(decodeURIComponent(slug));
    const body = await req.json();

    // Toggle Follow / Unfollow
    if (body?.action === 'follow') {
      const user = await currentUser();
      const followerName = accountName(user) || 'Reader';
      const followerSlug = await getOwnProfileSlug(userId, user);
      const followerAvatar = user?.imageUrl || '';

      const targetRows = await sql`
        SELECT display_name, avatar_url
        FROM author_profiles
        WHERE slug = ${cleanSlug}
        LIMIT 1
      `;
      const targetProfile = targetRows[0] || null;

      const existing = await sql`
        SELECT id
        FROM user_follows
        WHERE follower_id = ${userId} AND following_slug = ${cleanSlug}
        LIMIT 1
      `;

      let isFollowing = false;
      if (existing.length > 0) {
        await sql`
          DELETE FROM user_follows
          WHERE follower_id = ${userId} AND following_slug = ${cleanSlug}
        `;
        isFollowing = false;
      } else {
        await sql`
          INSERT INTO user_follows (
            follower_id,
            follower_slug,
            follower_name,
            follower_avatar,
            following_slug,
            following_name,
            following_avatar
          )
          VALUES (
            ${userId},
            ${followerSlug},
            ${followerName},
            ${followerAvatar},
            ${cleanSlug},
            ${targetProfile?.display_name || cleanSlug},
            ${targetProfile?.avatar_url || ''}
          )
          ON CONFLICT (follower_id, following_slug) DO NOTHING
        `;
        isFollowing = true;
      }

      const followersRows = await sql`
        SELECT
          uf.follower_id AS id,
          COALESCE(ap.display_name, uf.follower_name, 'Reader') AS name,
          COALESCE(ap.slug, uf.follower_slug, '') AS slug,
          COALESCE(ap.avatar_url, uf.follower_avatar, '') AS avatar
        FROM user_follows uf
        LEFT JOIN author_profiles ap
          ON ap.clerk_id = uf.follower_id
        WHERE uf.following_slug = ${cleanSlug}
        ORDER BY uf.created_at DESC
      `;

      return NextResponse.json({
        success: true,
        isFollowing,
        followersCount: followersRows.length,
        followers: followersRows,
      });
    }

    // Update profile & contact fields. The first save claims the page.
    if (cleanSlug !== (await getOwnProfileSlug(userId, await currentUser()))) {
      return NextResponse.json({ error: 'This is not your profile' }, { status: 403 });
    }

    const rows = await sql`
      INSERT INTO author_profiles (
        slug,
        clerk_id,
        display_name,
        bio,
        fandom,
        avatar_url,
        cover_url,
        contact_email,
        instagram_url,
        updated_at
      )
      VALUES (
        ${cleanSlug},
        ${userId},
        ${body.displayName ?? null},
        ${body.bio ?? null},
        ${body.fandom ?? null},
        ${body.avatarUrl ?? null},
        ${body.coverUrl ?? null},
        ${body.contactEmail ?? null},
        ${body.instagramUrl ?? null},
        NOW()
      )
      ON CONFLICT (slug) DO UPDATE SET
        clerk_id = COALESCE(EXCLUDED.clerk_id, author_profiles.clerk_id),
        display_name = COALESCE(EXCLUDED.display_name, author_profiles.display_name),
        bio = COALESCE(EXCLUDED.bio, author_profiles.bio),
        fandom = COALESCE(EXCLUDED.fandom, author_profiles.fandom),
        avatar_url = COALESCE(EXCLUDED.avatar_url, author_profiles.avatar_url),
        cover_url = COALESCE(EXCLUDED.cover_url, author_profiles.cover_url),
        contact_email = COALESCE(EXCLUDED.contact_email, author_profiles.contact_email),
        instagram_url = COALESCE(EXCLUDED.instagram_url, author_profiles.instagram_url),
        updated_at = NOW()
      WHERE author_profiles.clerk_id IS NULL OR author_profiles.clerk_id = EXCLUDED.clerk_id
      RETURNING
        slug,
        display_name,
        bio,
        fandom,
        avatar_url,
        cover_url,
        contact_email,
        instagram_url
    `;

    const saved = rows[0];
    if (!saved) {
      return NextResponse.json({ error: 'This is not your profile' }, { status: 403 });
    }

    // Articles link to their writer's page, whose address may be new.
    revalidatePath('/', 'layout');
    return NextResponse.json({
      slug: saved.slug,
      displayName: saved.display_name,
      bio: saved.bio,
      fandom: saved.fandom,
      avatarUrl: saved.avatar_url,
      coverUrl: saved.cover_url,
      contactEmail: saved.contact_email,
      instagramUrl: saved.instagram_url,
    });
  } catch (error) {
    console.error('POST /api/profiles/[slug] error:', error);
    return NextResponse.json({ error: 'Failed to save profile' }, { status: 500 });
  }
}