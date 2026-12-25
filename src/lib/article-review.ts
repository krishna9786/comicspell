import 'server-only';
import { createClerkClient } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import sanitizeHtml from 'sanitize-html';
import { articlePath } from '@/lib/article-seo';
import { askReviewer, isBadRequest } from '@/lib/ask-reviewer';
import { cleanArticleHtml } from '@/lib/clean-article-html';
import { coverSrc } from '@/lib/cover';
import { query } from '@/lib/db';
import { APPROVED, IN_REVIEW, NEEDS_CHANGES } from '@/lib/drafts';
import { reviewEmail } from '@/lib/review-email';
import { reviewCover } from '@/lib/image-check';
import { judge, sharedPart, type Decision, type Report } from '@/lib/review-score';
import { SITE_URL, TEAM_EMAIL_FROM } from '@/lib/site';

// Vercel stops the work after 300 seconds; this leaves time to save the result.
const TIME_LIMIT_MS = 270_000;
/** Each check costs money, so a writer gets this many a day. More wait for the admin. */
const CHECKS_PER_DAY = 5;
const MAX_PICTURES = 8;
const MAX_LENGTH = 100_000;
/** From here on an article counts as a copy of another one on the site. */
const TOO_MUCH_SHARED = 0.2;

export const isReviewOn = () => Boolean(process.env.ANTHROPIC_API_KEY);

/** Marks a check as started. Null if there is none to run; the article then waits for the admin. */
export async function startReview(postId: number, sentByWriter: boolean): Promise<number | null> {
  if (!isReviewOn()) return null;
  const res = await query(
    `INSERT INTO article_reviews (post_id, sent_by_writer)
     SELECT p.id, $2 FROM posts p
     WHERE p.id = $1
       AND NOT EXISTS (
         SELECT 1 FROM article_reviews r WHERE r.post_id = p.id AND r.state = 'running'
           AND r.created_at > NOW() - INTERVAL '6 minutes')
       AND (NOT $2 OR (
         SELECT COUNT(*) FROM article_reviews r JOIN posts o ON o.id = r.post_id
         WHERE o.clerk_id = p.clerk_id AND r.sent_by_writer
           AND r.created_at > NOW() - INTERVAL '1 day') < $3)
     RETURNING id`,
    [postId, sentByWriter, CHECKS_PER_DAY]
  );
  return res.rows[0]?.id ?? null;
}

/** Checks the article, then publishes it, sends it back or leaves it to the admin. */
export async function runReview(reviewId: number, postId: number) {
  try {
    await review(reviewId, postId);
  } catch (error) {
    console.error('Article check failed:', error);
    await query(`UPDATE article_reviews SET state = 'failed' WHERE id = $1 AND state = 'running'`, [
      reviewId,
    ]).catch((e) => console.error('Failed to mark the check as failed:', e));
  }
}

// Only what a reader sees and where links go; no styling and no pictures inside the text.
const forReviewer = (html: string) =>
  sanitizeHtml(html, {
    allowedTags: ['h1', 'h2', 'h3', 'h4', 'p', 'a', 'b', 'strong', 'em', 'i', 'blockquote', 'ul',
      'ol', 'li', 'table', 'tr', 'td', 'th', 'br', 'div', 'img'],
    allowedAttributes: { a: ['href'], img: ['src', 'alt'], div: ['data-neon-quote', 'data-spoiler-box'] },
    allowedSchemesByTag: { img: ['http', 'https'] },
  });

const plainText = (html: string) =>
  sanitizeHtml(html.replace(/<(?=\/?(p|div|h\d|li|td|th|tr|br|blockquote)\b)/gi, ' <'), {
    allowedTags: [],
    allowedAttributes: {},
  });

/** The pictures the reviewer can look at, and whether that is all of them. */
export function findPictures(cover: string | null, html: string) {
  const sources = [...html.matchAll(/<img\b[^>]*?\ssrc="([^"]*)"/gi)].map((m) =>
    m[1].replaceAll('&amp;', '&')
  );
  if (cover) sources.unshift(cover);
  const urls = sources.map((src) => URL.parse(coverSrc(src), SITE_URL)?.href ?? '');
  const readable = [...new Set(urls)].filter(
    (url) => url.startsWith('https://') && !/\.(avif|svg)$/i.test(new URL(url).pathname)
  );
  const pictures = readable.slice(0, MAX_PICTURES);
  const others = /<(video|audio|source|picture)\b|\ssrcset=/i.test(html);
  return { pictures, all: !others && urls.every((url) => pictures.includes(url)) };
}

