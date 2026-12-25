// Checks on a cover image that need no more than its credit, its file name and the
// notes stored inside the file. Used by the editor and by the server.
// None of this can prove that a picture may be used: it finds problems, not permission.

export interface CoverFinding {
  /** 'fix': the writer has to change something. 'warn': a person should look at it. */
  level: 'fix' | 'warn';
  message: string;
}

const AGENCIES =
  /getty\s?images|\bgetty\b|shutterstock|i-?stock(?:photo)?\b|alamy|adobe\s?stock|depositphotos|dreamstime|123rf|associated press|\bap photo\b|\breuters\b|\bafp\b|picture alliance|\bimago\b|wire\s?image|film\s?magic/i;

// The owners of most stills, posters and panels a pop culture site is sent.
const STUDIOS = new RegExp(
  `\\b(?:${[
    ...['marvel', 'disney', 'pixar', 'lucasfilm', '20th century', 'dc comics', 'dc studios', 'dc'],
    ...['warner', 'hbo', 'new line', 'legendary', 'sony', 'columbia pictures', 'universal'],
    ...['paramount', 'lionsgate', 'a24', 'netflix', 'amazon', 'prime video', 'mgm', 'apple tv'],
    ...['hulu', 'bbc', 'amc', 'image comics', 'dark horse', 'crunchyroll', 'aniplex', 'mappa'],
    ...['toei', 'toho', 'ufotable', 'wit studio', 'studio bones', 'madhouse', 'pierrot'],
    ...['kyoto animation', 'ghibli', 'a-1 pictures', 'cloverworks', 'shueisha', 'kodansha'],
    ...['shogakukan', 'viz media', 'bandai', 'tvn', 'cj enm', 'studio dragon', 'jtbc', 'kbs'],
    ...['sbs', 'mbc', 'tving', 'viki', 'coupang play', 'nintendo'],
  ].join('|')})\\b`,
  'i'
);

const FREE_SOURCES = /\b(?:unsplash|pexels|pixabay)\b/i;
const FREE_LICENCES =
  /\bcc[\s-]?(?:0|by)\b|creative commons|public domain|gemeinfrei/i;
// No commercial use, or no changes, which includes cropping.
const LIMITED_LICENCES = /\bcc[\s-]?by[\w\s-]*-(?:nc|nd)\b|\bnon-?commercial\b|\bno-?deriv/i;
const OWN_WORK =
  /\b(?:my|our) own\b|\bown (?:work|photo|picture|image|art\w*|drawing|design|illustration)\b|\b(?:photo|picture|image|art\w*|drawing|illustration)? ?by me\b/i;
const AI_MADE =
  /\bA\.?I\b\.?(?!\p{L})|\bai[\s-](?:generated|made|art|image)|[Mm]idjourney|DALL[\s·-]?E|[Ss]table [Dd]iffusion|[Cc]hat ?GPT/u;
const PERMISSION = /\bpermission\b|\blicen[cs]ed\b|\bpress (?:kit|site|room|image)\b/i;

