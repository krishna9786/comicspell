export interface EditorCategory {
  name: string;
  icon: string;
  /** Floats around the page heading. */
  sticker: string;
  desc: string;
  /** The colour the page takes on while this category is picked. */
  color: string;
  /** The matching answer to "Which fan are you?" on a profile page, if there is one. */
  fandom?: string;
  quote: string;
  quoteAuthor: string;
}

export const EDITOR_CATEGORIES: EditorCategory[] = [
  {
    name: 'Marvel',
    icon: '🔴',
    sticker: '🕸️',
    desc: 'Marvel Cinematic Universe and comics',
    color: '#ff5a5a',
    fandom: 'Marvel',
    quote: "That is America's ass, and this is your universe to write. Make every panel legendary.",
    quoteAuthor: 'MCU Editorial',
  },
  {
    name: 'DC Comics',
    icon: '🔵',
    sticker: '🦇',
    desc: 'DC films, series and graphic novels',
    color: '#4da6ff',
    fandom: 'DC',
    quote:
      "It's not who you are underneath, but what you do that defines you. Write your masterpiece.",
    quoteAuthor: 'Batman Begins',
  },
  {
    name: 'Anime & Manga',
    icon: '⚡',
    sticker: '⚡',
    desc: 'Japanese animation and manga series',
    color: '#ffb52e',
    fandom: 'Anime',
    quote:
      "If you don't take risks, you can't create a future! Push your storytelling beyond its limits.",
    quoteAuthor: 'Monkey D. Luffy',
  },
  {
    name: 'Movies / Series',
    icon: '🎬',
    sticker: '🍿',
    desc: 'Everything else on the big and small screen',
    color: '#c08cff',
    quote:
      'Great movies and stories are legends that keep walking in our hearts. Tell yours brilliantly.',
    quoteAuthor: 'Cinema Lore',
  },
  {
    name: 'K-Drama',
    icon: '☕',
    sticker: '🫰',
    desc: 'Korean drama series and specials',
    color: '#ff7eb6',
    fandom: 'KDrama',
    quote:
      'Every heart-wrenching twist and emotional peak starts with a single passionate sentence.',
    quoteAuthor: 'K-Drama Scriptwriter',
  },
];

const NO_CATEGORY = {
  color: '#b5ff42',
  quote: 'Every great story starts with a writer who believed in the impossible.',
  quoteAuthor: 'Comicspell Creators',
};

export function findEditorCategory(name: string) {
  return EDITOR_CATEGORIES.find((category) => category.name === name) ?? null;
}

/** The colour and quote for a category, or the site's own when none is picked. */
export function categoryMood(name: string) {
  const { color, quote, quoteAuthor } = findEditorCategory(name) ?? NO_CATEGORY;
  return { color, quote, quoteAuthor };
}

/** The category that fits the fandom a writer chose on their profile. */
export function categoryForFandom(fandom: string | null | undefined) {
  const wanted = fandom?.toLowerCase();
  return EDITOR_CATEGORIES.find((c) => wanted && c.fandom?.toLowerCase() === wanted)?.name ?? '';
}
