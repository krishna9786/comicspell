import DOMPurify from 'dompurify';

// Article HTML is written by any signed-in user, so clean it before it reaches
// the page. Runs in the browser only; on the server it returns nothing.
export function sanitizeArticleHtml(html: string): string {
  if (typeof window === 'undefined') return '';
  return DOMPurify.sanitize(html, { USE_PROFILES: { html: true }, FORBID_TAGS: ['style', 'form'] });
}