// Places a picture was found, and filler. A credit made only of these names nobody.
const NOT_A_NAME = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${[
    ...['google', 'bing', 'yahoo', 'pinterest', 'instagram', 'insta', 'facebook', 'twitter', 'x'],
    ...['reddit', 'tumblr', 'tiktok', 'youtube', 'whatsapp', 'telegram', 'discord', 'imdb'],
    ...['wikipedia', 'wikimedia', 'commons', 'flickr', 'deviantart', 'artstation', 'fandom'],
    ...['wiki', 'unsplash', 'pexels', 'pixabay', 'internet', 'online', 'web', 'website', 'site'],
    ...['search', 'browser', 'social', 'media', 'image', 'images', 'img', 'photo', 'photos'],
    ...['picture', 'pictures', 'pic', 'pics', 'poster', 'screenshot', 'wallpaper', 'fan', 'art'],
    ...['fanart', 'artwork', 'credit', 'credits', 'courtesy', 'source', 'copyright', 'owner'],
    ...['artist', 'photographer', 'unknown', 'none', 'nobody', 'na', 'n/a', 'nil', 'no', 'tbd'],
    ...['test', 'via', 'from', 'on', 'by', 'of', 'the', 'a', 'an', 'in', 'to', 'and', 'found'],
    ...['taken', 'downloaded', 'edited', 'free', 'original', 'respective', 'owners', 'rights'],
    ...['all', 'reserved', 'com', 'cc', 'by-sa', 'by-nd', 'by-nc', 'sa', 'nc', 'nd', 'cc0'],
    ...['creative', 'public', 'domain', 'license', 'licence', 'it', 'i', 'this', 'is', 'not'],
  ].join('|')})(?![\\p{L}\\p{N}])`,
  'giu'
);

const LINK = /https?:\/\/\S+|\b(?:www\.)?[\w-]+(?:\.[\w-]+)*\.(?:com|org|net|io|co|jp|kr|de)\b\S*/gi;

/** Without the label some writers type in front. */
export const creditText = (credit: string | null | undefined) =>
  (credit ?? '').replace(/^\s*(?:image|photo|picture)?\s*credits?\s*:\s*/i, '').trim();

const namesSomeone = (credit: string) =>
  /\p{L}{2}/u.test(credit.replace(LINK, ' ').replace(NOT_A_NAME, ' '));

function checkCredit(credit: string): CoverFinding[] {
  if (!credit) {
    return [
      {
        level: 'fix',
        message:
          'Add the image credit: the studio, publisher, artist or photographer who made the picture.',
      },
    ];
  }
  if (AGENCIES.test(credit)) {
    return [
      PERMISSION.test(credit)
        ? {
            level: 'warn',
            message: 'This is a photo agency picture. An editor will ask for proof of the licence.',
          }
        : {
            level: 'fix',
            message:
              'Photo agency pictures can only be used with a paid licence. Please choose another picture.',
          },
    ];
  }
  if (OWN_WORK.test(credit)) return [];
  if (AI_MADE.test(credit)) {
    return [
      { level: 'warn', message: 'This picture was made with AI, so an editor will look at it first.' },
    ];
  }
  if (!namesSomeone(credit)) {
    return [
      {
        level: 'fix',
        message: `“${credit.slice(0, 60)}” doesn’t say who made the picture. Name the studio, publisher, artist or photographer.`,
      },
    ];
  }
  if (LIMITED_LICENCES.test(credit)) {
    return [
      {
        level: 'warn',
        message:
          'This licence forbids commercial use or changes such as cropping, so an editor will check it first.',
      },
    ];
  }
  if (FREE_SOURCES.test(credit) || FREE_LICENCES.test(credit)) return [];
  if (STUDIOS.test(credit)) {
    return [
      {
        level: 'warn',
        message:
          'The owner is named. A credit alone isn’t permission to use a studio’s picture, so an editor will check it first.',
      },
    ];
  }
  if (PERMISSION.test(credit)) {
    return [
      { level: 'warn', message: 'An editor will check the permission before this goes live.' },
    ];
  }
  return [
    {
      level: 'warn',
      message:
        'We can’t tell whether this picture is free to use. Add where that is stated, for example “Unsplash”, “CC BY 4.0”, “press kit” or “own photo”.',
    },
  ];
}

export interface FileNotes {
  owner: string;
  creator: string;
  /** Everything found, to look for the name of an agency. */
  all: string;
}

const XML_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&apos;': "'",
  '&#169;': '©',
  '&#xA9;': '©',
};

const tidy = (value: string) =>
  value
    .replace(/&[#\w]+;/g, (entity) => XML_ENTITIES[entity] ?? ' ')
    .replace(/[\s\0]+/g, ' ')
    .trim()
    .slice(0, 200);

/** The owner and maker that cameras, agencies and photo programs write into a file. */
export function readFileNotes(bytes: Uint8Array): FileNotes {
  const utf8 = new TextDecoder();
  // One character per byte, so that positions match.
  const raw = new TextDecoder('latin1').decode(bytes);

  const xmp: Record<string, string> = {};
  const start = raw.indexOf('<x:xmpmeta');
  const end = start < 0 ? -1 : raw.indexOf('</x:xmpmeta>', start);
  if (end > start) {
    const xml = utf8.decode(bytes.subarray(start, end));
    for (const name of ['dc:rights', 'dc:creator', 'photoshop:Credit', 'photoshop:Source']) {
      const inAttribute = xml.match(new RegExp(`${name}="([^"]*)"`))?.[1];
      const inElement = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1];
      xmp[name] = tidy((inAttribute ?? inElement ?? '').replace(/<[^>]*>/g, ' '));
    }
  }

  // The older form: 0x1C 0x02, which field, two bytes of length, then the text.
  const iptc: Record<number, string> = {};
  const block = raw.indexOf('Photoshop 3.0\0');
  let at = block < 0 ? -1 : raw.indexOf('\x1c\x02', block);
  while (at >= 0 && at + 5 <= bytes.length && bytes[at] === 0x1c && bytes[at + 1] === 2) {
    const length = (bytes[at + 3] << 8) | bytes[at + 4];
    iptc[bytes[at + 2]] ??= tidy(utf8.decode(bytes.subarray(at + 5, at + 5 + length)));
    at += 5 + length;
  }

  const owner = xmp['dc:rights'] || iptc[116] || '';
  const creator = xmp['dc:creator'] || iptc[80] || '';
  const others = [xmp['photoshop:Credit'], xmp['photoshop:Source'], iptc[110], iptc[115]];
  return { owner, creator, all: [owner, creator, ...others].filter(Boolean).join(' | ') };
}

