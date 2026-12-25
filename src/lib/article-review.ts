import 'server-only';
import { createClerkClient } from '@clerk/nextjs/server';
import { revalidatePath } from 'next/cache';
import sanitizeHtml from 'sanitize-html';
import { checkText, sentencesToSearch, sharedPart } from '@/lib/article-rules';
import { withoutParts } from '@/lib/article-parts';
import { articlePath } from '@/lib/article-seo';
import { cleanArticleHtml } from '@/lib/clean-article-html';
import { query } from '@/lib/db';
import { APPROVED, IN_REVIEW, NEEDS_CHANGES } from '@/lib/drafts';
import { liveNotice, reviewEmail } from '@/lib/review-email';
import { reviewCover } from '@/lib/image-check';
import { judge, type Decision, type Report } from '@/lib/review-score';
import { CONTACT_EMAIL, SITE_URL, TEAM_EMAIL_FROM } from '@/lib/site';

/** Stops endless trying. Further articles that day wait for the admin. */
const CHECKS_PER_DAY = 10;
const MAX_LENGTH = 100_000;
/** From here on an article counts as a copy of another one on the site. */
const TOO_MUCH_SHARED = 0.2;

/** Marks a check as started. Null if there is none to run; the article then waits for the admin. */
export async function startReview(postId: number, sentByWriter: boolean): Promise<number | null> {
  const res = await query(
    `INSERT INTO article_reviews (post_id, sent_by_writer)
     SELECT p.id, $2 FROM posts p
     WHERE p.id = $1
       AND NOT EXISTS (
         SELECT 1 FROM article_reviews r WHERE r.post_id = p.id AND r.state = 'running'
           AND r.created_at > NOW() - INTERVAL '2 minutes')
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

const plainText = (html: string) =>
  sanitizeHtml(
    // Each block on a line of its own; the closing tag of the site's own line is no text.
    html
      .replace(/<p[^>]*data-ending-tag="true"[\s\S]*?<\/p>/gi, '')
      .replace(/<(?=\/?(p|div|h\d|li|td|th|tr|br|blockquote)\b)/gi, '\n<'),
    { allowedTags: [], allowedAttributes: {}, textFilter: (text) => text }
  )
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('\u00a0', ' ');

const WIKIPEDIA = 'https://en.wikipedia.org/w/api.php';

/** The Wikipedia pages that hold the same words, for some of the article's sentences. */
async function findOnWikipedia(text: string) {
  const signal = AbortSignal.timeout(20_000);
  const found: { sentence: string; page: string }[] = [];
  // One after the other, as Wikipedia asks of programs.
  for (const { sentence, phrase } of sentencesToSearch(text)) {
    const search = new URLSearchParams({
      action: 'query',
      list: 'search',
      srsearch: `"${phrase}"`,
      srlimit: '1',
      format: 'json',
    });
    const res = await fetch(`${WIKIPEDIA}?${search}`, {
      headers: { 'User-Agent': 'article-check/1.0' },
      cache: 'no-store',
      signal,
    });
    if (!res.ok) throw new Error(`Wikipedia answered ${res.status}`);
    const data = await res.json();
    if (!data.query) throw new Error('Wikipedia gave no answer');
    const page = data.query.search[0]?.title;
    if (page) found.push({ sentence, page });
  }
  return found;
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
  const fullHtml = cleanArticleHtml(post.content);
  // The words and links of the picture parts are other people's, so they don't count as the writer's.
  const html = withoutParts(fullHtml);
  if (fullHtml.length > MAX_LENGTH) throw new Error('The article is too long to check');
  const text = plainText(html);

  const check = checkText({ title: post.title, html, text });
  if (post.published_on && post.status !== 'published') {
    check.holds.push('It was live before and was taken down.');
  }

  const others = await query(
    `SELECT slug, title, content FROM posts WHERE id <> $1 AND LOWER(status) = 'published'`,
    [postId]
  );
  const copyOf = others.rows.find(
    (other) => sharedPart(text, plainText(withoutParts(cleanArticleHtml(other.content)))) >= TOO_MUCH_SHARED
  );
  if (copyOf) {
    check.problems.push({
      action: 'change',
      points: 41,
      serious: true,
      message: `Large parts are the same as “${copyOf.title}”, which is already on Comicspell (${SITE_URL}${articlePath(copyOf.slug)}). Write them in your own words.`,
    });
  }

  try {
    const copied = await findOnWikipedia(text);
    copied.forEach(({ sentence, page }) =>
      check.problems.push({
        action: 'change',
        points: 15,
        // One sentence can be chance.
        serious: copied.length > 1,
        message: `This sentence is also in the Wikipedia article “${page}”. Put it in your own words, or mark it as a quote: “${sentence}”`,
      })
    );
  } catch (error) {
    console.error('Failed to search Wikipedia:', error);
    check.holds.push('Wikipedia could not be searched for copied sentences.');
  }

  // Not part of the score: a picture may only go live by itself if nothing is wrong with it.
  const cover = await reviewCover(post.image_url, post.image_credit);
  const coverFixes = cover.findings.filter((f) => f.level === 'fix').map((f) => f.message);
  if (!post.image_url) coverFixes.push('Add a cover picture and say who made it.');
  if (cover.verdict === 'hold') {
    check.holds.push(...cover.findings.map((f) => `Cover: ${f.message}`));
  }
  // An article with a picture part always waits, as its pictures and links need a look.
  if (html !== fullHtml || /<(img|video|audio|source|picture)\b/i.test(html)) {
    check.holds.push('It has pictures, videos or fan posts below or inside the text, which the check can’t look at.');
  }

  const { score, decision, report } = judge(check, coverFixes);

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
  if (decision === 'publish') {
    revalidatePath('/', 'layout');
    await sendEmail(`article-live/${reviewId}`, CONTACT_EMAIL, liveNotice(post, score)).catch((e) =>
      console.error('Failed to tell the admin about a published article:', e)
    );
  }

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

  await sendEmail(
    `article-review/${reviewId}`,
    primary.emailAddress,
    reviewEmail({ firstName: user.firstName, post, score, decision, report })
  );
}

async function sendEmail(
  key: string,
  to: string,
  email: { subject: string; text: string; html?: string }
) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Idempotency-Key': key,
    },
    body: JSON.stringify({ from: TEAM_EMAIL_FROM, to: [to], ...email }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
}