async function review(reviewId: number, postId: number) {
  const res = await query(
    `SELECT id, clerk_id, title, slug, short_description, content, category, image_url,
            image_credit, author, status, published_on, updated_at::text AS version
     FROM posts WHERE id = $1`,
    [postId]
  );
  const post = res.rows[0];
  if (!post) return;

  // What readers will get, so nothing is judged that the page leaves out, or the reverse.
  const html = cleanArticleHtml(post.content);
  if (html.length > MAX_LENGTH) throw new Error('The article is too long to check');
  const text = plainText(html);

  const holds: string[] = [];
  if (post.published_on && post.status !== 'published') {
    holds.push('It was live before and was taken down.');
  }
  // Not part of the score: a picture may only go live by itself if nothing is wrong with it.
  const cover = await reviewCover(post.image_url, post.image_credit);
  const coverFixes = cover.findings.filter((f) => f.level === 'fix').map((f) => f.message);
  if (!post.image_url) coverFixes.push('Add a cover picture and say who made it.');
  if (cover.verdict === 'hold') holds.push(...cover.findings.map((f) => `Cover: ${f.message}`));
  if (/style="[^"]*(display:\s*none|visibility:\s*hidden|opacity:\s*0(?![.\d])|font-size:\s*0)/i.test(html)) {
    holds.push('It contains hidden text.');
  }

  const others = await query(
    `SELECT slug, title, content FROM posts WHERE id <> $1 AND LOWER(status) = 'published'`,
    [postId]
  );
  const copyOf = others.rows.find(
    (other) => sharedPart(text, plainText(other.content)) >= TOO_MUCH_SHARED
  );

  const article = {
    title: post.title,
    description: post.short_description ?? '',
    category: post.category ?? '',
    imageCredit: post.image_credit ?? '',
    hasCover: Boolean(post.image_url),
    html: forReviewer(html),
  };
  const { pictures, all } = findPictures(post.image_url, html);
  let picturesChecked = all;
  const signal = AbortSignal.timeout(TIME_LIMIT_MS);
  const findings = await askReviewer(article, pictures, signal).catch((error) => {
    // One picture that can't be opened fails the whole request.
    if (!isBadRequest(error) || pictures.length === 0) throw error;
    picturesChecked = false;
    return askReviewer(article, [], signal);
  });
  if (!picturesChecked) holds.push('Not every picture or video could be checked.');
  if (copyOf) {
    findings.policy_problems.push({
      rule: 'Copied from this site',
      serious: true,
      fix: `Large parts are the same as “${copyOf.title}”, which is already on Comicspell (${SITE_URL}${articlePath(copyOf.slug)}). Write them in your own words.`,
    });
  }

  const { score, decision, report } = judge(findings, text, holds, coverFixes);

  // In one step, so an article is never moved without its reasons. If someone changed or
  // published it during the check, the result is kept but the article is left alone.
  const saved = await query(
    `WITH moved AS (
       UPDATE posts SET
         status = CASE WHEN $3 = 'publish' THEN 'published' ELSE status END,
         is_published = ($3 = 'publish'),
         safety_status = CASE $3 WHEN 'publish' THEN '${APPROVED}'
                                 WHEN 'changes' THEN '${NEEDS_CHANGES}'
                                 ELSE safety_status END,
         published_on = CASE WHEN $3 = 'publish' THEN CURRENT_DATE ELSE published_on END
       WHERE id = $5 AND updated_at::text IS NOT DISTINCT FROM $6
         AND safety_status = '${IN_REVIEW}' AND LOWER(status) IS DISTINCT FROM 'published'
       RETURNING id
     )
     UPDATE article_reviews
     SET state = 'done', score = $2, decision = $3::text, report = $4,
         applied = EXISTS (SELECT 1 FROM moved)
     WHERE id = $1
     RETURNING applied`,
    [reviewId, score, decision, JSON.stringify(report), postId, post.version]
  );
  if (!saved.rows[0]?.applied) return;
  if (decision === 'publish') revalidatePath('/', 'layout');

  try {
    await sendResult(reviewId, post, score, decision, report);
    await query('UPDATE article_reviews SET emailed = TRUE WHERE id = $1', [reviewId]);
  } catch (error) {
    // The result also shows in My articles.
    console.error('Failed to email the result of a check:', error);
  }
}

async function sendResult(
  reviewId: number,
  post: { id: number; clerk_id: string; title: string; slug: string },
  score: number,
  decision: Decision,
  report: Report
) {
  const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
  const user = await clerk.users.getUser(post.clerk_id);
  const primary = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId);
  if (primary?.verification?.status !== 'verified') throw new Error('The writer has no email');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Idempotency-Key': `article-review/${reviewId}`,
    },
    body: JSON.stringify({
      from: TEAM_EMAIL_FROM,
      to: [primary.emailAddress],
      ...reviewEmail({ firstName: user.firstName, post, score, decision, report }),
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
}