const wordsOf = (text: string) => text.toLowerCase().match(/\p{L}{3,}/gu) ?? [];
const FILLER = new Set(['copyright', 'all', 'rights', 'reserved', 'inc', 'ltd', 'llc', 'the']);

function checkFileNotes(notes: FileNotes, credit: string): CoverFinding[] {
  if (AGENCIES.test(notes.all)) {
    return PERMISSION.test(credit)
      ? []
      : [
          {
            level: 'fix',
            message:
              'The file says it comes from a photo agency, which needs a paid licence. Please choose another picture.',
          },
        ];
  }
  const names = wordsOf(notes.owner).filter((word) => !FILLER.has(word));
  const credited = new Set(wordsOf(credit));
  if (names.length === 0 || names.some((word) => credited.has(word))) return [];
  return [
    {
      level: 'warn',
      message: `The file says it belongs to “${notes.owner.slice(0, 80)}”, and the credit doesn’t name them.`,
    },
  ];
}

const AGENCY_FILE =
  /getty-?images|shutterstock|istock|alamy|adobe-?stock|depositphotos|dreamstime|123rf/i;

function checkFileName(name: string, credit: string): CoverFinding[] {
  if (AGENCY_FILE.test(name) && !PERMISSION.test(credit)) {
    return [
      {
        level: 'fix',
        message:
          'The file name is that of a photo agency picture, which needs a paid licence. Please choose another picture.',
      },
    ];
  }
  if (/screen[\s_-]?shot|bildschirmfoto/i.test(name)) {
    return [
      {
        level: 'warn',
        message: 'This looks like a screenshot. The original picture is sharper and safer to use.',
      },
    ];
  }
  return [];
}

/** All that can be said about the rights to a cover. */
export function checkRights(
  imageCredit: string | null | undefined,
  fileName: string,
  notes: FileNotes | null
): CoverFinding[] {
  const credit = creditText(imageCredit);
  const findings = [
    ...checkCredit(credit),
    ...checkFileName(fileName, credit),
    ...(notes ? checkFileNotes(notes, credit) : []),
  ];
  // One request for another picture is enough.
  const seen = new Set<string>();
  return findings.filter(({ message }) => {
    const key = /choose another picture/.test(message) ? 'agency' : message;
    return !seen.has(key) && seen.add(key);
  });
}

// The spotlight is up to 1280 pixels wide.
const SHARP_WIDTH = 1200;
const LEAST_WIDTH = 700;

export function checkSize(width: number, height: number): CoverFinding[] {
  if (width < LEAST_WIDTH) {
    return [
      {
        level: 'fix',
        message: `The picture is only ${width} pixels wide and will look blurry. Use one of at least ${SHARP_WIDTH}.`,
      },
    ];
  }
  const findings: CoverFinding[] = [];
  if (width < SHARP_WIDTH) {
    findings.push({
      level: 'warn',
      message: `The picture is ${width} pixels wide. In the spotlight it looks best from ${SHARP_WIDTH}.`,
    });
  }
  if (width / height < 1) {
    findings.push({
      level: 'warn',
      message: 'This is a tall picture, so the wide boxes cut off a lot of it. A wide one fits better.',
    });
  }
  return findings;
}
