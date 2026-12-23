'use client';

import { useEffect } from 'react';
import { useUser } from '@clerk/nextjs';

/** Asks for the welcome email the first time a member is signed in. Shows nothing. */
export default function WelcomeEmail() {
  const { user } = useUser();
  const userId = user?.id;
  const alreadySent = Boolean(user?.publicMetadata.welcomeEmailSentAt);

  useEffect(() => {
    if (!userId || alreadySent) return;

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
  }, [userId, alreadySent]);

  return null;
}
