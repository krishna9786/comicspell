// Shared by the cookie banner and by the server, which obeys the same choice.

/** What the visitor chose: every cookie, or only the ones the site needs. */
export type CookieChoice = 'all' | 'essential';

/** Readable by the page, so the banner knows whether to show. */
export const CONSENT_COOKIE = 'cs_consent';

/** After six months the banner asks again. */
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 180;

/** Sent on window to open the banner again. */
export const OPEN_COOKIE_SETTINGS = 'comicspell:open-cookie-settings';

/** Sent on window once the visitor has allowed the view-count cookie. */
export const COOKIES_ALLOWED = 'comicspell:cookies-allowed';

export function isCookieChoice(value: unknown): value is CookieChoice {
  return value === 'all' || value === 'essential';
}
