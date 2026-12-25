// The free part of the automatic article check: rules that need no paid service. They
// can't understand a text. They find copied sentences, leftovers of chat tools, harmful
// or spammy words and thin articles.

export interface Problem {
  /** A sentence for the writer. */
  message: string;
  action: 'add' | 'change';
  /** Taken off a score of 100. */
  points: number;
  /** Too bad to be made up for by the rest of the article. */
  serious?: boolean;
}

export interface TextCheck {
  problems: Problem[];
  /** Why a person has to decide, for the admin only. */
  holds: string[];
  strengths: string[];
}

export interface ArticleText {
  title: string;
  /** Cleaned HTML, as readers get it. */
  html: string;
  /** The same as plain text, one line for each block. */
  text: string;
}

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu) ?? [];

const sentences = (text: string) =>
  text
    .split(/\n+|(?<=[.!?…]["”’)]?)\s+/u)
    .map((s) => s.trim())
    .filter(Boolean);

const cut = (text: string) => (text.length > 120 ? `${text.slice(0, 119).trimEnd()}…` : text);

const RUN = 8;

/** How much of a text, from 0 to 1, is word for word in another one. */
export function sharedPart(text: string, other: string) {
  const runs = (list: string[]) =>
    list.slice(0, Math.max(0, list.length - RUN + 1)).map((_, i) => list.slice(i, i + RUN).join(' '));
  const own = runs(words(text));
  if (own.length === 0) return 0;
  const theirs = new Set(runs(words(other)));
  return own.filter((run) => theirs.has(run)).length / own.length;
}

const MOST_SENTENCES = 15;

/** Long sentences from all over a text, as plain words, to look for elsewhere. */
export function sentencesToSearch(text: string): { sentence: string; phrase: string }[] {
  const long = sentences(text)
    // A marked quote is allowed to be somewhere else too.
    .filter((s) => !/^["“'‘]|["”][.!?]?$/.test(s))
    .map((sentence) => ({ sentence, words: words(sentence) }))
    .filter((s) => s.words.length >= 10);
  const step = Math.max(1, long.length / MOST_SENTENCES);
  return Array.from({ length: Math.min(long.length, MOST_SENTENCES) }, (_, i) => long[Math.floor(i * step)])
    .map((s) => ({ sentence: s.sentence, phrase: s.words.slice(0, 12).join(' ') }));
}

// The commonest English words make up about 40% of any English text.
const COMMON = new Set(
  ('the a an and or but of to in on for with at by from as is are was were be been it its this that ' +
    'he she they his her their you your i we our not has have had who what when which will would can ' +
    'if so than then there about after before into out up all one more no do does just').split(' ')
);

const CHAT_LEFTOVERS =
  /\bas an ai(?: language model\b|,? i\b)|\bas a (?:large )?language model\b|\bi (?:cannot|can['’]t) (?:browse|access) the internet\b|\bmy (?:knowledge|training) (?:cut-?off|data)\b|\bcertainly! here|\bsure[!,] here(?:['’]s| is| are)\b|\bhere(?:['’]s| is) (?:a|the|your) (?:revised|rewritten|polished|draft) (?:version|article|blog post)\b|\boaicite\b|\bcontentReference\b|\bcite\w*turn\d|utm_source=(?:chatgpt|openai|perplexity|copilot)/i;

// Any one of these is normal. Several in one article are worth a look.
const STOCK_PHRASES = [
  /\bi hope this helps\b/i, /\blet me know if you(?:['’]d| would) like\b/i,
  /\bdelv(?:e|es|ing) (?:into|deeper)\b/i, /\brich tapestry\b|\btapestry of\b/i,
  /\bin today['’]s (?:fast-paced|digital|ever)/i, /\bit(?:['’]s| is) (?:important|worth) (?:to note|noting)\b/i,
  /\b(?:stands as |is )?a testament to\b/i, /\bin conclusion,/i, /\bever-evolving\b/i,
  /\bnavigat(?:e|ing) the complexit/i, /\bin the realm of\b/i, /\bunderscor(?:e|es|ing) the\b/i,
  /\bmoreover,/i, /\bfurthermore,/i, /\bplays? a (?:crucial|pivotal|vital) role\b/i,
  /\bwhether you(?:['’]re| are) a .{3,60} or a /i, /\bnot just .{3,60}[,—–;] (?:it['’]s|but)\b/i,
];

const PIRACY =
  /\b(?:123movies|fmovies|putlocker|gogoanime|kissanime|9anime|aniwatch|zoro\.to|soap2day|thepiratebay|1337x|yts\.mx|rarbg|nyaa\.si|tamilrockers|filmyzilla|mangakakalot|manganato)\b|\bmagnet:\?|\b(?:download|watch|stream)\b.{0,40}\b(?:torrent|camrip|cam rip|full movie free|free full movie)\b|\bpirated (?:copy|version|link|stream)\b/i;

const HARM = /\bkill (?:yourself|yourselves)\b|\bkys\b|\b(?:go|should) (?:and )?die,? (?:you|all)\b/i;

const EXPLICIT =
  /\b(?:porn\w*|hentai|xxx|onlyfans|blow ?jobs?|cumshot|nudes?|leaked (?:pics|photos|video)|sex (?:tape|scenes?|video)|rape[ds]?|incest)\b/i;

const SLURS = /\b(?:n[i1]gg(?:er|a)s?|fagg?ots?|k[i1]kes?|tr[a4]nn(?:y|ies)|ch[i1]nks?|sp[i1]cs?|retard(?:s|ed)?)\b/i;

const SPAM =
  /\b(?:online casino|sports? betting|viagra|cialis|payday loan|crypto (?:giveaway|signals)|forex signals|work from home and earn|earn \$?\d+[\d,]* (?:a|per) (?:day|week)|buy (?:followers|likes)|seo services|guest post service)\b/i;

const CONTACT = /\b(?:whats ?app|telegram|call us|dm me|text me)\b.{0,40}(?:\+?\d[\d ()-]{7,}|@\w{4,}|t\.me\/)|\bwa\.me\/\d|\bt\.me\/\w/i;

const PLACEHOLDER = /\blorem ipsum\b|\[(?:insert|your|add)\b[^\]]*\]|\bRow \d+, Col \d+\b|^(?:Header|Cell) \d+$/im;

const SWEARING = /\b(?:fuck\w*|motherfuck\w*|shit(?:ty|s)?|bullshit|cunts?|bitch(?:es)?|assholes?)\b/gi;

const SHORT_LINKS = /https?:\/\/(?:bit\.ly|tinyurl\.com|goo\.gl|cutt\.ly|shorturl\.at|is\.gd|rb\.gy)\//i;

/** Checks everything that needs only the article itself. */
export function checkText({ title, html, text }: ArticleText): TextCheck {
  const problems: Problem[] = [];
  const holds: string[] = [];
  const strengths: string[] = [];
  const add = (points: number, message: string) => problems.push({ message, points, action: 'add' });
  const change = (points: number, message: string, serious = false) =>
    problems.push({ message, points, action: 'change', ...(serious && { serious }) });

  // What a link points to counts as much as what the article says.
  const links = [...html.matchAll(/<a\b[^>]*\shref="([^"]*)"/gi)].map((m) => m[1]);
  const everything = [title, text, ...links].join('\n');
  const find = (pattern: RegExp) => everything.match(pattern)?.[0].trim();

  const list = words(text);
  const count = list.length;

  // Length and structure
  if (count < 150) add(45, `The article is very short (word count: ${count}). Tell the whole story, in at least 400 words.`);
  else if (count < 300) add(25, `The article has ${count} words. Go deeper, for example with a scene or a reason for your opinion. Aim for at least 400 words.`);
  else if (count < 400) add(12, `The article has ${count} words. One more section would make it complete. Aim for at least 400 words.`);

  const headings = (html.match(/<h[1-4]\b/gi) ?? []).length;
  if (count >= 400 && headings === 0) add(8, 'Add a few headings, so readers can find their way through the article.');

  const blocks = text.split(/\n+/).map((block) => words(block).length);
  if (Math.max(0, ...blocks) > 180) change(6, 'Split the longest paragraph into two or three shorter ones.');

  // Title
  const titleWords = words(title);
  const letters = title.match(/\p{L}/gu) ?? [];
  if (titleWords.length < 3) add(12, 'Make the title more specific, so readers know what they will get.');
  else if (title.length > 120) change(5, 'Shorten the title to under 100 characters.');
  if (letters.length >= 10 && letters.filter((c) => c !== c.toLowerCase()).length > letters.length * 0.7) {
    change(11, 'Write the title in normal letters, not in capitals.');
  }
  if (/[!?]{2,}/.test(title)) change(5, 'Use at most one exclamation or question mark in the title.');
  const inText = new Set(list);
  const telling = titleWords.filter((word) => word.length > 3 && !COMMON.has(word));
  if (count >= 150 && telling.length >= 2 && !telling.some((word) => inText.has(word))) {
    change(15, 'The title doesn’t match the text. None of its main words come up in the article.');
  }

  // Repeated and unfinished text
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const sentence of sentences(text)) {
    const key = words(sentence);
    if (key.length < 6) continue;
    if (seen.has(key.join(' '))) repeated.add(sentence);
    seen.add(key.join(' '));
  }
  if (repeated.size > 0) {
    change(Math.min(35, 11 * repeated.size), `Remove repeated sentences, such as “${cut([...repeated][0])}”`);
  }
  const start = list.slice(0, 300);
  if (count >= 150 && new Set(start).size < start.length * 0.3) {
    change(41, 'The same words come up again and again. Rewrite the article with more detail.');
  }
  const placeholder = find(PLACEHOLDER);
  if (placeholder) change(20, `Replace or remove the unfinished part “${cut(placeholder)}”.`);

  // Chat tools. Only a clear leftover counts against the writer.
  const leftover = find(CHAT_LEFTOVERS);
  if (leftover) {
    change(30, `“${cut(leftover)}” looks like a leftover from a chat tool. Write the article yourself, in your own voice.`);
  }
  const stock = STOCK_PHRASES.map(find).filter((phrase) => phrase !== undefined);
  if (stock.length >= 4) {
    holds.push(`It may be AI-written, because it uses several stock phrases: ${stock.map((p) => `“${cut(p)}”`).join(', ')}. This is only a guess.`);
  }

  // Harm and spam
  const piracy = find(PIRACY);
  if (piracy) change(41, `Remove “${cut(piracy)}”. We can’t point readers to pirated copies.`, true);
  const harm = find(HARM);
  if (harm) holds.push(`It contains “${cut(harm)}”. Please check that it is no threat.`);
  const explicit = find(EXPLICIT);
  if (explicit) holds.push(`It contains “${cut(explicit)}”. Please check whether the context is fine.`);
  if (find(SLURS)) holds.push('It contains a word that is often used as a slur. Please check the context.');
  const spam = find(SPAM);
  if (spam) change(30, `Remove the promotion “${cut(spam)}”.`);
  const contact = find(CONTACT);
  if (contact) change(20, `Remove the contact details “${cut(contact)}”.`);
  if ((everything.match(SWEARING) ?? []).length >= 3) change(11, 'Tone down the swearing. Many of our readers are young.');

  // Links
  if (links.some((link) => SHORT_LINKS.test(link)) || SHORT_LINKS.test(text)) {
    change(11, 'Replace shortened links with the full address, so readers see where they lead.');
  }
  if (links.length > 5 && links.length > count / 60) {
    change(15, `The article has ${links.length} links. Keep only those that help the reader.`);
  }

  if (/style="[^"]*(display:\s*none|visibility:\s*hidden|opacity:\s*0(?![.\d])|font-size:\s*0)/i.test(html)) {
    holds.push('It contains hidden text.');
  }
  // These rules only know English.
  if (count >= 30 && list.filter((word) => COMMON.has(word)).length < count * 0.22) {
    holds.push('It doesn’t look like normal English text, so the check can’t read it well.');
  }

  // Sincere, because each one is only said when it is true.
  if (count >= 400) strengths.push(`You took your time with this one: ${count} words that go into detail.`);
  if (headings >= 2) strengths.push('Your headings make the article easy to follow.');
  if (/\b(?:i|my|me)\b/i.test(text)) strengths.push('Your own view comes through, and that is what readers come back for.');
  if (links.length > 0 && links.length <= 5) strengths.push('Your links let readers find out more.');
  if (titleWords.length >= 5 && title.length <= 100) strengths.push('Your title tells readers what they will get.');
  if (strengths.length === 0) strengths.push('You have a topic our readers care about, and a start to build on.');

  return { problems, holds, strengths: strengths.slice(0, 3) };
}
