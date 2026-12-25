import { coverSrc } from '@/lib/cover';
import { SITE_URL } from '@/lib/site';
import { categoryHref } from '@/lib/slug';

const MAX_SEARCH_DESCRIPTION = 160;

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/** An article's words without its HTML. Works on the server, for search engines only. */
export function plainText(html: string) {
  return html
    .replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/?(?:p|div|h\d|li|ul|ol|tr|td|th|table|br|blockquote)\b[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code) || 32))
    .replace(/&([a-z]+);/gi, (entity, name) => ENTITIES[name.toLowerCase()] ?? entity)
    .replace(/#behappy\s*✌️\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface SearchArticle {
  slug: string;
  title: string;
  short_description: string | null;
  image_url: string | null;
  content: string;
  category: string | null;
  author: string | null;
  created_at: Date | null;
  updated_at: Date | null;
}

export const articlePath = (slug: string) => `/posts/${encodeURIComponent(slug)}`;

/** The writer's short description, or the start of the article if there is none. */
export function searchDescription(article: SearchArticle) {
  if (article.short_description) return article.short_description;
  const text = plainText(article.content);
  if (text.length <= MAX_SEARCH_DESCRIPTION) return text || undefined;
  return `${text.slice(0, MAX_SEARCH_DESCRIPTION).replace(/\s+\S*$/, '')}…`;
}

/** The article described in the schema.org form that Google and others read. */
export function articleJsonLd(article: SearchArticle, authorSlug: string | null) {
  const url = SITE_URL + articlePath(article.slug);
  const category = article.category || 'Marvel';
  const absolute = (path: string) => new URL(path, SITE_URL).href;
  const text = plainText(article.content);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: article.title,
        description: searchDescription(article),
        image: article.image_url ? [absolute(coverSrc(article.image_url))] : undefined,
        datePublished: article.created_at?.toISOString(),
        dateModified: (article.updated_at ?? article.created_at)?.toISOString(),
        articleSection: category,
        articleBody: text,
        wordCount: text ? text.split(' ').length : 0,
        author: {
          '@type': 'Person',
          name: article.author || 'Comicspell',
          url: authorSlug ? absolute(`/user-profile/${encodeURIComponent(authorSlug)}`) : undefined,
        },
        publisher: { '@type': 'Organization', name: 'Comicspell', url: SITE_URL },
        mainEntityOfPage: url,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          {
            '@type': 'ListItem',
            position: 2,
            name: category,
            item: absolute(categoryHref(category)),
          },
          { '@type': 'ListItem', position: 3, name: article.title, item: url },
        ],
      },
    ],
  };
}
