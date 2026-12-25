import { notFound } from 'next/navigation';
import CategoryArticles from '@/components/category/CategoryArticles';
import { categories, findCategory } from '@/lib/categories';
import { getFirstPage } from '@/lib/posts';

// Made ahead of time and refreshed on publishing, like the home page.
export const revalidate = 300;

export function generateStaticParams() {
  return Object.keys(categories).map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const meta = findCategory(slug);
  if (!meta) notFound();

  return (
    <main className="flex min-h-screen flex-col bg-black text-white relative">
      {/* Category Hero Banner */}
      <section className="px-6 pt-10 pb-6 flex justify-center">
        <div
          className="w-full max-w-7xl h-[300px] md:h-[400px] bg-cover bg-center rounded-2xl overflow-hidden relative flex flex-col justify-end p-8 md:p-12 shadow-2xl border border-zinc-800"
          style={{ backgroundImage: `url('${meta.image}')` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent"></div>
          <div className="relative z-10 space-y-3">
            <span className="text-xs bg-[#b5ff42] text-black font-bold px-3 py-1 rounded uppercase tracking-wider">
              Category
            </span>
            <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight capitalize">
              {meta.title}
            </h1>
            <p className="text-zinc-300 text-sm md:text-base max-w-2xl leading-relaxed">
              {meta.description}
            </p>
          </div>
        </div>
      </section>

      {/* Dynamic Articles List */}
      <section
        id="articles"
        className="flex flex-col items-start px-6 py-10 w-full min-h-[300px] scroll-mt-28"
      >
        <div className="w-full max-w-7xl mx-auto">
          <CategoryArticles
            key={slug}
            slug={slug}
            title={meta.title}
            firstPage={await getFirstPage(slug)}
          />
        </div>
      </section>
    </main>
  );
}
