/** Roughly four lines on an article card. */
export const MAX_DESCRIPTION = 180;

// What the automatic one aims for, a little under the limit.
const TARGET = 160;
const TOO_SHORT = 40;

const ABBREVIATION = /(?:^|[\s(“"])(?:Mr|Mrs|Ms|Dr|Prof|St|Jr|Sr|vs|vol|no|ep|e\.g|i\.e|[A-Z])\.\s*$/i;

// Sentences that only make sense after the one before them.
const LEANS_ON_CONTEXT =
  /^(?:and|but|or|so|because|then|also|yet|he|she|it|they|his|her|its|their|this|that|these|those|there|here|however|instead|both|neither|such|which|now|more|together|around|for example)\b/i;

const COMMON_WORDS = new Set(
  `about after again all also and any are because been before being between both but can could did
  does down during each even few for from had has have her here hers him his how into its just like
  many may more most much must not now off once one only other our out over own same she should some
  still such than that the their them then there these they this those through too two under until
  very was way were what when where which while who why will with would you your`.split(/\s+/)
);

// Notes such as "Cover photo: ..." or "Where to watch: ...", and half-sentences.
const LABEL_OR_FRAGMENT = /^(?:[^.:]{1,40}:\s|not\b)/i;

const wordsOf = (text: string) =>
  (text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []).filter((word) => !COMMON_WORDS.has(word));

const tidy = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();

function splitSentences(text: string) {
  const sentences: string[] = [];
  let current = '';
  for (const part of text.split(/(?<=[.!?…]["”’')]*)\s+/)) {
    current = current ? `${current} ${part}` : part;
    if (ABBREVIATION.test(current)) continue;
    sentences.push(current);
    current = '';
  }
  if (current) sentences.push(current);
  return sentences;
}

// The article's own paragraphs: no headings, lists, tables or quote boxes, and
// nothing from a spoiler warning on, so a card never gives the story away.
function readParagraphs(html: string) {
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  const paragraphs: string[] = [];
  for (const node of body.childNodes) {
    if (node instanceof Element) {
      if (node.matches('[data-spoiler-box]') || node.querySelector('[data-spoiler-box]')) break;
      if (!node.matches('p, div, span, b, i, u, a') || Object.keys((node as HTMLElement).dataset).length) {
        continue;
      }
    }
    const text = tidy(node.textContent);
    if (text && !/^#behappy/i.test(text)) paragraphs.push(text);
  }
  return paragraphs;
}

function cutAtWord(text: string) {
  if (text.length <= TARGET) return text;
  return `${text.slice(0, TARGET).replace(/\s+\S*$/, '').replace(/[\s,;:–—-]+$/, '')}…`;
}

/**
 * A short description in the article's own words: the sentence or two that best cover
 * what the whole article and its title are about.
 */
export function describeArticle(title: string, html: string): string {
  if (typeof window === 'undefined') return '';
  const paragraphs = readParagraphs(html);
  if (paragraphs.length === 0) return '';

  const counts = new Map<string, number>();
  for (const word of wordsOf(paragraphs.join(' '))) counts.set(word, (counts.get(word) ?? 0) + 1);
  const titleWords = new Set(wordsOf(title));

  const sentences = paragraphs.flatMap((paragraph, p) =>
    splitSentences(paragraph).map((text, s) => {
      const words = [...new Set(wordsOf(text))];
      const topic = words.reduce(
        (sum, word) => sum + Math.log(counts.get(word) ?? 1) + (titleWords.has(word) ? 1.5 : 0),
        0
      );
      let score = topic / Math.sqrt(words.length + 1);
      // Openings introduce the subject; later paragraphs go into detail.
      if (p === 0) score *= s === 0 ? 2.5 : 1.8;
      else if (p === 1 || s === 0) score *= 1.15;
      if (LEANS_ON_CONTEXT.test(text)) score *= s === 0 ? 0.6 : 0.35;
      if (/\?["”’']?$/.test(text)) score *= 0.8;
      return { text, paragraph: p, score };
    })
  );

  const isUsable = ({ text }: { text: string }) =>
    /[.!?…]["”’')]*$/.test(text) && !LABEL_OR_FRAGMENT.test(text);

  // Every run of neighbouring sentences that fits. Sentences from different places
  // read as if one were about the other, so they are never put together.
  let best = { text: '', score: 0 };
  sentences.forEach((first, i) => {
    let text = '';
    let score = 0;
    for (let n = i; n < sentences.length; n++) {
      const sentence = sentences[n];
      if (sentence.paragraph !== first.paragraph || !isUsable(sentence)) break;
      text = text ? `${text} ${sentence.text}` : sentence.text;
      if (text.length > TARGET) break;
      score += n === i ? sentence.score : sentence.score / 2;
      if (text.length >= TOO_SHORT && score > best.score) best = { text, score };
    }
  });
  return best.text || cutAtWord(paragraphs[0]);
}

/** Whether the article itself already says this, so its page needn't say it twice. */
export function repeatsArticle(description: string, html: string): boolean {
  if (typeof window === 'undefined') return false;
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  const start = tidy(description).replace(/…$/, '').slice(0, TOO_SHORT);
  return start !== '' && tidy(body.textContent).includes(start);
}
