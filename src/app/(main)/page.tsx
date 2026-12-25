// src/app/(main)/page.tsx
import ArticleList from '@/components/home/ArticleList';
import Spotlight from '@/components/home/Spotlight';
import { getFirstPage } from '@/lib/posts';

// Made ahead of time, so readers get it at once. Publishing or editing an article
// refreshes it right away; this many seconds is only for changes made elsewhere.
export const revalidate = 300;

const SPOTLIGHT_SIZE = 5;

const categoryCards = [
  {
    id: 'anime',
    title: 'Anime',
    image:
      'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=600&auto=format&fit=crop',
    slug: '/category/anime',
  },
  {
    id: 'marvel',
    title: 'Marvel',
    image:
      'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?q=80&w=600&auto=format&fit=crop',
    slug: '/category/marvel',
  },
  {
    id: 'dc',
    title: 'DC Comics',
    image:
      'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=600&auto=format&fit=crop',
    slug: '/category/dc-comics',
  },
  {
    id: 'kdrama',
    title: 'K-Drama',
    image:
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?q=80&w=600&auto=format&fit=crop',
    slug: '/category/k-drama',
  },
  {
    id: 'movies',
    title: 'Movie/Series',
    image:
      'https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?q=80&w=600&auto=format&fit=crop',
    slug: '/category/movies-series',
  },
];

export default async function Home() {
  const firstPage = await getFirstPage();

  return (
    <main className="flex min-h-screen flex-col bg-black text-white relative">
      <h1 className="sr-only">Comicspell</h1>
      {/* Section 1: Spotlight Slider Section */}
      <section className="flex flex-col items-center px-6 pt-6 pb-6">
        <div className="w-full max-w-7xl bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-800 relative shadow-2xl">
          <Spotlight items={firstPage.posts.slice(0, SPOTLIGHT_SIZE)} />
        </div>
      </section>

      {/* Section 2: Category Quick Navigation Cards */}
      <section className="flex justify-center px-6 py-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 w-full max-w-7xl">
          {categoryCards.map((card) => (
            <a
              key={card.id}
              href={card.slug}
              className="group relative h-72 md:h-80 rounded-2xl overflow-hidden border border-zinc-800 shadow-[0_12px_24px_-4px_rgba(39,39,42,0.7)] transform transition-all duration-300 hover:scale-105 hover:shadow-[0_18px_32px_-4px_rgba(63,63,70,0.9)]"
            >
              <div
                className="absolute inset-0 bg-cover bg-center transition-all duration-500 group-hover:scale-110 group-hover:blur-[2px]"
                style={{ backgroundImage: `url('${card.image}')` }}
              ></div>

              <div className="absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black via-black/80 to-transparent z-10 pointer-events-none"></div>

              <div className="absolute inset-x-0 bottom-4 flex justify-center z-20 px-4">
                <span className="w-[90%] text-center bg-zinc-900/90 text-zinc-200 text-xs md:text-sm font-bold py-3 px-4 rounded-3xl border-0 shadow-[0_10px_20px_rgba(0,0,0,0.9)] transition-all duration-300 group-hover:scale-105 group-hover:bg-[#b5ff42] group-hover:text-black group-hover:shadow-[0_14px_25px_rgba(0,0,0,0.95)]">
                  {card.title}
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Section 3: Dynamic Repeater Section */}
      <section id="articles" className="flex flex-col items-start px-6 py-6 w-full scroll-mt-28">
        <div className="w-full max-w-7xl mx-auto">
          <ArticleList firstPage={firstPage} />
        </div>
      </section>
    </main>
  );
}
