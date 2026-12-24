import { userAgent } from 'next/server';
import type { NextRequest, NextResponse } from 'next/server';
import { CONSENT_COOKIE, type CookieChoice } from '@/lib/cookie-consent';
import { query } from '@/lib/db';

const VISITOR_COOKIE = 'cs_visitor';
const VISITOR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

// Crawlers and automated browsers that Next's own isBot list leaves out.
// CUBOT is a phone brand, not a bot.
const AUTOMATED_AGENT =
  /(?<!cu)bot\b|crawler|spider|headless|lighthouse|curl|wget|python|node|axios|go-http-client|okhttp|java\//i;

function hasConsent(request: NextRequest) {
  return request.cookies.get(CONSENT_COOKIE)?.value === 'all';
}

function getVisitorId(request: NextRequest) {
  const id = request.cookies.get(VISITOR_COOKIE)?.value;
  return id && UUID.test(id) ? id : null;
}

/**
 * Gives a visitor who allowed it the random id that recognises them on later
 * visits, and takes the id away from everyone else. Pass the choice when it was
 * made in this same request.
 */
export function syncVisitorCookie(
  request: NextRequest,
  response: NextResponse,
  choice?: CookieChoice
) {
  const allowed = choice ? choice === 'all' : hasConsent(request);
  if (!allowed) {
    if (request.cookies.has(VISITOR_COOKIE)) response.cookies.delete(VISITOR_COOKIE);
    return;
  }
  if (getVisitorId(request)) return;
  response.cookies.set(VISITOR_COOKIE, crypto.randomUUID(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: VISITOR_COOKIE_MAX_AGE,
  });
}

/**
 * Adds one view the first time a visitor opens an article, and returns the new
 * total, or null when the visit doesn't count.
 *
 * A guest is counted only if they allowed the visitor cookie and their browser
 * returns it: otherwise every refresh would look like a new person. A signed-in visitor is remembered both by
 * account and by browser, so signing in or out doesn't add a second view.
 */
export async function recordView(
  request: NextRequest,
  postId: number,
  userId: string | null
): Promise<number | null> {
  const agent = request.headers.get('user-agent');
  if (!agent || userAgent(request).isBot || AUTOMATED_AGENT.test(agent)) return null;

  const visitorId = hasConsent(request) ? getVisitorId(request) : null;
  const viewerKeys: string[] = [];
  if (visitorId) viewerKeys.push(`guest:${visitorId}`);
  if (userId) viewerKeys.push(`user:${userId}`);
  if (viewerKeys.length === 0) return null;

  // One statement, so two tabs opened together can't both count. The view
  // counts only if none of the visitor's keys was already stored.
  const updated = await query(
    `
    WITH added AS (
      INSERT INTO post_views (post_id, viewer_key)
      SELECT $1::int, key FROM unnest($2::text[]) AS key
      ON CONFLICT DO NOTHING
      RETURNING 1
    )
    UPDATE posts
    SET views_count = COALESCE(views_count, 0) + 1
    WHERE id = $1::int AND (SELECT COUNT(*) FROM added) = cardinality($2::text[])
    RETURNING views_count
    `,
    [postId, viewerKeys]
  );
  return updated.rows.length > 0 ? Number(updated.rows[0].views_count) : null;
}
