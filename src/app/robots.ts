import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    // Pages load their articles and profiles from these two, so without them a search
    // engine would see empty pages. The longer rule wins over /api/.
    rules: {
      userAgent: '*',
      allow: ['/', '/api/posts?', '/api/profiles/'],
      disallow: '/api/',
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
