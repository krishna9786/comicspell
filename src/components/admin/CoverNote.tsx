import { Suspense } from 'react';
import CoverImage from '@/components/CoverImage';
import { reviewCover } from '@/lib/image-check';
import type { Post } from '@/lib/types';

/** What the image check says about an article that waits for the admin. */
export default function CoverNote({ post }: { post: Post }) {
  if (!post.image_url) return <p className="text-xs text-zinc-400">No featured image</p>;

  return (
    <div className="flex items-start gap-3">
      <div className="relative aspect-[1.6] w-28 shrink-0 overflow-hidden rounded-lg border border-zinc-700 bg-black">
        <CoverImage imageUrl={post.image_url} />
      </div>
      <div className="min-w-0 space-y-1 text-xs text-zinc-300">
        <p className="wrap-anywhere">Image credit: {post.image_credit || 'none'}</p>
        <Suspense fallback={<p className="text-zinc-500">Checking the image…</p>}>
          <Findings post={post} />
        </Suspense>
      </div>
    </div>
  );
}

async function Findings({ post }: { post: Post }) {
  const { findings } = await reviewCover(post.image_url, post.image_credit);
  if (findings.length === 0) {
    return <p className="text-[#b5ff42]">✓ No problems found with the image or its credit</p>;
  }
  return (
    <ul className="space-y-1">
      {findings.map(({ level, message }) => (
        <li key={message} className={level === 'fix' ? 'text-orange-300' : 'text-yellow-300'}>
          {message}
        </li>
      ))}
    </ul>
  );
}
