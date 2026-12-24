export const TEAMS = ['Editorial', 'Engineering', 'Creative & Social', 'Internships'] as const;

export interface Job {
  /** The job ID applicants quote. Never reuse or renumber one. */
  id: string;
  /** The job's address: /careers/<slug>. */
  slug: string;
  title: string;
  team: (typeof TEAMS)[number] | 'Any team';
  employment: string;
  location: string;
  summary: string;
  about: string;
  responsibilities: string[];
  requirements: string[];
  niceToHave: string[];
}

const WRITER_REQUIREMENTS = [
  'Clear, accurate written English and a voice readers enjoy.',
  'Writing samples you can share, whether published or your own.',
  'The habit of checking facts and crediting sources.',
  'Able to work remotely and keep to the dates you agree on.',
];

const WRITER_EXTRAS = [
  'Experience writing for a website, magazine or fan community.',
  'A basic understanding of headlines and search-friendly writing.',
];

/** Open roles, in the order they are listed. Remove one here to close it. */
export const JOBS: Job[] = [
  {
    id: 'CS-1001',
    slug: 'staff-writer-marvel',
    title: 'Staff Writer (Marvel Focus)',
    team: 'Editorial',
    employment: 'Volunteer, unpaid',
    location: 'Remote',
    summary: 'Covering MCU lore, comic deep-dives, and breaking news.',
    about:
      'You will write about Marvel, from the films and series to the comics behind them. Your work helps new viewers catch up and gives long-time readers something fresh to think about.',
    responsibilities: [
      'Write news, explainers and deep dives on Marvel films, series and comics.',
      'Follow announcements and trailers, and publish accurate stories quickly.',
      'Pitch ideas that connect the screen stories to their comic origins.',
      'Work with editors to revise drafts before they are published.',
    ],
    requirements: ['Strong knowledge of the MCU and Marvel Comics.', ...WRITER_REQUIREMENTS],
    niceToHave: WRITER_EXTRAS,
  },
  {
    id: 'CS-1002',
    slug: 'staff-writer-dc',
    title: 'Staff Writer (DC Focus)',
    team: 'Editorial',
    employment: 'Volunteer, unpaid',
    location: 'Remote',
    summary: 'Analyzing Elseworlds, DCEU, and classic comic storylines.',
    about:
      'You will write about DC across comics, film, television and animation. We are looking for someone who can explain a complicated continuity without losing the reader.',
    responsibilities: [
      'Write analysis, reviews and news on DC comics, films and series.',
      'Break down Elseworlds stories and classic storylines for new readers.',
      'Pitch timely features around releases and announcements.',
      'Work with editors to revise drafts before they are published.',
    ],
    requirements: ['Strong knowledge of DC comics and their adaptations.', ...WRITER_REQUIREMENTS],
    niceToHave: WRITER_EXTRAS,
  },
  {
    id: 'CS-1003',
    slug: 'staff-writer-anime-manga',
    title: 'Staff Writer (Anime & Manga)',
    team: 'Editorial',
    employment: 'Volunteer, unpaid',
    location: 'Remote',
    summary: 'Episode reviews, character analysis, and industry updates.',
    about:
      'You will cover the anime and manga our readers follow each season, and help them find the next series worth their time.',
    responsibilities: [
      'Write episode and chapter reviews while a series is running.',
      'Publish character analysis, recommendations and season previews.',
      'Report on studio, streaming and publishing news.',
      'Mark spoilers clearly and work with editors on revisions.',
    ],
    requirements: [
      'Broad knowledge of current and classic anime and manga.',
      ...WRITER_REQUIREMENTS,
    ],
    niceToHave: ['Able to read Japanese sources.', ...WRITER_EXTRAS],
  },
  {
    id: 'CS-1004',
    slug: 'staff-writer-k-drama',
    title: 'Staff Writer (K-Drama Focus)',
    team: 'Editorial',
    employment: 'Volunteer, unpaid',
    location: 'Remote',
    summary: 'Deep-dive analyses, reviews, and trend pieces.',
    about:
      'You will shape our K-drama section with reviews and analysis that go beyond a recap, for both devoted fans and people choosing their first series.',
    responsibilities: [
      'Review new series and follow the biggest releases as they air.',
      'Write deep dives on characters, themes and storytelling.',
      'Spot trends in casting, streaming and the wider industry.',
      'Work with editors to revise drafts before they are published.',
    ],
    requirements: ['Strong knowledge of current and classic K-dramas.', ...WRITER_REQUIREMENTS],
    niceToHave: ['Able to read Korean sources.', ...WRITER_EXTRAS],
  },
  {
    id: 'CS-1005',
    slug: 'staff-writer-movies-tv',
    title: 'Staff Writer (General Movies & TV)',
    team: 'Editorial',
    employment: 'Volunteer, unpaid',
    location: 'Remote',
    summary: 'Covering sci-fi, fantasy, and blockbuster hits.',
    about:
      'You will cover the films and series that sit outside our dedicated sections, with a focus on science fiction, fantasy and major releases.',
    responsibilities: [
      'Write reviews, news and explainers on new films and series.',
      'Plan coverage around the release calendar.',
      'Pitch features, rankings and recommendations.',
      'Work with editors to revise drafts before they are published.',
    ],
    requirements: [
      'Wide knowledge of film and television, especially sci-fi and fantasy.',
      ...WRITER_REQUIREMENTS,
    ],
    niceToHave: WRITER_EXTRAS,
  },
  {
    id: 'CS-1006',
    slug: 'senior-editor-comics',
    title: 'Senior Editor (Comics)',
    team: 'Editorial',
    employment: 'Volunteer, unpaid',
    location: 'Remote',
    summary: 'Reviewing pitches, polishing features, and maintaining standards.',
    about:
      'You will set the standard for our comics coverage. You will choose the stories we tell, help writers make them better, and make sure what we publish is accurate and fair.',
    responsibilities: [
      'Review pitches and assign stories to writers.',
      'Edit drafts for accuracy, structure, clarity and style.',
      'Give writers specific, constructive feedback.',
      'Maintain our style and sourcing standards.',
      'Plan the comics calendar with the rest of the editorial team.',
    ],
    requirements: [
      'Experience editing features or news for publication.',
      'Deep knowledge of comics and their publishers.',
      'Excellent command of written English.',
      'Able to manage several stories and deadlines at once.',
    ],
    niceToHave: [
      'Experience leading a remote team of writers.',
      'Familiarity with search-friendly publishing and web analytics.',
    ],
  },
  {
    id: 'CS-1007',
    slug: 'software-engineer',
    title: 'Software Engineer',
    team: 'Engineering',
    employment: 'Volunteer, unpaid',
    location: 'Remote',
    summary: 'Build and scale our Next.js platform and its interactive features.',
    about:
      'You will build the platform our readers and writers use every day, from the article pages to the publishing tools, and take features from idea to release.',
    responsibilities: [
      'Design, build and maintain features in Next.js, React and TypeScript.',
      'Build APIs and work with a PostgreSQL database.',
      'Improve page speed, accessibility and reliability.',
      'Review code and help keep the codebase simple.',
      'Work with editorial and creative colleagues on new features.',
    ],
    requirements: [
      'Experience building production web applications with React and TypeScript.',
      'Good working knowledge of SQL and API design.',
      'Care for testing, security and accessibility.',
      'Clear written communication in a remote team.',
    ],
    niceToHave: [
      'Experience with the Next.js App Router, Tailwind CSS or Vercel.',
      'Experience with publishing or community products.',
    ],
  },
  {
    id: 'CS-1008',
    slug: 'cloud-infrastructure-engineer',
    title: 'Cloud Infrastructure Engineer',
    team: 'Engineering',
    employment: 'Volunteer, unpaid',
    location: 'Remote',
    summary: 'Manage AWS/Vercel hosting and CI/CD pipelines.',
    about:
      'You will keep Comicspell fast, secure and available, and make it easy for the team to release changes safely.',
    responsibilities: [
      'Manage our hosting, databases, storage and DNS.',
      'Build and maintain CI/CD pipelines.',
      'Improve monitoring, alerts and backups.',
      'Review access and security settings, and fix weaknesses.',
      'Track infrastructure costs and reduce waste.',
    ],
    requirements: [
      'Experience running production systems on AWS, Vercel or a similar platform.',
      'Experience with CI/CD tools such as GitHub Actions.',
      'Good knowledge of networking, DNS and web security.',
      'Able to document systems clearly for others.',
    ],
    niceToHave: [
      'Experience with infrastructure as code, such as Terraform.',
      'Experience running PostgreSQL in production.',
    ],
  },
  {
    id: 'CS-1009',
    slug: 'social-media-strategist',
    title: 'Social Media Strategist',
    team: 'Creative & Social',
    employment: 'Volunteer, unpaid',
    location: 'Remote',
    summary: 'Drive engagement across X, Instagram and TikTok with creative campaigns.',
    about:
      'You will grow our community on social media and give fans a reason to come back, with campaigns that feel native to each platform.',
    responsibilities: [
      'Plan and run the content calendar for each platform.',
      'Create campaigns around releases, trends and our own stories.',
      'Reply to the community and report back what they care about.',
      'Measure results and adjust the plan.',
      'Work with writers and video editors on posts.',
    ],
    requirements: [
      'Experience growing social accounts for a brand, publication or community.',
      'Strong copywriting skills for short posts.',
      'Comfortable using analytics to make decisions.',
      'Real interest in comics, anime, film or K-dramas.',
    ],
    niceToHave: [
      'Basic design or video editing skills.',
      'Experience working with creators or running paid campaigns.',
    ],
  },
  {
    id: 'CS-1010',
    slug: 'visual-content-editor',
    title: 'Visual Content Editor (Photo Focus)',
    team: 'Creative & Social',
    employment: 'Volunteer, unpaid',
    location: 'Remote',
    summary: 'Curate, edit, and create stunning imagery and graphics.',
    about:
      'You will define how Comicspell looks, from article covers to social graphics, and keep the quality consistent across everything we publish.',
    responsibilities: [
      'Select, edit and create images for articles and social posts.',
      'Design covers, banners and simple infographics.',
      'Check image rights and credits before publication.',
      'Prepare images in the right size and format for the web.',
    ],
    requirements: [
      'A portfolio of photo editing or graphic design work.',
      'Skilled with Photoshop, Figma or similar tools.',
      'A good eye for composition, color and type.',
      'Understanding of image rights and attribution.',
    ],
    niceToHave: ['Illustration or motion graphics skills.', 'Experience designing for a publication.'],
  },
  {
    id: 'CS-1011',
    slug: 'video-editor',
    title: 'Video Editor',
    team: 'Creative & Social',
    employment: 'Volunteer, unpaid',
    location: 'Remote',
    summary: 'Edit long-form video essays and short-form social clips.',
    about:
      'You will turn scripts and footage into videos people finish, from long video essays to clips made for a phone screen.',
    responsibilities: [
      'Edit video essays for YouTube from script to final export.',
      'Cut short vertical clips for social platforms.',
      'Add sound, captions, titles and simple motion graphics.',
      'Work with writers on pacing and structure.',
      'Keep project files and footage organized.',
    ],
    requirements: [
      'A portfolio or reel with edited videos.',
      'Skilled with Premiere Pro, DaVinci Resolve or similar tools.',
      'Good sense of pacing, sound and storytelling.',
      'Understanding of copyright rules for footage and music.',
    ],
    niceToHave: ['Experience with After Effects.', 'Experience with YouTube video essays.'],
  },
  {
    id: 'CS-1012',
    slug: 'content-writer-intern',
    title: 'Content Writer Intern',
    team: 'Internships',
    employment: 'Internship, unpaid',
    location: 'Remote',
    summary: 'A program of up to 3 months for aspiring writers to get published.',
    about:
      'This is an unpaid program of up to 3 months, for people who are studying or exploring a career in writing. You will learn how stories are pitched, written and edited, and get your work published on Comicspell.',
    responsibilities: [
      'Write short news stories, lists and reviews.',
      'Research topics and check facts for other writers.',
      'Pitch your own ideas in the areas you know best.',
      'Use feedback to improve each draft.',
    ],
    requirements: [
      'Studying, or deciding whether writing is the right career for you.',
      'Clear written English and a wish to improve.',
      'Real interest in comics, anime, film, series or K-dramas.',
    ],
    niceToHave: ['A blog, fan page or other writing you can share.'],
  },
  {
    id: 'CS-1000',
    slug: 'general-application',
    title: 'General Application',
    team: 'Any team',
    employment: 'Volunteer, unpaid',
    location: 'Remote',
    summary: 'Don’t see the right role? Tell us what you would like to do.',
    about:
      'We are always glad to hear from talented people. If none of the open roles fits, tell us what you do best and where you think you could help Comicspell.',
    responsibilities: [
      'Tell us which kind of work you are looking for.',
      'Share examples of work you are proud of.',
    ],
    requirements: [
      'Skills that would help a fandom publication grow.',
      'Clear written communication in a remote team.',
    ],
    niceToHave: ['Real interest in comics, anime, film, series or K-dramas.'],
  },
];

export function getJob(slug: string): Job | undefined {
  return JOBS.find((job) => job.slug === slug);
}
