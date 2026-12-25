'use client';

import { useEffect, useState } from 'react';
import { preload } from 'react-dom';
import CoverImage from '@/components/CoverImage';
import { coverSrc } from '@/lib/cover';
import { categoryHref } from '@/lib/slug';
import type { Post } from '@/lib/types';

/** The newest articles, one at a time. */
export default function Spotlight({ items }: { items: Post[] }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (items.length === 0) return;

    const timer = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % items.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [items.length]);

  const handleNext = () => {
    if (items.length === 0) return;
    setCurrentIndex((prevIndex) => (prevIndex + 1) % items.length);
  };

  const handlePrev = () => {
    if (items.length === 0) return;
    setCurrentIndex(
      (prevIndex) => (prevIndex - 1 + items.length) % items.length
    );
  };

  // The list can get shorter when the page is refreshed with newer articles.
  const currentItem = items[currentIndex] ?? items[0];
  const currentItemImage = currentItem?.image_url;

  // The browser would otherwise only find a background picture after the styles.
  const firstImage = items[0]?.image_url;
  if (firstImage) preload(coverSrc(firstImage), { as: 'image', fetchPriority: 'high' });

  if (!currentItem) {
    return (
      <div className="h-[390px] md:h-[550px] flex items-center justify-center text-zinc-500 text-sm">
        No featured articles yet.
      </div>
    );
  }

  return (
    <div
      className="h-[390px] md:h-[550px] flex flex-col justify-end p-8 md:p-12 relative"
    >
      {/* Only the picture fades: its position belongs to the next picture at once. */}
      {currentItemImage && (
        <CoverImage
          imageUrl={currentItemImage}
          className="[transition:background-image_700ms_ease-in-out]"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent"></div>

      <div className="relative z-10">
        <a
          href={
            categoryHref(currentItem.category)
          }
          className="text-xs bg-[#b5ff42] text-black font-bold px-2.5 py-1 rounded mb-3 inline-block hover:opacity-90 transition"
        >
          {currentItem.category}
        </a>
        <h2 className="text-2xl md:text-4xl font-extrabold text-white max-w-3xl leading-tight">
          {currentItem.title}
        </h2>
        <a
          href={
            currentItem.slug ? `/posts/${currentItem.slug}` : `/posts/${currentItem.id}`
          }
          className="mt-4 inline-block bg-[#22c55e] text-black font-semibold text-sm px-6 py-2.5 rounded-full hover:bg-[#16a34a] transition"
        >
          Read More
        </a>
      </div>

      <button
        onClick={handlePrev}
        className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/60 text-white p-3 rounded-full hover:bg-black transition z-20 cursor-pointer"
      >
        &#10094;
      </button>
      <button
        onClick={handleNext}
        className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/60 text-white p-3 rounded-full hover:bg-black transition z-20 cursor-pointer"
      >
        &#10095;
      </button>

      <div className="absolute bottom-6 right-8 flex space-x-2 z-20">
        {items.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setCurrentIndex(idx)}
            className={`w-2.5 h-2.5 rounded-full transition-all cursor-pointer ${
              currentIndex === idx ? 'bg-[#b5ff42] w-6' : 'bg-white/50'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
