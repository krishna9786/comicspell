import 'server-only';
import { createHash } from 'node:crypto';
import { coverSrc } from '@/lib/cover';
import { query } from '@/lib/db';
import { escapeHtml } from '@/lib/escape-html';
import { SITE_URL, TEAM_EMAIL_FROM } from '@/lib/site';
import { unsubscribeHeaders, unsubscribeUrl } from '@/lib/unsubscribe';

const LIME = '#b5ff32';
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

// Replaced with each reader's own link when the email goes out.
const UNSUBSCRIBE_SLOT = '%%UNSUBSCRIBE_URL%%';

const BATCH_SIZE = 20;
// Leaves room to answer before the page's maxDuration of 60 seconds.
const SEND_FOR_MS = 40_000;

type Article = {
  title: string;
  slug: string;
  short_description: string | null;
  image_url: string | null;
};

type Email = { subject: string; html: string; text: string };

function withLinks(text: string) {
  // Splitting on a group puts the web addresses at the odd positions.
  return text
    .split(/(https?:\/\/[^\s"'<>]*[^\s"'<>.,;:!?)])/)
    .map((part, i) => {
      const html = escapeHtml(part);
      return i % 2 ? `<a href="${html}" style="color:${LIME};">${html}</a>` : html;
    })
    .join('');
}

function messageHtml(message: string) {
  return message
    .split(/\n{2,}/)
    .map((paragraph) => {
      const html = withLinks(paragraph.trim()).replaceAll('\n', '<br>');
      return `<p style="margin:0 0 18px;font-family:${FONT};font-size:16px;line-height:1.6;color:#d6d6dc;">${html}</p>`;
    })
    .join('');
}

function articleHtml(article: Article) {
  const url = `${SITE_URL}/posts/${encodeURIComponent(article.slug)}`;
  const image = article.image_url?.startsWith('https://')
    ? `<img src="${escapeHtml(coverSrc(article.image_url))}" width="552" alt="" style="display:block;width:100%;height:auto;border:0;border-radius:10px 10px 0 0;">`
    : '';
  const summary = article.short_description
    ? `<span style="display:block;margin-top:6px;font-size:14px;line-height:1.5;color:#b4b4bd;">${escapeHtml(article.short_description)}</span>`
    : '';
  return `
          <a href="${url}" style="display:block;margin:0 0 16px;background:#1b1b1f;border-radius:10px;text-decoration:none;font-family:${FONT};">${image}
            <span style="display:block;padding:16px 18px;">
              <span style="display:block;font-size:18px;line-height:1.35;font-weight:700;color:#ffffff;">${escapeHtml(article.title)}</span>${summary}
              <span style="display:block;margin-top:10px;font-size:14px;font-weight:700;color:${LIME};">Read it</span>
            </span>
          </a>`;
}

/** The email for an issue. The same for every reader until `forReader` adds their link. */
export function buildIssue(subject: string, message: string, articles: Article[]): Email {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#000000;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#000000" style="background:#000000;">
    <tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
        <tr><td style="padding:0 0 18px;"><a href="${SITE_URL}"><img src="${SITE_URL}/email/logo.png" width="65" height="60" alt="Comicspell" style="display:block;border:0;border-radius:8px;"></a></td></tr>
        <tr><td bgcolor="#111113" style="background:#111113;border-top:4px solid ${LIME};border-radius:0 0 14px 14px;padding:28px 24px 14px;">
          <h1 style="margin:0 0 18px;font-family:${FONT};font-size:26px;line-height:1.25;font-weight:800;color:#ffffff;">${escapeHtml(subject)}</h1>
          ${messageHtml(message)}${articles.map(articleHtml).join('')}
          <p style="margin:12px 0 14px;font-family:${FONT};font-size:15px;line-height:1.5;color:#d6d6dc;">See you in the next panel,<br><strong style="color:#ffffff;">The Comicspell Team</strong></p>
        </td></tr>
        <tr><td align="center" style="padding:20px 16px 8px;font-family:${FONT};font-size:12px;line-height:1.6;color:#8e8e98;">You get this because you subscribed to the newsletter on <a href="${SITE_URL}" style="color:#8e8e98;">comicspell.com</a>.<br><a href="${UNSUBSCRIBE_SLOT}" style="color:#8e8e98;">Unsubscribe</a></td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [
    message,
    ...articles.map((a) => `${a.title}\n${SITE_URL}/posts/${encodeURIComponent(a.slug)}`),
    'See you in the next panel,\nThe Comicspell Team',
    `You get this because you subscribed to the newsletter on comicspell.com.\nUnsubscribe: ${UNSUBSCRIBE_SLOT}`,
  ].join('\n\n');

  return { subject, html, text };
}

function forReader(email: Email, url: string): Email {
  return {
    subject: email.subject,
    html: email.html.replaceAll(UNSUBSCRIBE_SLOT, () => url),
    text: email.text.replaceAll(UNSUBSCRIBE_SLOT, () => url),
  };
}

export const forPreview = (email: Email) => forReader(email, `${SITE_URL}/unsubscribe`);

async function resend(path: string, body: unknown, idempotencyKey?: string) {
  const res = await fetch(`https://api.resend.com${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      ...(idempotencyKey && { 'Idempotency-Key': idempotencyKey }),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  if (res.ok) return null;

  const error = await res.json().catch(() => ({}));
  console.error('Resend refused a newsletter email:', res.status, error);
  if (error.name === 'daily_quota_exceeded') {
    return 'Resend’s daily sending limit is used up. Continue tomorrow.';
  }
  if (error.name === 'monthly_quota_exceeded') {
    return 'Resend’s monthly sending limit is used up.';
  }
  return `Resend refused the email: ${error.message || `error ${res.status}`}`;
}

/** Sends an issue to one address, marked as a test. Returns what went wrong, if anything. */
export function sendTest(email: Email, to: string) {
  const { subject, html, text } = forPreview(email);
  return resend('/emails', { from: TEAM_EMAIL_FROM, to: [to], subject: `[Test] ${subject}`, html, text });
}

/** Saves an issue with its readers, or finds the one this key already made. */
export async function createIssue(sendKey: string, email: Email, topics: string[]) {
  // One statement, so an issue is never saved without its readers.
  const created = await query(
    `WITH issue AS (
       INSERT INTO newsletter_issues (send_key, subject, html, body_text, topics)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (send_key) DO NOTHING
       RETURNING id, topics
     ), readers AS (
       INSERT INTO newsletter_deliveries (issue_id, subscriber_id)
       SELECT issue.id, s.id FROM issue JOIN newsletter_subscribers s ON s.topics && issue.topics
     )
     SELECT id FROM issue`,
    [sendKey, email.subject, email.html, email.text, topics]
  );
  if (created.rows[0]) return created.rows[0].id as number;
  const existing = await query('SELECT id FROM newsletter_issues WHERE send_key = $1', [sendKey]);
  return existing.rows[0].id as number;
}

export type SendResult = { sent: number; left: number; error?: string };

/** Sends an issue to the readers who don't have it yet. Safe to call again after a failure. */
export async function deliverIssue(issueId: number): Promise<SendResult> {
  const issue = await query(
    'SELECT subject, html, body_text AS text FROM newsletter_issues WHERE id = $1',
    [issueId]
  );
  const email: Email | undefined = issue.rows[0];
  if (!email) return { sent: 0, left: 0, error: 'This issue no longer exists.' };

  const started = Date.now();
  let error: string | null = null;

  while (!error && Date.now() - started < SEND_FOR_MS) {
    const { rows: readers } = await query(
      `SELECT s.id, s.email, s.unsubscribe_token AS token
       FROM newsletter_deliveries d JOIN newsletter_subscribers s ON s.id = d.subscriber_id
       WHERE d.issue_id = $1 AND d.sent_at IS NULL
       ORDER BY s.id LIMIT $2`,
      [issueId, BATCH_SIZE]
    );
    if (readers.length === 0) break;

    // The same readers give the same key, so Resend ignores a repeat of this batch.
    const ids = readers.map((r) => r.id);
    const key = `issue-${issueId}-${createHash('sha256').update(ids.join()).digest('hex')}`;
    try {
      error = await resend(
        '/emails/batch',
        readers.map((r) => ({
          from: TEAM_EMAIL_FROM,
          to: [r.email],
          ...forReader(email, unsubscribeUrl(r.token)),
          headers: unsubscribeHeaders(r.token),
        })),
        key
      );
    } catch (cause) {
      console.error('Newsletter batch failed:', cause);
      error = 'Resend did not answer in time.';
    }
    if (error) break;

    await query(
      `WITH marked AS (
         UPDATE newsletter_deliveries SET sent_at = NOW()
         WHERE issue_id = $1 AND subscriber_id = ANY($2) AND sent_at IS NULL
         RETURNING 1
       )
       UPDATE newsletter_issues SET sent_count = sent_count + (SELECT COUNT(*) FROM marked)
       WHERE id = $1`,
      [issueId, ids]
    );
  }

  const totals = await query(
    `SELECT sent_count AS sent,
            (SELECT COUNT(*)::int FROM newsletter_deliveries
             WHERE issue_id = $1 AND sent_at IS NULL) AS left
     FROM newsletter_issues WHERE id = $1`,
    [issueId]
  );
  return { ...totals.rows[0], ...(error && { error }) };
}
