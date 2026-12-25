import { articlePath } from '@/lib/article-seo';
import { escapeHtml } from '@/lib/escape-html';
import { REWORK_BELOW, changesFor, type Decision, type Report } from '@/lib/review-score';
import { SITE_URL } from '@/lib/site';

const LIME = '#b5ff42';
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

interface ReviewEmail {
  firstName: string | null;
  post: { id: number; title: string; slug: string };
  score: number;
  decision: Decision;
  report: Report;
}

function wording({ post, score, decision }: ReviewEmail) {
  const myArticles = { label: 'See my articles', url: `${SITE_URL}/write-for-us/my-articles` };
  const editDraft = {
    label: 'Improve and send again',
    url: `${SITE_URL}/write-for-us?draft=${post.id}`,
  };
  if (decision === 'publish') {
    return {
      subject: `Your article is live: ${post.title}`,
      intro: 'Great work! Your article passed our check and is now live on Comicspell.',
      button: { label: 'Read it on the site', url: `${SITE_URL}${articlePath(post.slug)}` },
    };
  }
  if (decision === 'person') {
    return {
      subject: `Almost live: ${post.title}`,
      intro:
        'Well done, your article scored high in our check. One of our editors will take a final look before it goes live. You don’t need to do anything.',
      button: myArticles,
    };
  }
  return score >= REWORK_BELOW
    ? {
        subject: `Nearly there: ${post.title}`,
        intro:
          'Thank you for this article. It is close to being ready. Make the changes below and send it again. If it is good then, it goes live automatically.',
        button: editDraft,
      }
    : {
        subject: `Your article needs some work: ${post.title}`,
        intro:
          'Thank you for the time you put into this article. We can’t publish it yet, but you can fix it. The points below show what we need. Then send it again, and if it is good, it goes live automatically.',
        button: editDraft,
      };
}

/** The result of the automatic check, for the writer. */
export function reviewEmail(details: ReviewEmail) {
  const { firstName, post, score, decision, report } = details;
  const { subject, intro, button } = wording(details);
  const changes = decision === 'changes' ? changesFor(report) : { add: [], remove: [] };
  const lists = [
    { title: 'What we liked', items: report.strengths },
    { title: 'What to add', items: changes.add },
    { title: 'What to change or remove', items: changes.remove },
  ].filter((list) => list.items.length > 0);
  const greeting = `Hey ${firstName?.trim() || 'there'},`;
  const footer =
    'An automatic check read your article, and it can be wrong. If you think it is, reply to this email and a person will look at it.';

  const text = [
    greeting,
    '',
    intro,
    '',
    `Article: ${post.title}`,
    `Score: ${score} out of 100`,
    ...lists.flatMap((list) => ['', list.title.toUpperCase(), ...list.items.map((i) => `- ${i}`)]),
    '',
    `${button.label}: ${button.url}`,
    '',
    'The Comicspell Team',
    '',
    footer,
  ].join('\n');

  const p = `margin:0 0 16px;font-size:16px;line-height:1.6;color:#d6d6dc;`;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#000000;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#000000">
    <tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
        <tr><td bgcolor="#111113" style="padding:28px 24px;border-top:6px solid ${LIME};border-radius:12px;font-family:${FONT};">
          <p style="${p}font-weight:700;color:#ffffff;">${escapeHtml(greeting)}</p>
          <p style="${p}">${escapeHtml(intro)}</p>
          <p style="margin:0 0 4px;font-size:18px;line-height:1.4;font-weight:700;color:#ffffff;">${escapeHtml(post.title)}</p>
          <p style="margin:0 0 24px;font-size:16px;font-weight:700;color:${LIME};">Score: ${score} out of 100</p>${lists
            .map(
              (list) => `
          <p style="margin:0 0 6px;font-size:16px;font-weight:700;color:#ffffff;">${list.title}</p>
          <ul style="margin:0 0 20px;padding-left:20px;font-size:15px;line-height:1.6;color:#d6d6dc;">${list.items
            .map((item) => `<li style="margin-bottom:6px;">${escapeHtml(item)}</li>`)
            .join('')}</ul>`
            )
            .join('')}
          <p style="margin:8px 0 26px;"><a href="${escapeHtml(button.url)}" style="display:inline-block;padding:14px 26px;background:${LIME};border-radius:8px;font-size:16px;font-weight:700;color:#0a0a0a;text-decoration:none;">${button.label}</a></p>
          <p style="${p}color:#ffffff;font-weight:700;">The Comicspell Team</p>
          <p style="margin:0;font-size:13px;line-height:1.5;color:#9a9aa4;">${footer}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { subject, html, text };
}

/** Tells the team that an article went live without a person reading it. */
export function liveNotice(
  post: { title: string; slug: string; author: string | null },
  score: number
) {
  return {
    subject: `Published automatically: ${post.title}`,
    text: [
      `“${post.title}” by ${post.author || 'a writer'} scored ${score} out of 100 and is now live.`,
      '',
      `Read it: ${SITE_URL}${articlePath(post.slug)}`,
      '',
      'If something is wrong with it, press “Move to Draft” in Admin to take it off the site.',
    ].join('\n'),
  };
}
