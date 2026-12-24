// src/app/api/welcome-email/route.ts
import { NextResponse } from 'next/server';
import { clerkClient, currentUser } from '@clerk/nextjs/server';
import { isNewMember } from '@/lib/new-member';
import { TEAM_EMAIL_FROM } from '@/lib/site';
import { welcomeEmail } from '@/lib/welcome-email';

// Sends the signed-in user their welcome email if they just joined and haven't had it.
export async function POST() {
  try {
    const user = await currentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!isNewMember(user.createdAt) || user.publicMetadata.welcomeEmailSentAt) {
      return NextResponse.json({ sent: false });
    }

    const primary = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId);
    if (primary?.verification?.status !== 'verified') {
      return NextResponse.json({ sent: false });
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        // Two tabs opening at once, or a failure to save the mark below, still send one email.
        'Idempotency-Key': `welcome/${user.id}`,
      },
      body: JSON.stringify({
        from: TEAM_EMAIL_FROM,
        to: [primary.emailAddress],
        ...welcomeEmail(user.firstName),
      }),
    });

    // Not marked as sent, so it is tried again on a later visit.
    if (!res.ok) {
      console.error('Welcome email failed:', res.status, (await res.text()).slice(0, 300));
      return NextResponse.json({ error: 'Failed to send the welcome email' }, { status: 502 });
    }

    const client = await clerkClient();
    await client.users.updateUserMetadata(user.id, {
      publicMetadata: { welcomeEmailSentAt: new Date().toISOString() },
    });
    return NextResponse.json({ sent: true });
  } catch (error) {
    console.error('POST /api/welcome-email error:', error);
    return NextResponse.json({ error: 'Failed to send the welcome email' }, { status: 500 });
  }
}
