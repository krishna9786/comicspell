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

    const topics = rawTopics.filter((t: unknown) =>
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