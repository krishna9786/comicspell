export function toSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** The category page a post belongs to. The editor and the site name some differently. */
export function categoryHref(category: string | null | undefined) {
  const slug = toSlug(category || 'marvel');
  return `/category/${slug === 'anime-manga' ? 'anime' : slug}`;
}
