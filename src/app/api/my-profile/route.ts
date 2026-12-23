// src/app/api/my-profile/route.ts
import { NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import { ensureProfileTables, getOwnProfileSlug } from '@/lib/profiles';

// Which profile page belongs to the signed-in user.
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await ensureProfileTables();
    return NextResponse.json({ slug: await getOwnProfileSlug(userId, await currentUser()) });
  } catch (error) {
    console.error('GET /api/my-profile error:', error);
    return NextResponse.json({ error: 'Failed to load your profile' }, { status: 500 });
  }
}
