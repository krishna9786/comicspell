'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Loads the page's data again every few seconds, while something on it is being worked on. */
export default function RefreshWhile({ active }: { active: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh();
    }, 10_000);
    return () => clearInterval(timer);
  }, [active, router]);
  return null;
}
