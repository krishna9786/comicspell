import { categories } from '@/lib/categories';
import { SITE_URL, SOCIAL_LINKS } from '@/lib/site';

const LIME = '#b5ff32';
const INK = '#0a0a0a';
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const COMIC = "Impact,'Arial Black',Haettenschweiler,sans-serif";

const PREVIEW = 'Every hero has a first issue. This one is yours.';

const UNIVERSES = [
  { slug: 'marvel', color: '#ff4d4d', line: 'Multiverse theories and easter eggs' },
  { slug: 'dc-comics', color: '#4da3ff', line: 'From Gotham to the new DCU' },
  { slug: 'anime', color: '#ff9f1c', line: 'Final sagas and episode breakdowns' },
  { slug: 'movies-series', color: '#ffd60a', line: 'Big screen, small screen, hot takes' },
  { slug: 'k-drama', color: '#ff7ac6', line: 'Romance, thrillers and plot twists' },
].map((u) => ({ ...u, title: categories[u.slug].title, url: `${SITE_URL}/category/${u.slug}` }));

const POWERS = [
  { name: 'Total recall', text: 'Save any story and find it again on your profile.' },
  { name: 'Telepathy', text: 'React, reply and share your theory in the comments.' },
  { name: 'Creation', text: 'Write your own article and publish it with us.', path: '/write-for-us' },
];

