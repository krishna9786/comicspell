import { categoryMood } from '@/lib/editor-categories';
import styles from './write.module.css';

/** The quote for the picked category, in a speech bubble that pops in on each change. */
export default function InspirationQuote({ category }: { category: string }) {
  const { quote, quoteAuthor } = categoryMood(category);

  return (
    <figure key={category} className={`${styles.bubble} px-5 py-4`}>
      <blockquote className="text-base sm:text-lg font-bold leading-snug">
        <span className="sr-only">{quote}</span>
        <span aria-hidden="true">
          {quote.split(' ').map((word, i) => (
            <span key={i} className={styles.word} style={{ '--i': i } as React.CSSProperties}>
              {`${word} `}
            </span>
          ))}
        </span>
      </blockquote>
      <figcaption className="mt-1.5 text-xs font-semibold text-zinc-600">{quoteAuthor}</figcaption>
    </figure>
  );
}
