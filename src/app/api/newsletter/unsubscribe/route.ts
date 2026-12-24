import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function pageUrl(req: Request, params: Record<string, string>) {
  return new URL(`/unsubscribe?${new URLSearchParams(params)}`, req.url);
}

// Mail scanners open every link, so opening one only shows the page with the button.
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get('token') ?? '';
  return NextResponse.redirect(pageUrl(req, { token }));
}

// Called by the button on the page, and by the Unsubscribe button in mail apps.
export async function POST(req: Request) {
  const params = new URL(req.url).searchParams;
  const token = params.get('token') ?? '';
  const fromPage = params.get('from') === 'page';

  try {
    if (UUID.test(token)) {
      await query('DELETE FROM newsletter_subscribers WHERE unsubscribe_token = $1', [token]);
    }
  } catch (error) {
    console.error('Unsubscribe failed:', error);
    if (fromPage) return NextResponse.redirect(pageUrl(req, { token, failed: '1' }), 303);
    return new NextResponse(null, { status: 500 });
  }

  // A used link counts as done too: that address is no longer on the list.
  if (fromPage) return NextResponse.redirect(pageUrl(req, { done: '1' }), 303);
  return new NextResponse(null, { status: 200 });
}
