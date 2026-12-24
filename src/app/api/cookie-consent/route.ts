import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { CONSENT_COOKIE, CONSENT_MAX_AGE, isCookieChoice } from '@/lib/cookie-consent';
import { syncVisitorCookie } from '@/lib/views';

// Remembers the choice from the cookie banner. Done here and not in the page,
// because the page can't remove the view-count cookie and Safari drops cookies
// set by a page after a week.
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const choice = body?.choice;
  if (!isCookieChoice(choice)) {
    return NextResponse.json({ error: 'choice must be all or essential' }, { status: 400 });
  }

  const response = NextResponse.json({ choice });
  response.cookies.set(CONSENT_COOKIE, choice, {
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: CONSENT_MAX_AGE,
  });
  syncVisitorCookie(request, response, choice);
  return response;
}
