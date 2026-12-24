'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { query } from '@/lib/db';
import {
  buildIssue,
  createIssue,
  deliverIssue,
  forPreview,
  sendTest,
  type SendResult,
} from '@/lib/newsletter-issue';
import { NEWSLETTER_TOPICS } from '@/lib/newsletter-topics';

const ADMIN_PATH = '/admin/comicspell-secret-admin-9x7q';

export type IssueDraft = {
  subject: string;
  message: string;
  topics: string[];
  /** Ids of the articles to include, in the order they should appear. */
  articleIds: number[];
};

async function readDraft(draft: IssueDraft) {
  const subject = String(draft.subject ?? '').replace(/\s+/g, ' ').trim();
  const message = String(draft.message ?? '').replaceAll('\r\n', '\n').trim();
  const topics = NEWSLETTER_TOPICS.filter((topic) => draft.topics?.includes(topic));
  const ids = (draft.articleIds ?? []).filter(Number.isSafeInteger);

  if (!subject) return { error: 'Please write a subject.' };
  if (!message) return { error: 'Please write a message.' };
  if (topics.length === 0) return { error: 'Pick at least one topic to send to.' };

  const articles = await query(
    `SELECT title, slug, short_description, image_url FROM posts
     WHERE id = ANY($1) AND LOWER(status) = 'published'
     ORDER BY array_position($1, id)`,
    [ids]
  );
  return { email: buildIssue(subject, message, articles.rows), topics };
}

export async function previewIssue(
  draft: IssueDraft
): Promise<{ error: string } | { error?: undefined; html: string; readers: number }> {
  await requireAdmin();
  const issue = await readDraft(draft);
  if (issue.error !== undefined) return { error: issue.error };

  const count = await query(
    'SELECT COUNT(*)::int AS readers FROM newsletter_subscribers WHERE topics && $1',
    [issue.topics]
  );
  return { html: forPreview(issue.email).html, readers: count.rows[0].readers };
}

export async function sendTestIssue(draft: IssueDraft): Promise<{ error?: string; to?: string }> {
  const admin = await requireAdmin();
  const issue = await readDraft(draft);
  if (issue.error !== undefined) return { error: issue.error };

  try {
    const error = await sendTest(issue.email, admin.email);
    return error ? { error } : { to: admin.email };
  } catch (error) {
    console.error('Newsletter test failed:', error);
    return { error: 'Resend did not answer in time. Please try again.' };
  }
}

export async function sendIssue(sendKey: string, draft: IssueDraft): Promise<SendResult> {
  await requireAdmin();
  const issue = await readDraft(draft);
  if (issue.error !== undefined) return { sent: 0, left: 0, error: issue.error };

  const id = await createIssue(sendKey, issue.email, issue.topics);
  const result = await deliverIssue(id);
  revalidatePath(ADMIN_PATH);
  return result;
}

/** Sends an issue that stopped halfway to the readers who are still waiting for it. */
export async function continueIssue(issueId: number): Promise<SendResult> {
  await requireAdmin();
  const result = await deliverIssue(issueId);
  revalidatePath(ADMIN_PATH);
  return result;
}
