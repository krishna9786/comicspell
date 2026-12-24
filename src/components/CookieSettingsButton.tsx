'use client';

import { OPEN_COOKIE_SETTINGS } from '@/lib/cookie-consent';

/** Opens the cookie banner again, so a choice is as easy to change as to make. */
export default function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS))}
      className={className}
    >
      Cookie Settings
    </button>
  );
}
