import { NextResponse } from 'next/server';
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

const ALLOWED_TOPICS = [
  'Marvel',
  'DC Comics',
  'Anime',
  'Movies/Series',
  'K-Drama',
];

const WEB3FORMS_ACCESS_KEY = '911be565-17b5-42f1-992f-5bc79aab7aca';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const rawTopics = Array.isArray(body.topics) ? body.topics : [];

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    const topics = rawTopics.filter((t: unknown): t is string =>
      typeof t === 'string' && ALLOWED_TOPICS.includes(t)
    );

    if (topics.length === 0) {
      return NextResponse.json(
        { error: 'Please select at least one topic you want updates for.' },
        { status: 400 }
      );
    }

    await sql`
      INSERT INTO newsletter_subscribers (email, topics)
      VALUES (${email}, ${topics})
      ON CONFLICT (email)
      DO UPDATE SET topics = EXCLUDED.topics
    `;

    try {
      const notifyRes = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Origin: 'https://www.comicspell.com',
          Referer: 'https://www.comicspell.com/',
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: `New Comicspell Newsletter Subscriber: ${topics.join(', ')}`,
          from_name: 'Comicspell Newsletter',
          email: 'contact@comicspell.com',
          replyto: email,
          subscriber_email: email,
          selected_categories: topics.join(', '),
          message: `New subscriber: ${email}\nSelected categories: ${topics.join(', ')}`,
        }),
      });

      const notifyData = await notifyRes.json();
      console.log('Web3Forms response:', notifyRes.status, notifyData);
    } catch (notifyError) {
      console.error('Web3Forms notification failed:', notifyError);
    }

    return NextResponse.json({
      success: true,
      email,
      topics,
    });
  } catch (error) {
    console.error('Newsletter error:', error);
    return NextResponse.json(
      { error: 'Failed to save subscription.' },
      { status: 500 }
    );
  }
}