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
      const notifyRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: 'Comicspell Newsletter <onboarding@resend.dev>',
          to: [process.env.NOTIFY_EMAIL || 'krishna97inbox@gmail.com'],
          replyTo: email,
          subject: `New Comicspell Newsletter Subscriber: ${topics.join(', ')}`,
          text: `New subscriber: ${email}\nSelected categories: ${topics.join(', ')}`,
        }),
      });

      const rawText = await notifyRes.text();
      console.log(
        'Resend status:',
        notifyRes.status,
        'body:',
        rawText.slice(0, 300)
      );
    } catch (notifyError) {
      console.error('Resend notification failed:', notifyError);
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
