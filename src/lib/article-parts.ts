import { escapeHtml } from '@/lib/escape-html';

// The optional picture parts at the end of an article: a collage of pictures with their
// credits, and "What fans are saying" with screenshots of posts on X and Reddit. The posts
// table has no columns for them, so they are kept in the article's HTML, each in a
// <section> of its own. The editor takes them out again when an article is reopened.

export interface Picture {
  src: string;
  width: number;
  height: number;
}

export interface CollagePhoto extends Picture {
  credit: string;
}

export interface FanPost extends Picture {
  /** The post's address. */
  url: string;
  /** Who wrote the post, with or without the @ or u/. */
  name: string;
}

export const MAX_COLLAGE_PHOTOS = 7;
export const MAX_FAN_POSTS = 5;

const FANS_HEADING = 'What fans are saying';

export type FanSite = 'X' | 'Reddit';

/** What a post's address says about it, or null if it isn't a post on X or Reddit. */
export function readPostUrl(
  input: string
): { url: string; site: FanSite; author: string; subreddit: string } | null {
  const typed = input.trim();
  let link: URL;
  try {
    link = new URL(/^https?:\/\//i.test(typed) ? typed : `https://${typed}`);
  } catch {
    return null;
  }
  const host = link.hostname.toLowerCase().replace(/^(?:www|m|mobile|old|new|np)\./, '');
  const path = link.pathname.replace(/\/+$/, '');

  if (host === 'x.com' || host === 'twitter.com') {
    const post = path.match(/^\/(\w{1,20})\/(?:web\/)?status\/(\d+)/);
    if (!post) return null;
    const [, handle, id] = post;
    const author = handle === 'i' ? '' : `@${handle}`;
    return { url: `https://x.com/${handle}/status/${id}`, site: 'X', author, subreddit: '' };
  }

  const reddit = { site: 'Reddit' as const, author: '', subreddit: '' };
  if (host === 'redd.it' && /^\/\w+$/.test(path)) return { ...reddit, url: `https://redd.it${path}` };
  if (host === 'reddit.com') {
    const post = path.match(/^\/(r|u|user)\/([\w-]+)\/(?:comments|s)\/\w+/);
    if (!post) return null;
    const [, kind, name] = post;
    return {
      ...reddit,
      url: `https://www.reddit.com${path}`,
      ...(kind === 'r' ? { subreddit: `r/${name}` } : { author: `u/${name}` }),
    };
  }
  return null;
}

function fanCredit({ url, name }: FanPost) {
  const post = readPostUrl(url);
  const bare = name.trim().replace(/^(?:@|\/?u\/)/i, '');
  if (!post) return bare;
  const place = post.subreddit ? `${post.subreddit} on Reddit` : post.site;
  if (!bare) return place;
  return post.site === 'X'
    ? `@${bare} on X`
    : `u/${bare} ${post.subreddit ? 'in' : 'on'} ${place}`;
}

/** What is still missing before the article can be sent, or null. */
export function fanPostProblem(post: FanPost): string | null {
  if (!post.url.trim()) return 'Paste the link to the post.';
  if (!readPostUrl(post.url)) return 'This isn’t a link to a post on X or Reddit.';
  if (!post.name.trim()) return 'Add the username of the person who wrote the post.';
  return null;
}

// Height for a width of 1. Older or unreadable pictures count as a usual photo.
const tallness = ({ width, height }: Picture) => (width > 0 && height > 0 ? height / width : 2 / 3);

interface Look {
  /** How much wider the big column should be than the small one. */
  bigToSmall: number;
  /** Height of the line below each picture, for a column width of 1. */
  caption: number;
}

const COLLAGE_LOOK: Look = { bigToSmall: 1.5, caption: 0 };
// Screenshots hold text, which has to stay readable in the small column too.
const FANS_LOOK: Look = { bigToSmall: 1.25, caption: 0.13 };

/**
 * Splits pictures into two columns of different widths that end at the same height
 * without cropping. Of all ways to split them, takes the one with the clearest mix of
 * big and small pictures that keeps the small ones readable.
 */
function collageColumns<T extends Picture>(
  pictures: T[],
  { bigToSmall, caption }: Look
): { pictures: T[]; grow: number }[] {
  if (pictures.length < 2) return [{ pictures, grow: 1 }];

  const heightOf = (picture: T) => tallness(picture) + caption;
  const total = pictures.reduce((sum, picture) => sum + heightOf(picture), 0);
  let best = { cost: Infinity, inFirst: 1, ratio: 1 };
  // Bit i says that picture i is in the first column. The first picture always is.
  for (let inFirst = 1; inFirst < 2 ** pictures.length - 1; inFirst += 2) {
    const first = pictures.reduce((sum, p, i) => (inFirst & (1 << i) ? sum + heightOf(p) : sum), 0);
    const ratio = (total - first) / first;
    const cost = Math.abs(Math.abs(Math.log(ratio)) - Math.log(bigToSmall));
    if (cost < best.cost) best = { cost, inFirst, ratio };
  }
  const isFirst = (_: T, i: number) => Boolean(best.inFirst & (1 << i));
  return [
    { pictures: pictures.filter(isFirst), grow: Math.min(2.2, Math.max(0.45, best.ratio)) },
    { pictures: pictures.filter((p, i) => !isFirst(p, i)), grow: 1 },
  ];
}

const image = ({ src, width, height }: Picture, alt: string) =>
  `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" loading="lazy"` +
  `${width > 0 && height > 0 ? ` width="${width}" height="${height}"` : ''}>`;

function section<T extends Picture>(
  part: 'collage' | 'fans',
  pictures: T[],
  look: Look,
  heading: string,
  figure: (picture: T, order: string) => string
) {
  if (pictures.length === 0) return '';
  const columns = collageColumns(pictures, look).map(
    (column) =>
      `<div style="flex-grow:${column.grow.toFixed(3)}">${column.pictures
        .map((picture) => figure(picture, `data-order="${pictures.indexOf(picture)}"`))
        .join('')}</div>`
  );
  return `<section data-part="${part}">${heading}<div data-columns="${columns.length}">${columns.join('')}</div></section>`;
}

export const collageHtml = (photos: CollagePhoto[]) =>
  section('collage', photos, COLLAGE_LOOK, '', (photo, order) => {
    const credit = photo.credit.trim();
    return (
      `<figure ${order} style="flex-grow:${tallness(photo).toFixed(3)}">` +
      image(photo, credit ? `Picture by ${credit}` : 'Picture') +
      `${credit ? `<figcaption>${escapeHtml(credit)}</figcaption>` : ''}</figure>`
    );
  });

export const fansHtml = (posts: FanPost[]) =>
  section('fans', posts, FANS_LOOK, `<h2>${FANS_HEADING}</h2>`, (post, order) => {
    const credit = fanCredit(post);
    const url = readPostUrl(post.url)?.url;
    const link = (html: string) =>
      url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer nofollow">${html}</a>` : html;
    return (
      `<figure ${order} data-url="${escapeHtml(post.url.trim())}" data-name="${escapeHtml(post.name.trim())}">` +
      link(image(post, credit ? `Screenshot of a post by ${credit}` : 'Screenshot of a post')) +
      `${credit ? `<figcaption>Posted by ${link(escapeHtml(credit))}</figcaption>` : ''}</figure>`
    );
  });

const PARTS = /<section\b[^>]*\bdata-part="(collage|fans)"[^>]*>([\s\S]*?)<\/section>/gi;

/** The article without its picture parts. */
export const withoutParts = (html: string) => html.replace(PARTS, '');

const ENTITIES: Record<string, string> = {
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&amp;': '&',
};
const unescapeHtml = (text: string) => text.replace(/&(?:lt|gt|quot|#39|amp);/g, (e) => ENTITIES[e]);

/** Takes the picture parts out of an article, so that they can be edited. */
export function splitParts(html: string): { text: string; photos: CollagePhoto[]; fans: FanPost[] } {
  const photos: CollagePhoto[] = [];
  const fans: FanPost[] = [];
  for (const [, part, inner] of html.matchAll(PARTS)) {
    const figures = (inner.match(/<figure\b[\s\S]*?<\/figure>/gi) ?? [])
      .map((figure) => {
        const read = (name: string) =>
          unescapeHtml(figure.match(new RegExp(`\\s${name}="([^"]*)"`, 'i'))?.[1] ?? '');
        const caption = figure.match(/<figcaption>([\s\S]*?)<\/figcaption>/i)?.[1] ?? '';
        return {
          order: Number(read('data-order')),
          picture: { src: read('src'), width: Number(read('width')), height: Number(read('height')) },
          credit: unescapeHtml(caption.replace(/<[^>]+>/g, '')),
          url: read('data-url'),
          name: read('data-name'),
        };
      })
      .filter(({ picture }) => /^https?:\/\//i.test(picture.src))
      .sort((a, b) => a.order - b.order);
    if (part.toLowerCase() === 'fans') {
      fans.push(...figures.map(({ picture, url, name }) => ({ ...picture, url, name })));
    } else {
      photos.push(...figures.map(({ picture, credit }) => ({ ...picture, credit })));
    }
  }
  return {
    text: withoutParts(html),
    photos: photos.slice(0, MAX_COLLAGE_PHOTOS),
    fans: fans.slice(0, MAX_FAN_POSTS),
  };
}