const SOCIALS = [
  ['Instagram', SOCIAL_LINKS.instagram],
  ['X', SOCIAL_LINKS.x],
  ['YouTube', SOCIAL_LINKS.youtube],
  ['LinkedIn', SOCIAL_LINKS.linkedin],
];

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Names come from whoever signs up, and mail apps turn anything like a web address
// into a link, so only plain names are greeted.
function greetingName(firstName: string | null) {
  const name = firstName?.trim() ?? '';
  return /^[\p{L}\p{M}'’ -]{1,40}$/u.test(name) ? name : 'hero';
}

/** The email a member gets once, the first time they are signed in. */
export function welcomeEmail(firstName: string | null) {
  const name = greetingName(firstName);

  const text = [
    `Hey ${name},`,
    '',
    'Every hero has an origin story, and yours just started. Welcome to Comicspell, the home for people who stay until after the credits.',
    '',
    'PICK YOUR UNIVERSE',
    ...UNIVERSES.map((u) => `- ${u.title}: ${u.line}\n  ${u.url}`),
    '',
    'YOUR NEW POWERS',
    ...POWERS.map((p) => `- ${p.name}: ${p.text}${p.path ? `\n  ${SITE_URL}${p.path}` : ''}`),
    '',
    `Start reading: ${SITE_URL}`,
    '',
    'See you in the next panel,',
    'The Comicspell Team',
    '',
    'P.S. No radioactive spiders were harmed in the making of this email.',
    '',
    `You got this one-time email because you created an account on Comicspell (${SITE_URL}).`,
  ].join('\n');

  const universes = UNIVERSES.map(
    (u) => `
          <tr><td style="padding:0 0 8px;">
            <a href="${u.url}" style="display:block;padding:13px 16px;background:#1b1b1f;border-left:6px solid ${u.color};border-radius:6px;text-decoration:none;font-family:${FONT};">
              <span style="display:block;font-size:16px;line-height:1.35;font-weight:700;color:#ffffff;">${escapeHtml(u.title)}</span>
              <span style="display:block;font-size:14px;line-height:1.45;color:#b4b4bd;">${escapeHtml(u.line)}</span>
            </a>
          </td></tr>`
  ).join('');

  const powers = POWERS.map((p, i) => {
    const text = p.path
      ? `<a href="${SITE_URL}${p.path}" style="color:${INK};text-decoration:underline;">${escapeHtml(p.text)}</a>`
      : escapeHtml(p.text);
    return `
              <tr>
                <td width="42" valign="top" style="padding:7px 0;">
                  <div style="width:30px;height:30px;background:${INK};border-radius:15px;font-family:${COMIC};font-size:16px;line-height:30px;text-align:center;color:${LIME};">${i + 1}</div>
                </td>
                <td valign="top" style="padding:7px 0;font-family:${FONT};font-size:15px;line-height:1.45;color:${INK};"><strong>${escapeHtml(p.name)}.</strong> ${text}</td>
              </tr>`;
  }).join('');

  const socials = SOCIALS.map(
    ([label, url]) => `<a href="${url}" style="color:${LIME};text-decoration:none;font-weight:600;">${label}</a>`
  ).join(' &nbsp;·&nbsp; ');

  const heading = `margin:0 0 14px;font-family:${COMIC};font-size:24px;line-height:1.2;font-weight:700;letter-spacing:0.5px;text-transform:uppercase;`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <title>Welcome to Comicspell</title>
</head>
<body style="margin:0;padding:0;background:#000000;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${PREVIEW}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#000000" style="background:#000000;">
    <tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
        <tr><td bgcolor="${LIME}" style="background:${LIME};border-radius:14px 14px 0 0;">
          <a href="${SITE_URL}"><img src="${SITE_URL}/email/welcome-hero.png" width="600" alt="WELCOME!" style="display:block;width:100%;height:auto;border:0;border-radius:14px 14px 0 0;font-family:${COMIC};font-size:44px;text-align:center;color:${INK};"></a>
        </td></tr>

        <tr><td bgcolor="#111113" style="background:#111113;padding:30px 24px 8px;">
          <p style="margin:0 0 12px;font-family:${FONT};font-size:20px;line-height:1.4;font-weight:700;color:#ffffff;">Hey ${escapeHtml(name)},</p>
          <p style="margin:0 0 26px;font-family:${FONT};font-size:16px;line-height:1.6;color:#d6d6dc;">Every hero has an origin story, and yours just started. Welcome to <strong style="color:#ffffff;">Comicspell</strong>, the home for people who stay until after the credits.</p>

          <h2 style="${heading}color:${LIME};">Pick your universe</h2>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${universes}
          </table>
        </td></tr>

        <tr><td bgcolor="#111113" style="background:#111113;padding:20px 24px 28px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr><td bgcolor="${LIME}" style="background:${LIME};border-radius:10px;padding:22px 20px 16px;">
              <h2 style="${heading}margin-bottom:8px;color:${INK};">Your new powers</h2>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${powers}
              </table>
            </td></tr>
          </table>
        </td></tr>

        <tr><td align="center" bgcolor="#111113" style="background:#111113;padding:0 24px 30px;">
          <a href="${SITE_URL}" style="display:inline-block;padding:15px 30px;background:#ffffff;border-radius:8px;font-family:${FONT};font-size:16px;font-weight:700;color:${INK};text-decoration:none;">Start reading</a>
        </td></tr>

        <tr><td bgcolor="#111113" style="background:#111113;padding:0 24px 30px;border-radius:0 0 14px 14px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
            <td style="padding-right:14px;"><img src="${SITE_URL}/email/logo.png" width="52" height="48" alt="" style="display:block;border:0;border-radius:6px;"></td>
            <td style="font-family:${FONT};font-size:15px;line-height:1.5;color:#d6d6dc;">See you in the next panel,<br><strong style="color:#ffffff;">The Comicspell Team</strong></td>
          </tr></table>
          <p style="margin:18px 0 0;font-family:${FONT};font-size:14px;line-height:1.5;font-style:italic;color:#b4b4bd;">P.S. No radioactive spiders were harmed in the making of this email.</p>
        </td></tr>

        <tr><td align="center" style="padding:22px 16px 8px;font-family:${FONT};font-size:14px;line-height:1.6;">${socials}</td></tr>
        <tr><td align="center" style="padding:0 16px 8px;font-family:${FONT};font-size:12px;line-height:1.6;color:#8e8e98;">You got this one-time email because you created an account on <a href="${SITE_URL}" style="color:#8e8e98;">comicspell.com</a>.</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { subject: 'Your origin story starts now 💥 Welcome to Comicspell', html, text };
}
