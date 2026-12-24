import { NextResponse } from 'next/server';
import { escapeHtml } from '@/lib/escape-html';
import { NEWSLETTER_TOPICS } from '@/lib/newsletter-topics';
import { CONTACT_EMAIL, TEAM_EMAIL_FROM } from '@/lib/site';
import { sql } from '@/lib/sql';
import { unsubscribeHeaders, unsubscribeUrl } from '@/lib/unsubscribe';

// Only addresses Resend accepts: one it refuses would hold up everyone sent with it.
const EMAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const rawTopics = Array.isArray(body.topics) ? body.topics : [];

    if (!EMAIL.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    const topics = rawTopics.filter((t: unknown): t is string =>
      typeof t === 'string' && NEWSLETTER_TOPICS.includes(t)
    );

    if (topics.length === 0) {
      return NextResponse.json(
        { error: 'Please select at least one topic you want updates for.' },
        { status: 400 }
      );
    }

    const [subscriber] = await sql`
      INSERT INTO newsletter_subscribers (email, topics)
      VALUES (${email}, ${topics})
      ON CONFLICT (email)
      DO UPDATE SET topics = EXCLUDED.topics
      RETURNING (xmax = 0) AS is_new, unsubscribe_token
    `;

    // Only a new address gets emails, so the form can't be used to flood someone's inbox.
    if (!subscriber.is_new) {
      return NextResponse.json({
        success: true,
        email,
        topics,
        welcomeSent: false,
        message: `Your topics are updated: ${topics.join(', ')}.`,
      });
    }

    const topicsText = topics.join(', ');
    const topicBadgesHtml = topics
      .map(
        (topic: string) =>
          `<span style="display:inline-block;margin:2px 6px 2px 0;padding:4px 10px;border-radius:999px;background:#1e293b;color:#f8fafc;font-size:12px;font-weight:600;border:1px solid #334155;">${escapeHtml(topic)}</span>`
      )
      .join('');

    try {
      const notifyRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: TEAM_EMAIL_FROM,
          to: [CONTACT_EMAIL],
          reply_to: email,
          subject: `New Comicspell Newsletter Subscriber: ${topicsText}`,
          text: `New subscriber: ${email}\nSelected categories: ${topicsText}`,
        }),
      });

      const rawText = await notifyRes.text();
      console.log(
        'Resend owner notify status:',
        notifyRes.status,
        'body:',
        rawText.slice(0, 300)
      );
    } catch (notifyError) {
      console.error('Resend owner notification failed:', notifyError);
    }

    let welcomeSent = false;
    try {
      const welcomeRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: TEAM_EMAIL_FROM,
          to: [email],
          headers: unsubscribeHeaders(subscriber.unsubscribe_token),
          subject: 'You’re in — Welcome to the Comicspell Dispatch',
          text: [
            'Welcome to Comicspell!',
            '',
            `Your subscription is active for: ${topicsText}.`,
            'Expect curated breakdowns, reviews, and highlights across comics, anime, film, and series.',
            '',
            'Explore more at https://www.comicspell.com',
            '',
            `Unsubscribe: ${unsubscribeUrl(subscriber.unsubscribe_token)}`,
          ].join('\n'),
          html: `
            <div style="background:#090d16;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f8fafc;">
              <div style="max-width:540px;margin:0 auto;background:#111827;border:1px solid #1f2937;border-radius:16px;padding:28px;">
                <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#38bdf8;font-weight:700;">Comicspell Dispatch</p>
                <h1 style="margin:0 0 12px;font-size:24px;line-height:1.25;color:#ffffff;">You’re officially on the list.</h1>
                <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#cbd5e1;">
                  Thanks for subscribing to <strong style="color:#ffffff;">Comicspell</strong>. We’ll send sharp picks, deep dives, and updates tailored to the universes you follow:
                </p>
                <div style="margin:0 0 24px;">${topicBadgesHtml}</div>
                <a href="https://www.comicspell.com" style="display:inline-block;padding:11px 18px;border-radius:10px;background:#ffffff;color:#090d16;font-size:14px;font-weight:600;text-decoration:none;">
                  Visit Comicspell
                </a>
                <p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #1f2937;font-size:12px;color:#64748b;">
                  Subscribed as ${escapeHtml(email)} · You can update your topics anytime by resubmitting on the site. · <a href="${unsubscribeUrl(subscriber.unsubscribe_token)}" style="color:#94a3b8;">Unsubscribe</a>
                </p>
              </div>
            </div>
          `,
        }),
      });

      const welcomeText = await welcomeRes.text();
      welcomeSent = welcomeRes.ok;
      console.log(
        'Resend welcome status:',
        welcomeRes.status,
        'body:',
        welcomeText.slice(0, 300)
      );
    } catch (welcomeError) {
      console.error('Resend welcome email failed:', welcomeError);
    }

    return NextResponse.json({
      success: true,
      email,
      topics,
      welcomeSent,
      message: `You’re subscribed to ${topicsText}. Fresh picks and stories are on the way.`,
    });
  } catch (error) {
    console.error('Newsletter error:', error);
    return NextResponse.json(
      { error: 'Failed to save subscription.' },
      { status: 500 }
    );
  }
}
