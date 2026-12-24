'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  CONSENT_COOKIE,
  COOKIES_ALLOWED,
  isCookieChoice,
  OPEN_COOKIE_SETTINGS,
  type CookieChoice,
} from '@/lib/cookie-consent';

function readChoice(): CookieChoice | null {
  const value = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith(`${CONSENT_COOKIE}=`))
    ?.split('=')[1];
  return isCookieChoice(value) ? value : null;
}

// The cookie changes only through this banner, so there is nothing to listen to.
const subscribe = () => () => {};

const BUTTON =
  'flex-1 cursor-pointer rounded-lg border border-zinc-500 bg-zinc-900 px-4 py-2.5 text-sm font-bold text-white transition hover:border-[#b5ff42] hover:text-[#b5ff42] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b5ff42] disabled:opacity-60';

/** Asks once whether the view-count cookie may be used. Cookie Settings opens it again. */
export default function CookieBanner() {
  // The server can't tell, so nothing shows until the page has loaded.
  const choice = useSyncExternalStore(subscribe, readChoice, () => undefined);
  const [reopened, setReopened] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(OPEN_COOKIE_SETTINGS, open);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS, open);
  }, []);

  if (choice === undefined || (choice && !reopened)) return null;

  async function save(next: CookieChoice) {
    setSaving(true);
    setFailed(false);
    try {
      const res = await fetch('/api/cookie-consent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ choice: next }),
      });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      setReopened(false);
      if (next === 'all') window.dispatchEvent(new Event(COOKIES_ALLOWED));
    } catch (error) {
      console.error('Failed to save the cookie choice:', error);
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-label="Cookie choice"
      className="fixed inset-x-4 bottom-4 z-40 space-y-4 rounded-2xl border border-zinc-700 bg-zinc-950 p-5 shadow-2xl shadow-black sm:left-auto sm:w-[26rem]"
    >
      <div className="space-y-2">
        <h2 className="text-base font-bold text-white">May we count your visit?</h2>
        <p className="text-sm leading-relaxed text-zinc-300">
          One optional cookie counts how many people read each article. We use no advertising
          cookies. Cookies needed for signing in and security are always on.{' '}
          <Link href="/cookies" className="text-white underline hover:text-[#b5ff42]">
            Cookie Policy
          </Link>
        </p>
        {choice && (
          <p className="text-sm text-zinc-400">
            Your choice now: {choice === 'all' ? 'accepted' : 'declined'}.
          </p>
        )}
      </div>
      {failed && (
        <p role="alert" className="text-sm text-red-300">
          Your choice was not saved. Please try again.
        </p>
      )}
      <div className="flex gap-3">
        <button type="button" disabled={saving} onClick={() => save('essential')} className={BUTTON}>
          Decline
        </button>
        <button type="button" disabled={saving} onClick={() => save('all')} className={BUTTON}>
          Accept
        </button>
      </div>
    </section>
  );
}
