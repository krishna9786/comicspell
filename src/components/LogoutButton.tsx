'use client';

import React, { useState } from 'react';
import { useAuth, useClerk } from '@clerk/nextjs';

export default function LogoutButton({
  className,
  children = 'Log out',
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const { isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const [state, setState] = useState<'idle' | 'pending' | 'failed'>('idle');

  if (!isSignedIn) return null;

  const handleLogout = async () => {
    setState('pending');
    try {
      await signOut({ redirectUrl: '/' });
      setState('idle');
    } catch (error) {
      console.error('Log out failed:', error);
      setState('failed');
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={state === 'pending'}
      className={className}
    >
      {state === 'pending'
        ? 'Logging out…'
        : state === 'failed'
          ? 'Log out failed. Try again'
          : children}
    </button>
  );
}
