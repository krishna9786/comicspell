import Link from 'next/link';
import { findEditorCategory } from '@/lib/editor-categories';
import type { WriterProfile } from '@/lib/types';
import InspirationQuote from './InspirationQuote';
import styles from './write.module.css';

const STICKER_SPOTS = [
  'left-[46%] top-5 text-3xl',
  'left-[40%] bottom-6 text-2xl [animation-delay:-1.6s]',
  'right-5 bottom-5 text-4xl [animation-delay:-3.1s]',
];

export default function WriterHero({
  writer,
  category,
}: {
  writer: WriterProfile;
  category: string;
}) {
  const sticker = findEditorCategory(category)?.sticker ?? '✏️';
  const profileHref = `/user-profile/${encodeURIComponent(writer.slug)}`;

  return (
    <section className="relative overflow-hidden rounded-3xl border-2 border-(--accent) bg-[#0c0c0c]">
      <div aria-hidden="true">
        <div className={styles.rays} />
        <div className={styles.dots} />
        {STICKER_SPOTS.map((spot) => (
          <span key={spot} className={`${styles.sticker} ${spot} hidden md:block`}>
            {sticker}
          </span>
        ))}
      </div>

      <div className="relative grid items-center gap-8 p-6 sm:p-8 md:grid-cols-[1fr_minmax(0,400px)] md:p-10">
        <div>
          <h1 className={`${styles.comic} text-6xl leading-[0.9] text-white sm:text-7xl lg:text-8xl`}>
            <span className={styles.titleLine}>Write</span>
            <span className={`${styles.titleLine} ${styles.outlined}`}>for us!</span>
          </h1>
          <p className="mt-4 max-w-sm text-base leading-relaxed text-zinc-200">
            Pick your universe, tell the story only a fan can tell, and send it to our editors.
          </p>
        </div>

        <div>
          <InspirationQuote category={category} />

          <div className="mt-9 flex items-center gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-(--accent) bg-black text-2xl font-black text-(--accent)">
              {writer.picture ? (
                <img src={writer.picture} alt="" className="h-full w-full object-cover" />
              ) : (
                writer.name.charAt(0).toUpperCase()
              )}
            </span>
            <div className="min-w-0 rounded-xl bg-black/75 px-3 py-2">
              <p className="truncate text-base font-extrabold text-white">{writer.name}</p>
              <p className="text-xs text-zinc-300">
                Your byline.{' '}
                <Link
                  href={profileHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-(--accent) underline underline-offset-2 hover:text-white"
                >
                  Open your profile
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
