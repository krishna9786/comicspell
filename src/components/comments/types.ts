/** A comment or reply as /api/posts/[slug]/comments returns it. */
export type ApiComment = {
  id: number;
  parent_id: number | null;
  reply_to_name: string | null;
  author_name: string;
  avatar_url: string | null;
  body: string;
  created_at: string;
  vibes: Record<string, number>;
  user_vibe: string | null;
};
