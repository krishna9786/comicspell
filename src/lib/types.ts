// A row of the `posts` table as the API returns it. Lists leave out `content`.
export interface Post {
  id: number;
  slug: string;
  title: string;
  content?: string;
  short_description?: string | null;
  author?: string | null;
  /** The address of the writer's profile page. */
  author_slug?: string | null;
  category?: string | null;
  image_url?: string | null;
  image_credit?: string | null;
  status?: string | null;
  is_published?: boolean | null;
  published_on?: string | null;
  created_at?: string | null;
  views_count?: number;
  likes_count?: number;
}

/** What the editor shows about the person writing, from their profile page. */
export interface WriterProfile {
  slug: string;
  name: string;
  picture: string | null;
  fandom: string | null;
}
