'use client';

import { useEffect } from 'react';
import { useUser } from '@clerk/nextjs';
import { isNewMember } from '@/lib/new-member';

/** Asks for the welcome email when someone has just signed up. Shows nothing. */
export default function WelcomeEmail() {
  const { user } = useUser();
  const userId = user?.id;
  const createdAt = user?.createdAt?.getTime();
  const alreadySent = Boolean(user?.publicMetadata.welcomeEmailSentAt);

  useEffect(() => {
    if (!userId || alreadySent || !isNewMember(createdAt)) return;

    // One try per browser tab, so a failure isn't repeated on every page.
    const key = `cs_welcome_${userId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      // Storage is blocked. The server still sends only one.
    }

    // keepalive: the redirect after sign-up must not cancel it.
    fetch('/api/welcome-email', { method: 'POST', keepalive: true }).catch(() => {});
  }, [userId, createdAt, alreadySent]);

  return null;
}
