import 'server-only';
import sanitizeHtml from 'sanitize-html';

// Follows what lib/sanitize.ts lets through in the editor and the preview.
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    ...['a', 'abbr', 'b', 'blockquote', 'br', 'center', 'cite', 'code', 'del', 'details', 'div'],
    ...['dd', 'dl', 'dt', 'em', 'figcaption', 'figure', 'font', 'h1', 'h2', 'h3', 'h4', 'h5'],
    ...['h6', 'hr', 'i', 'img', 'ins', 'kbd', 'li', 'mark', 'ol', 'p', 'picture', 'pre', 'q'],
    ...['s', 'section', 'small', 'source', 'span', 'strike', 'strong', 'sub', 'summary', 'sup', 'time'],
    ...['u', 'ul', 'audio', 'video', 'caption', 'col', 'colgroup', 'table', 'tbody', 'td'],
    ...['tfoot', 'th', 'thead', 'tr'],
  ],
  allowedAttributes: {
    '*': ['align', 'class', 'data-*', 'dir', 'lang', 'style', 'title'],
    a: ['href', 'rel'],
    audio: ['controls', 'loop', 'muted', 'src'],
    col: ['span', 'width'],
    colgroup: ['span'],
    details: ['open'],
    font: ['color', 'face', 'size'],
    img: ['alt', 'height', 'loading', 'sizes', 'src', 'srcset', 'width'],
    ol: ['reversed', 'start', 'type'],
    source: ['media', 'sizes', 'src', 'srcset', 'type'],
    table: ['border', 'cellpadding', 'cellspacing', 'width'],
    td: ['colspan', 'height', 'rowspan', 'valign', 'width'],
    th: ['colspan', 'height', 'rowspan', 'scope', 'valign', 'width'],
    time: ['datetime'],
    video: ['controls', 'height', 'loop', 'muted', 'playsinline', 'poster', 'src', 'width'],
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['http', 'https', 'data'] },
};

/**
 * Article HTML is written by any signed-in user, so it is cleaned before it goes into
 * the page. Works on the server, so the text is in the page from the start.
 */
export function cleanArticleHtml(html: string): string {
  return sanitizeHtml(html, OPTIONS);
}
