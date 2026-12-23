export type Category = { title: string; description: string; image: string };

export const categories: Record<string, Category> = {
  marvel: {
    title: 'Marvel',
    description: 'Explore the latest news, easter eggs, cinematic universe theories, and comic deep-dives into the Marvel multiverse.',
    image: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?q=80&w=1200&auto=format&fit=crop',
  },
  'dc-comics': {
    title: 'DC Comics',
    description: 'Get deep insights into Gotham, Metropolis, James Gunn’s DCU chapter one, and upcoming character arcs.',
    image: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1200&auto=format&fit=crop',
  },
  anime: {
    title: 'Anime',
    description: 'Stay ahead with final saga theories, episode breakdowns, and major announcements from the world of Japanese animation.',
    image: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=1200&auto=format&fit=crop',
  },
  'movies-series': {
    title: 'Movies & Series',
    description: 'Your go-to spot for box office hits, hidden easter eggs, and episodic television breakdowns.',
    image: 'https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?q=80&w=1200&auto=format&fit=crop',
  },
  'k-drama': {
    title: 'K-Drama',
    description: 'Catch up on trending romance, sci-fi thrillers, and upcoming shows dominating Korean television.',
    image: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=1200&auto=format&fit=crop',
  },
};

export function findCategory(slug: string): Category | null {
  return Object.hasOwn(categories, slug) ? categories[slug] : null;
}
